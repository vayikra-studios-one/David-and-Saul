import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { voiceLine } from '../../../../content/games/davidVsSaul';
import { davidVsSaulQuestions } from '../../../../content/questions';
import { Icon } from '../../../../design/components/Icon';
import { useReducedMotion } from '../../../../lib/useReducedMotion';
import { GameLoop } from '../../engine/loop';
import { DifficultyBadge } from '../difficulty/DifficultyPicker';
import { GameAudio, lineAudioSeconds, type Line } from './audio';
import { toneOf } from './characters';
import { QuestionText, SPEAKER, SPEAKER_KIND, SoundIcon, TYPE_LABEL } from './PlayScreen';
import { DEMO_QUESTIONS, prologueScene } from './prologue';
import { Renderer } from './render';
import { drawScene, type CueApi, type SceneFrame } from './scene';
import s from './Play.module.css';

const QUESTIONS = Object.fromEntries(davidVsSaulQuestions.filter((q) => DEMO_QUESTIONS.includes(q.id)).map((q) => [q.id, q]));

interface Overlay {
  title: string | null;
  note: string | null;
  speech: Line | null;
  demo: SceneFrame['demo'] | null;
}

/**
 * The caption sits below everyone's feet: from just under the ground line down to whatever is at
 * the foot of the screen (the example question, or Skip). It is made smaller to fit
 * there rather than ever covering anyone.
 */
function placeSpeech(el: HTMLDivElement | null, ground: number, card: HTMLDivElement | null) {
  if (!el || !el.offsetParent) return;
  const host = el.offsetParent as HTMLElement;
  const hr = host.getBoundingClientRect();
  const top = ground + 10;
  let bottom = hr.height - 66;
  if (card) {
    const cr = card.getBoundingClientRect();
    if (cr.height > 0 && Number(getComputedStyle(card).opacity) > 0.02 && cr.top - hr.top > hr.height * 0.4) bottom = Math.min(bottom, cr.top - hr.top - 8);
  }
  const text = el.querySelector('p');
  if (!text) return;
  text.style.fontSize = '';
  el.style.top = `${top}px`;
  let size = parseFloat(getComputedStyle(text).fontSize) || 18;
  while (el.offsetHeight > bottom - top && size > 11) {
    size -= 1;
    text.style.fontSize = `${size}px`;
  }
  // Last resort: smaller still, but never over anyone.
  while (el.offsetHeight > bottom - top && size > 9) {
    size -= 1;
    text.style.fontSize = `${size}px`;
  }
}

/**
 * The prologue (see prologue.ts) played full screen: the story so far, then a
 * demonstration of play. Skip ends it at once; either way `onDone` follows.
 */
