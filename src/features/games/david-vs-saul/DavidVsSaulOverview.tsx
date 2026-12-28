import { useEffect, useRef, useState, type RefObject } from 'react';
import { getEscapeLevels, getEvent, getGame, getPlace } from '../../../content/repository';
import { SCRIPTURE_NOTICE } from '../../../content/games/davidVsSaul';
import type { EscapeLevel } from '../../../content/schema';
import { Chips, EntityChip, Ref } from '../../../design/components/ui';
import { Icon } from '../../../design/components/Icon';
import { Link, navigate } from '../../../lib/router';
import { allLevelsOpen, canPlayLevel, getProgress, useStore } from '../../../lib/store';
import { GameLoop } from '../engine/loop';
import { DifficultyPicker } from './difficulty/DifficultyPicker';
import { PrologueScreen } from './play/PrologueScreen';
import { DVS_LEVEL_SHAPE, irisGo } from '../shared/iris';
import { Renderer } from './play/render';
import { drawScene, type SceneFrame } from './play/scene';
import s from './DavidVsSaul.module.css';
import { SaveButton } from '../../../design/components/SaveButton';
import { ShareButton } from '../../../design/components/ShareButton';

const MECHANIC_LABEL = { chase: 'Chase', decision: 'Decision', stealth: 'Stealth' } as const;
const SEEN_KEY = 'david-and-saul:prologue';
const EXIT = '/games';

const seen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* storage is optional */
  }
};

/**
 * David and Saul. The first time it is opened the prologue plays (the story,
 * then how to play); after that it opens on the Route of the Flight, the
 * seven levels side by side, with "Watch the story" to see the prologue again.
 */
export function DavidVsSaulOverview() {
  const [mode, setMode] = useState<'prologue' | 'route'>(() => (seen() ? 'route' : 'prologue'));
  if (mode === 'prologue')
    return (
      <PrologueScreen
        onDone={() => {
          markSeen();
          setMode('route');
        }}
        onExit={() => {
          markSeen();
          navigate(EXIT);
        }}
      />
    );
  return <RouteScreen onStory={() => setMode('prologue')} />;
}

