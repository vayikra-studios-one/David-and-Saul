/** The game menu's Music and Voices volume sliders (kept on this device: lib/gameVolume.ts). */
import { useEffect, useState } from 'react';
import { getGameVolume, onGameVolume, setGameVolume, type GameVolume } from '../../../lib/gameVolume';
import s from './VolumeSliders.module.css';

export function VolumeSliders({ voices = true, game }: { voices?: boolean; game?: string }) {
  const [v, setV] = useState<GameVolume>(() => getGameVolume(game));
  useEffect(() => onGameVolume(setV, game), [game]);
  const row = (key: keyof GameVolume, label: string) => (
    <label className={s.row}>
      <span className={s.label}>{label}</span>
      <input
        className={s.slider}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(v[key] * 100)}
        aria-valuetext={`${Math.round(v[key] * 100)}%`}
        onChange={(e) => setGameVolume({ [key]: Number(e.currentTarget.value) / 100 }, game)}
      />
      <span className={`${s.value} mono`}>{Math.round(v[key] * 100)}%</span>
    </label>
  );
  return (
    <div className={s.sliders}>
      {row('music', 'Music')}
      {voices && row('voice', 'Voices')}
    </div>
  );
}