export function PrologueScreen({ onDone, onExit }: { onDone: () => void; onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speechRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<GameAudio | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const reduced = useReducedMotion();
  const [soundOn, setSoundOn] = useState(true);
  const [o, setO] = useState<Overlay>({ title: null, note: null, speech: null, demo: null });
  const skipRef = useRef<() => void>(() => {});
  const cardRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    const audio = new GameAudio();
    audioRef.current = audio;
    setSoundOn(audio.on);
    const canvas = canvasRef.current!;
    const renderer = new Renderer(canvas, 'gibeah-night');
    // Wide screens: the ground a little higher, so the captions fit under everyone's feet.
    renderer.landscapeGround = 0.7;
    renderer.resize();
    // The canvas can change size without the window doing so (the preview's phone and desktop switch).
    const ro = new ResizeObserver(() => renderer.resize());
    ro.observe(canvas);

    const scene = prologueScene();
    audio.preload([], scene.lines);
    let t = 0;
    let ended = false;
    const fired = new Set<number>();
    let speech: Line | null = null;
    let speechT = 0;
    const api: CueApi = {
      say: (key, interrupt) => {
        const l = voiceLine(key);
        if (!l) return;
        audio.say(l, interrupt);
        speech = l;
        const secs = lineAudioSeconds(key);
        speechT = secs > 0 ? secs + 0.8 : l.text.split(' ').length * 0.42 + 1;
      },
      sfx: (name) => {
        if (name === 'throw') audio.saulThrow();
        else if (name === 'fall' || name === 'thud') audio.fall();
        else if (name === 'windup') audio.saulWindup();
      },
      shake: (px) => (renderer.shake = px),
      ask: (done) => done(true),
      decide: (done) => done(false),
      grant: () => {},
    };
    const finish = () => {
      if (ended) return;
      ended = true;
      audio.stopSpeech();
      doneRef.current();
    };
    skipRef.current = finish;

    let tick = 0;
    let lastStep = NaN;
    let last: Overlay = { title: null, note: null, speech: null, demo: null };
    const loop = new GameLoop(
      (dt) => {
        if (ended) return;
        t += dt;
        scene.cues.forEach((c, i) => {
          if (!fired.has(i) && t >= c.at) {
            fired.add(i);
            c.run(api);
          }
        });
        if (speechT > 0) {
          speechT -= dt;
          if (speechT <= 0) speech = null;
        }
        if (t >= scene.duration) finish();
      },
      (now) => {
        renderer.resetFigures();
        const f = scene.frame(Math.min(t, scene.duration), renderer.view);
        drawScene(renderer, f, now / 1000, 1 / 60);
        // David's footfalls whenever he runs
        const runner = f.actors.find((a) => a.spec.kind === 'david' && (a.spec.pose === 'run' || (a.spec.pose === 'whirl' && a.spec.phase !== undefined)) && !(a.h ?? 0));
        if (runner) {
          const n = Math.floor((runner.spec.phase ?? 0) / Math.PI);
          if (n !== lastStep && Math.abs(n - lastStep) < 3) audio.footstep(0.55);
          lastStep = n;
        } else lastStep = NaN;
        placeSpeech(speechRef.current, renderer.view.groundY, cardRef.current);
        tick++;
        if (tick % 4 === 0) {
          const next: Overlay = { title: f.title ?? null, note: f.note ?? null, speech, demo: f.demo ?? null };
          if (
            next.title !== last.title ||
            next.note !== last.note ||
            next.speech !== last.speech ||
            JSON.stringify(next.demo) !== JSON.stringify(last.demo)
          ) {
            last = next;
            setO(next);
          }
        }
      },
    );
    loop.start();
    const tw = window as unknown as { __VAYIKRA_TEST__?: boolean; __dvsPrologue?: { seek: (s: number) => void; duration: number } };
    if (tw.__VAYIKRA_TEST__)
      tw.__dvsPrologue = {
        duration: scene.duration,
        seek: (sec: number) => {
          t = sec;
          speech = null;
          speechT = 0;
          fired.clear();
          scene.cues.forEach((c, i) => c.at < sec && fired.add(i));
        },
      };
    return () => {
      loop.stop();
      ro.disconnect();
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Reduced motion: no cinematic, straight on.
  useEffect(() => {
    if (reduced) doneRef.current();
  }, [reduced]);

  const toggleSound = () => {
    const a = audioRef.current;
    if (!a) return;
    a.setOn(!a.on);
    setSoundOn(a.on);
  };

  const q = o.demo ? QUESTIONS[o.demo.id] : null;

  return (
    <div className={s.root}>
      <div className={s.surface}>
        <canvas ref={canvasRef} className={s.canvas} aria-label="The story of David and Saul" />
      </div>

      <div className={s.top}>
        <button className={s.iconBtn} onClick={onExit} aria-label="Leave">
          <Icon name="close" size={18} />
        </button>
        <span />
        <span />
      </div>
      <button className={s.soundBtn} onClick={toggleSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'} aria-pressed={soundOn}>
        <SoundIcon on={soundOn} />
      </button>

      {o.speech && o.speech.text !== o.title && (
        <div
          key={o.speech.text}
          ref={speechRef}
          className={`${s.speech} ${o.speech.who === 'narrator' ? '' : s.speechChar}`}
          style={o.speech.who === 'narrator' ? undefined : ({ '--tone': toneOf(SPEAKER_KIND[o.speech.who]) } as CSSProperties)}
          aria-live="polite"
        >
          <span className={s.speechWho}>{SPEAKER[o.speech.who]}</span>
          <p className={s.speechText}>“{o.speech.text}”</p>
          {o.speech.ref && <span className={`${s.subRef} mono`}>{o.speech.ref}</span>}
        </div>
      )}

      {o.title && (
        <div className={s.sceneTitle} key={o.title}>
          <span className={s.sceneTitleText}>{o.title}</span>
          {o.note && <span className={`${s.sceneNote} ${/^\d+$/.test(o.note) ? s.sceneNum : ''} mono`}>{o.note}</span>}
        </div>
      )}

      {q && o.demo && (
        <div
          ref={cardRef}
          className={`${s.question} ${s['q_' + q.difficulty]}`}
          data-hud="bottom"
          aria-hidden
          style={{ opacity: o.demo.show, transform: `translateY(${(1 - o.demo.show) * 24}px)`, pointerEvents: 'none' }}
        >
          <div className={s.qHead}>
            <div className={s.qTags}>
              <DifficultyBadge difficulty={q.difficulty} />
              <span className={`${s.qType} mono`}>{TYPE_LABEL[q.type]}</span>
              <span className={`${s.qCount} mono`}>Example</span>
            </div>
            <span className={s.qTimer} data-phase={o.demo.time > 2 / 3 ? 'green' : o.demo.time > 1 / 3 ? 'yellow' : 'red'}>
              <span style={{ width: `${o.demo.time * 100}%` }} />
            </span>
          </div>
          <QuestionText q={q} />
          <div className={`${s.answers} ${q.type === 'true-false' ? s.answersTF : ''}`}>
            {q.options.map((a, i) => {
              const picked = o.demo!.picked === i;
              const right = i === q.answer;
              return (
                <span
                  key={a}
                  className={s.answer}
                  style={
                    picked
                      ? {
                          borderColor: right ? 'var(--easy)' : 'var(--hard)',
                          background: right ? 'rgba(95, 208, 138, 0.18)' : 'rgba(239, 90, 82, 0.18)',
                          color: 'var(--text)',
                        }
                      : undefined
                  }
                >
                  {a}
                </span>
              );
            })}
          </div>
          <p className={s.qSaul}>Saul has a spear raised. Answer and David will leap it.</p>
        </div>
      )}

      {!(o.demo && o.demo.show > 0) && (
        <button className={s.skip} onClick={() => skipRef.current()}>
          Skip
        </button>
      )}
    </div>
  );
}
