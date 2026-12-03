import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/dom';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { audioLog, createFakeAudio, sfxLog, timeline } from './fakeAudio';

// The activity screens are lazily loaded and heavily animated, so `findBy*`/`waitFor` defaults
// matter more here than in a plain app. React Testing Library's default 1000ms budget expires
// while jsdom is still settling on a loaded machine, which surfaced as the SAME test failing on
// a different line from run to run (and still failing at ~1.2s with a 60s test timeout raised,
// proving the budget was the limit rather than the work). The queries in the slower tests
// already pass 15s individually; make that the default, matching the 30s budget in
// vite.config.ts, so a slow machine lengthens the wait instead of moving the failure around.
configure({ asyncUtilTimeout: 15_000 });

// Component tests never touch real speech synthesis; audioService.test.ts imports the real module explicitly.
vi.mock('../services/audioService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/audioService')>()),
  createAudioService: () => createFakeAudio(),
}));

beforeEach(() => {
  audioLog.length = 0;
  sfxLog.length = 0;
  timeline.length = 0;
  window.localStorage.clear();
});
afterEach(() => cleanup());

// jsdom has no matchMedia.
if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

// jsdom lacks PointerEvent; Framer Motion's keyboard press handling constructs one.
if (typeof window.PointerEvent === 'undefined') {
  class PointerEventPolyfill extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? 'mouse';
    }
  }
  (window as unknown as { PointerEvent: unknown }).PointerEvent = PointerEventPolyfill;
}

// jsdom reports the test page as not secure, and PlayLab (correctly) does not listen on a page that is not secure. The tests of a
// secure page therefore see it as secure; a test of an insecure page sets window.isSecureContext to false itself and restores it.
Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });

// jsdom logs "not implemented" for these; PlayLab only calls them best-effort.
window.scrollTo = (() => undefined) as typeof window.scrollTo;
Element.prototype.scrollIntoView = (() => undefined) as typeof Element.prototype.scrollIntoView;
