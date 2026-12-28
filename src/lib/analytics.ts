/**
 * Game events (a level started, completed, failed…). Inside the VAYIKRa app they are passed to the
 * app, which counts them in its own (anonymous) analytics as before; played on its own, nothing is
 * collected.
 */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { forwardTrack } from '../vayikraBridge';

export interface EventDetails {
  content_type?: string;
  content_id?: string;
  game_id?: string;
  level?: number;
  metadata?: Record<string, string | number | boolean | null>;
}

export function track(type: string, details?: EventDetails) {
  forwardTrack(type, details as Record<string, unknown> | undefined);
}

/** One attempt at a level: started, then completed, failed or abandoned (left part-way). */
export function useLevelRun(gameId: string, level: number) {
  const run = useRef<{ at: number; ended: boolean } | null>(null);
  const seconds = () => (run.current ? Math.round((Date.now() - run.current.at) / 1000) : 0);
  const abandon = useCallback(() => {
    if (run.current && !run.current.ended) {
      run.current.ended = true;
      track('GAME_LEVEL_ABANDONED', { game_id: gameId, level, metadata: { seconds: seconds() } });
    }
  }, [gameId, level]);
  const start = useCallback(
    (metadata?: EventDetails['metadata']) => {
      abandon();
      run.current = { at: Date.now(), ended: false };
      track('GAME_LEVEL_STARTED', { game_id: gameId, level, metadata });
    },
    [gameId, level, abandon],
  );
  const finish = useCallback(
    (won: boolean, metadata?: EventDetails['metadata']) => {
      if (!run.current || run.current.ended) return;
      run.current.ended = true;
      track(won ? 'GAME_LEVEL_COMPLETED' : 'GAME_LEVEL_FAILED', { game_id: gameId, level, metadata: { ...metadata, seconds: seconds() } });
    },
    [gameId, level],
  );
  useEffect(() => abandon, [abandon]);
  return useMemo(() => ({ start, finish }), [start, finish]);
}