/** The landscape of the chosen level behind everything: David running, Saul behind him. */
function useBackdrop(canvasRef: RefObject<HTMLCanvasElement | null>, theme: string) {
  const themeRef = useRef(theme);
  themeRef.current = theme;
  useEffect(() => {
    const canvas = canvasRef.current!;
    const renderer = new Renderer(canvas, theme);
    renderer.resize();
    // The canvas can change size without the window doing so (the preview's phone and desktop switch).
    const ro = new ResizeObserver(() => renderer.resize());
    ro.observe(canvas);
    let t = 0;
    let shown = themeRef.current;
    let prev: SceneFrame | null = null;
    let mix = 1;
    const frame = (key: string): SceneFrame => {
      const x = t * 70;
      return {
        camX: x - renderer.view.span * (renderer.view.w > 900 ? 0.82 : 0.62),
        backdrop: { kind: 'theme', theme: key },
        props: [],
        actors: [
          { x: x - 120, spec: { kind: 'saul', pose: 'run', phase: (x - 120) * 0.075 * 2.1, held: 'javelin', glow: 0.4 } },
          { x, spec: { kind: 'david', pose: 'run', phase: x * 0.075 * 2.1 } },
        ],
        letterbox: 0,
        fade: 0,
      };
    };
    const loop = new GameLoop(
      (dt) => {
        t += dt;
        if (themeRef.current !== shown) {
          prev = frame(shown);
          shown = themeRef.current;
          mix = 0;
        }
        mix = Math.min(1, mix + dt / 0.9);
      },
      (now) => {
        const f = frame(shown);
        drawScene(renderer, mix < 1 && prev ? { ...f, cross: { frame: { ...prev, camX: f.camX, actors: f.actors }, mix } } : f, now / 1000, 1 / 60);
      },
    );
    loop.start();
    return () => {
      loop.stop();
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

function RouteScreen({ onStory }: { onStory: () => void }) {
  const game = getGame('david-vs-saul')!;
  const levels = getEscapeLevels();
  const progress = getProgress();
  useStore(allLevelsOpen); // administrators: every level open
  const next = levels.find((l) => l.playable && !progress[l.number]?.completed && canPlayLevel(l.number)) ?? levels[0];
  const [sel, setSel] = useState(next.number - 1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLOListElement>(null);
  const routeRef = useRef<HTMLElement>(null);
  const [levelsOpen, setLevelsOpen] = useState(false);
  useBackdrop(canvasRef, levels[sel].tuning.theme);
  const openLevels = () => setLevelsOpen((v) => !v);
  // Opened: bring the levels into view, on the level to play next.
  useEffect(() => {
    if (!levelsOpen) return;
    scrollTo(sel, false);
    routeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelsOpen]);

  const scrollTo = (i: number, smooth = true) => {
    const rail = railRef.current;
    const card = rail?.children[i] as HTMLElement | undefined;
    if (!rail || !card) return;
    rail.scrollTo({ left: card.offsetLeft - parseFloat(getComputedStyle(rail).paddingLeft), behavior: smooth ? 'smooth' : 'auto' });
  };
  const onScroll = () => {
    const rail = railRef.current;
    if (!rail) return;
    const edge = rail.scrollLeft + parseFloat(getComputedStyle(rail).paddingLeft);
    let best = 0;
    let bestD = Infinity;
    Array.from(rail.children).forEach((c, i) => {
      const el = c as HTMLElement;
      const d = Math.abs(el.offsetLeft - edge);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best !== sel) setSel(best);
  };

  return (
    <div className={s.screen}>
      <canvas ref={canvasRef} className={s.backdrop} aria-hidden />
      <div className={s.shade} />
      <div className={s.scroll}>
        <div className={s.first}>
        <div className={s.bar}>
          <button className={s.iconBtn} onClick={() => navigate(EXIT)} aria-label="Back to games">
            <Icon name="close" size={18} />
          </button>
          <div className={s.barRight}>
            <SaveButton content={{ type: 'game', id: 'david-vs-saul' }} variant="onDark" />
            <ShareButton title="David and Saul" path="/games/david-vs-saul" text="Play David and Saul: The Escape, in the VAYIKRa app" variant="onDark" iconOnly />
            <button className={s.storyBtn} onClick={onStory}>
              <Icon name="replay" size={16} /> Watch the story
            </button>
          </div>
        </div>

        <header className={s.hero}>
          <span className="eyebrow">Game 01</span>
          <h1 className={s.title}>
            {game.title}
            <em>{game.kicker}</em>
          </h1>
          <div className={s.choose}>
            <span className="eyebrow">Choose Your Difficulty</span>
            <DifficultyPicker />
          </div>
          <button className={`${s.levelBtn} ${levelsOpen ? s.levelBtnOn : ''}`} onClick={openLevels} aria-expanded={levelsOpen}>
            Choose Your Level <Icon name="arrow" size={16} />
          </button>
        </header>

        {levelsOpen && (
        <section className={s.route} ref={routeRef}>
          <div className={s.routeHead}>
            <span className="eyebrow">Seven levels</span>
            <h2 className={s.routeTitle}>The Route of the Flight</h2>
          </div>
          <RouteTrack levels={levels} sel={sel} onPick={(i) => scrollTo(i)} />
          <ol className={s.rail} ref={railRef} onScroll={onScroll}>
            {levels.map((l, i) => (
              <LevelCard key={l.id} l={l} active={i === sel} onFocus={() => scrollTo(i)} best={progress[l.number]} />
            ))}
          </ol>
        </section>
        )}

        <footer className={s.footer}>
          <p className={s.notice}>{SCRIPTURE_NOTICE}</p>
        </footer>
        </div>

      </div>
    </div>
  );
}

/** The seven levels as a line from Gibeah to Ziklag; tap a stop to bring its level forward. */
function RouteTrack({ levels, sel, onPick }: { levels: EscapeLevel[]; sel: number; onPick: (i: number) => void }) {
  const first = getPlace(levels[0].route[0])?.name;
  const last = getPlace(levels[levels.length - 1].route.at(-1)!)?.name;
  return (
    <div className={s.track}>
      <span className={s.trackEnd}>{first}</span>
      <ol className={s.trackStops}>
        {levels.map((l, i) => (
          <li key={l.id}>
            <button
              className={`${s.stop} ${i === sel ? s.stopOn : ''} ${i < sel ? s.stopPast : ''}`}
              onClick={() => onPick(i)}
              aria-label={`Level ${l.number}: ${l.title}`}
              aria-current={i === sel}
            >
              {String(l.number).padStart(2, '0')}
            </button>
          </li>
        ))}
      </ol>
      <span className={s.trackEnd}>{last}</span>
    </div>
  );
}

function LevelCard({ l, active, onFocus, best }: { l: EscapeLevel; active: boolean; onFocus: () => void; best?: { completed: boolean; best: number; of: number } }) {
  const open = l.playable && canPlayLevel(l.number);
  return (
    <li className={`${s.card} ${active ? s.cardOn : ''}`} onClick={active ? undefined : onFocus}>
      <div className={s.cardTop}>
        <span className={s.cardNum}>{String(l.number).padStart(2, '0')}</span>
        <span className={s.mechanic}>{MECHANIC_LABEL[l.mechanic]}</span>
      </div>
      <h3 className={s.cardTitle}>{l.title}</h3>
      <div className={s.difficulty} aria-label={`Difficulty ${l.difficulty} of 7`}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className={`${s.pip} ${i < l.difficulty ? s.pipOn : ''}`} />
        ))}
      </div>
      <p className={s.cardText}>{l.setting}</p>
      <p className={s.cardText} style={{ color: 'var(--text)' }}>
        {l.mechanicSummary}
      </p>
      <Chips>
        {l.route.map((pid) => {
          const p = getPlace(pid);
          return p ? <EntityChip key={pid} kind="place" id={pid} label={p.name} /> : null;
        })}
      </Chips>
      <p className={s.cardEvents}>{l.events.map((eid) => getEvent(eid)?.title).filter(Boolean).join(' · ')}</p>
      <Ref>{l.refs.map((r) => r.ref).join('; ')}</Ref>
      <div className={s.cardFoot}>
        {open ? (
          <Link
            to={`/games/david-vs-saul/play/${l.number}`}
            className={s.play}
            onClick={(e) => {
              // The chosen level lights up while the screen closes on David's lyre, then opens on the level's emblem.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              e.currentTarget.classList.add(s.lit);
              void irisGo(`/games/david-vs-saul/play/${l.number}`, 'lyre', DVS_LEVEL_SHAPE[l.number] ?? 'crown', { color: '#05080b', sound: 'lyre', game: 'david-vs-saul' });
            }}
          >
            {best?.completed ? `Play again · best ${best.best}/${best.of}` : `Play level ${l.number}`} <Icon name="arrow" size={16} />
          </Link>
        ) : (
          <span className={s.locked}>
            <Icon name="lock" size={14} /> {l.playable ? `Finish level ${l.number - 1} first` : 'In development'}
          </span>
        )}
      </div>
    </li>
  );
}
