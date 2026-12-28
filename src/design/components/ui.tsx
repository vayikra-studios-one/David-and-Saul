import { WithVayikra } from './Vayikra';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link } from '../../lib/router';
import { Icon } from './Icon';
import { embedded, openInApp } from '../../vayikraBridge';
import s from './ui.module.css';

type Kind = 'person' | 'place' | 'game';

const hrefFor = (kind: Kind, id: string) =>
  kind === 'person' ? `/genealogy/person/${id}` : kind === 'place' ? `/maps/${id}` : `/games/${id}`;

const dotClass = { person: s.dotPerson, place: s.dotPlace, game: s.dotGame };

/**
 * A person, place or game from the VAYIKRa app. Inside the app it opens that page there; played
 * on its own it is a label.
 */
export function EntityChip({ kind, id, label, meta }: { kind: Kind; id: string; label: string; meta?: string }) {
  const inner = (
    <>
      <span className={`${s.dot} ${dotClass[kind]}`} aria-hidden="true" />
      {label}
      {meta && <span className={s.chipMeta}>{meta}</span>}
    </>
  );
  if (!embedded()) return <span className={s.chip}>{inner}</span>;
  return (
    <button type="button" className={s.chip} onClick={() => openInApp(hrefFor(kind, id))}>
      {inner}
    </button>
  );
}

export function Chips({ children }: { children: ReactNode }) {
  return <div className={s.chips}>{children}</div>;
}

export function Ref({ children }: { children: ReactNode }) {
  return <span className={s.ref}>{children}</span>;
}

export function PageHeader({ eyebrow, title, lead, action }: { eyebrow: string; title: ReactNode; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className={s.header}>
      <span className="eyebrow">
        <WithVayikra text={eyebrow} />
      </span>
      {action ? (
        <div className={s.titleRow}>
          <h1 className={s.headerTitle}>{title}</h1>
          {action}
        </div>
      ) : (
        <h1 className={s.headerTitle}>{title}</h1>
      )}
      {lead && <p className={s.headerLead}>{lead}</p>}
    </header>
  );
}

export function BackLink({ to, children, actions }: { to: string; children: ReactNode; actions?: ReactNode }) {
  const back = (
    <Link to={to} className={s.back}>
      <Icon name="back" size={16} />
      {children}
    </Link>
  );
  if (to === '/' && !actions) return <div className={s.crumbs}>{back}</div>;
  // Deeper pages keep a way straight back to the home page as well; page actions (read aloud) sit beside it.
  return (
    <div className={s.crumbs}>
      {back}
      <span className={s.crumbActions}>
        {actions}
        {to !== '/' && <HomeLink />}
      </span>
    </div>
  );
}

/**
 * A line of text that never wraps: its type shrinks until it fits the width
 * (poem titles), and grows back to `max` when there is room.
 */
export function FitLine({ children, className, max, fitTo }: { children: ReactNode; className?: string; max: number; fitTo?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = `${max}px`;
      const w = el.clientWidth;
      let need = el.scrollWidth;
      // `fitTo`: size the line as this other text would be (a set of titles all at one size).
      if (fitTo) {
        const probe = document.createElement('span');
        probe.textContent = fitTo;
        probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0';
        el.appendChild(probe);
        need = Math.max(need, probe.scrollWidth);
        probe.remove();
      }
      if (need > w && w > 0) el.style.fontSize = `${Math.max(12, Math.floor(max * (w / need) * 10) / 10 - 0.2)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement ?? el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [children, max, fitTo]);
  return (
    <h1 ref={ref} className={`${s.fitLine} ${className ?? ''}`}>
      {children}
    </h1>
  );
}

/** A quiet link back to the home page, for every page that opens from it. */
export function HomeLink({ floating }: { floating?: boolean }) {
  return (
    <Link to="/" className={`${s.home} ${floating ? s.homeFloating : ''}`} aria-label="Home">
      <Icon name="home" size={16} />
      <span>Home</span>
    </Link>
  );
}
