import { useCallback, useEffect, useMemo, useState } from 'react';
import { PlayLab, isPlayLabView } from '../playlab';
import type { DifficultyLevel, PlayLabView } from '../playlab';

/**
 * Standalone host. Mirrors the current screen in the URL hash (#/word-builder)
 * so refresh and back/forward work on any static host and under any sub-path,
 * with no server rewrite rules. This is also a reference for how the main app
 * can mount <PlayLab /> with controlled navigation.
 */
const readHash = (): PlayLabView => {
  const raw = window.location.hash.replace(/^#\/?/, '');
  return isPlayLabView(raw) ? raw : 'home';
};

/**
 * Placement for the demo, from the query string. The demo opens at the full level (an explicit host override, so every
 * screen and its test content is reachable at once). `?level=auto` lets placement follow the child (seeded by `?age=`, Starter
 * without one), and `?level=starter|explorer|adventurer` overrides it.
 */
const LEVELS: readonly DifficultyLevel[] = ['starter', 'explorer', 'adventurer'];
function readPlacement(): { level: DifficultyLevel | undefined; learnerAge: number | undefined } {
  const params = new URLSearchParams(window.location.search);
  const asked = params.get('level');
  const age = params.get('age');
  return {
    level: asked === 'auto' ? undefined : LEVELS.find((l) => l === asked) ?? 'adventurer',
    learnerAge: age === null || age.trim() === '' ? undefined : Number(age),
  };
}

export function StandaloneApp() {
  const [view, setView] = useState<PlayLabView>(readHash);
  const { level, learnerAge } = useMemo(readPlacement, []);

  useEffect(() => {
    const onHash = () => setView(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const onViewChange = useCallback((next: PlayLabView) => {
    window.location.hash = `/${next}`;
  }, []);

  return <PlayLab view={view} onViewChange={onViewChange} level={level} learnerAge={learnerAge} />;
}
