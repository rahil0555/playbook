/**
 * Edu's voice, for the lines that cannot be pre-generated.
 *
 * SECURITY:
 * 1. ELEVENLABS_API_KEY is server-only (no VITE_ prefix) and never leaves this function.
 * 2. Origin / Sec-Fetch-Site guard blocks direct API scraping and hotlinking from third-party sites.
 * 3. Uses Vercel's unspoofable x-real-ip header for rate limiting.
 * 4. Immutable CDN caching ensures repeated phrases cost zero ElevenLabs credits.
 */

import { createHash } from 'node:crypto';

export const MAX_TEXT_LENGTH = 300;
/** Tightened per-minute limit: most lines are pre-generated static MP3s. */
export const RATE_LIMIT = 12;
export const RATE_WINDOW_MS = 60_000;
const CACHE_MAX = 200;

const ALLOWED = /^[\p{L}\p{N} .,!?'"\u2018\u2019\u201c\u201d:;()\-\u2013\u2014/]+$/u;

// SECURITY: Only allow requests originating from Edurance domains, Vercel previews, or local dev.
const ALLOWED_HOST_SUFFIXES = ['edurance.in', '.vercel.app', 'localhost', '127.0.0.1'];

interface Req {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}
interface Res {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string | Uint8Array): void;
}

const cache = new Map<string, Uint8Array>();
const hits = new Map<string, number[]>();

function firstHeader(req: Req, name: string): string {
  const raw = req.headers[name];
  return (Array.isArray(raw) ? raw[0] : raw) ?? '';
}

/** SECURITY: Verify the request came from our own web app, not a standalone bot or external site. */
export function isAllowedCallerOrigin(req: Req): boolean {
  const fetchSite = firstHeader(req, 'sec-fetch-site').toLowerCase();
  // Modern browsers send Sec-Fetch-Site on <audio> requests; scripts cannot forge it in browsers.
  if (fetchSite === 'cross-site') return false;

  const sourceUrl = firstHeader(req, 'origin') || firstHeader(req, 'referer');
  if (!sourceUrl) {
    // Allow same-origin browser requests that omit Referer due to privacy policy,
    // but block raw curl/bot requests that have neither Origin/Referer nor Sec-Fetch-Site.
    return fetchSite === 'same-origin' || fetchSite === 'same-site';
  }

  try {
    const { hostname } = new URL(sourceUrl);
    return ALLOWED_HOST_SUFFIXES.some(
      (suffix) => hostname === suffix.replace(/^\./, '') || hostname.endsWith(suffix),
    );
  } catch {
    return false;
  }
}

/** SECURITY: Prefer x-real-ip (set by Vercel's edge) so attackers cannot spoof x-forwarded-for. */
export function callerOf(req: Req): string {
  const realIp = firstHeader(req, 'x-real-ip').trim();
  if (realIp) return realIp;

  const forwarded = firstHeader(req, 'x-forwarded-for');
  const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
  // The rightmost IP is appended by the trusted reverse proxy, not the client.
  return parts[parts.length - 1] || req.socket?.remoteAddress || 'unknown';
}

export function allow(caller: string, now = Date.now()): boolean {
  const recent = (hits.get(caller) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(caller, recent);
    return false;
  }
  recent.push(now);
  hits.set(caller, recent);
  if (hits.size > 5000) for (const key of [...hits.keys()].slice(0, 2500)) hits.delete(key);
  return true;
}

export function rejectReason(text: string): string | null {
  if (!text) return 'no text';
  if (text.length > MAX_TEXT_LENGTH) return `text longer than ${MAX_TEXT_LENGTH} characters`;
  if (!ALLOWED.test(text)) return 'text has characters this voice does not speak';
  return null;
}

export const cacheKey = (text: string, voiceId: string) =>
  createHash('sha256').update(`${voiceId}\n${text}`).digest('hex');

function remember(key: string, audio: Uint8Array) {
  cache.set(key, audio);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
}

const fail = (res: Res, status: number, why: string) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ error: why }));
};

export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'use GET');

  // SECURITY: Reject cross-site hotlinking and direct script scraping before touching ElevenLabs.
  if (!isAllowedCallerOrigin(req)) {
    return fail(res, 403, 'forbidden origin');
  }

  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID;
  // Silent failure when unconfigured: never fall back to robotic browser speech.
  if (!apiKey || !voiceId) return fail(res, 503, 'voice is not configured on this server');

  const text = (new URL(req.url ?? '/', 'http://localhost').searchParams.get('t') ?? '').trim();
  const why = rejectReason(text);
  if (why) return fail(res, 400, why);

  const key = cacheKey(text, voiceId);
  const cached = cache.get(key);
  if (cached) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Voice-Cache', 'hit');
    return res.end(cached);
  }

  if (!allow(callerOf(req))) return fail(res, 429, 'too many voice requests; try again in a minute');

  try {
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({
          text,
          model_id: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true },
        }),
      },
    );
    if (!upstream.ok) {
      return fail(res, 502, `the voice service answered ${upstream.status}`);
    }
    const audio = new Uint8Array(await upstream.arrayBuffer());
    remember(key, audio);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Voice-Cache', 'miss');
    res.end(audio);
  } catch {
    fail(res, 502, 'the voice service could not be reached');
  }
}