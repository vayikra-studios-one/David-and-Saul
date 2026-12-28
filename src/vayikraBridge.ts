/**
 * Keeps this game's progress with the player's VAYIKRa account when it is played inside the VAYIKRa
 * app (app.vayikramedia.com and the phone apps). Played on its own, the game simply saves on this
 * device.
 *
 * The app and the game talk by window.postMessage (the app's docs/studio-games.md):
 *   game → app  { vayikra: 1, type: 'ready', exits: true }   (it has its own way back to the app)
 *   app → game  { vayikra: 1, type: 'load', state, updatedAt, admin }   what the account has kept
 *   game → app  { vayikra: 1, type: 'save', total, completed, state, updatedAt }
 *   game → app  { vayikra: 1, type: 'close' }                 back to the app's Games page
 *   game → app  { vayikra: 1, type: 'track', name, details }  a game event for the app's analytics
 *   game → app  { vayikra: 1, type: 'open', path }            open a person or place in the app
 *
 * "state" is every localStorage value whose name starts with the prefix, so whatever the game saves
 * goes with the player to their other devices. When the account's copy is newer than this
 * browser's, it replaces this browser's and the game starts again with it.
 */
/** The VAYIKRa app's own addresses: the only ones this game listens to or tells its progress. */
const APP = /^(https:\/\/(app\.)?vayikramedia\.com|https:\/\/[a-z0-9-]+-vayikra-media\.vercel\.app|capacitor:\/\/localhost|https?:\/\/localhost(:\d+)?)$/;

let app: string | null = null;
let admin = false;
const adminListeners = new Set<() => void>();

/** Inside the VAYIKRa app (in its frame). */
export const embedded = (): boolean => typeof window !== 'undefined' && window.parent !== window;

/** The app has said this player is one of its administrators (every level open). */
export const isAdmin = (): boolean => admin;
export function onAdmin(l: () => void): () => void {
  adminListeners.add(l);
  return () => adminListeners.delete(l);
}

function post(msg: Record<string, unknown>) {
  if (!embedded()) return;
  // Before the app has answered, only "ready" may go to any parent; everything else waits for the app.
  if (app) window.parent.postMessage({ vayikra: 1, ...msg }, app);
}

/** Leave the game: back to the app's Games page (only inside the app). */
export function closeGame(): boolean {
  if (!embedded()) return false;
  post({ type: 'close' });
  return true;
}

/** Tell the app about a game event (level started, completed…), for its analytics. */
export function forwardTrack(name: string, details?: Record<string, unknown>) {
  post({ type: 'track', name, details: details ?? {} });
}

/** Open one of the app's pages (a person or place); true if the app was asked. */
export function openInApp(path: string): boolean {
  if (!embedded() || !app) return false;
  post({ type: 'open', path });
  return true;
}

export function startVayikraBridge(opts: { prefix: string; total: number; completed: () => number[] }): void {
  if (!embedded()) return;
  const PREFIX = opts.prefix;
  const STAMP = `${PREFIX}vayikra-updated`;
  let timer = 0;

  const collect = (): Record<string, string> => {
    const out: Record<string, string> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX) && k !== STAMP) out[k] = localStorage.getItem(k) ?? '';
      }
    } catch {
      /* no storage */
    }
    return out;
  };
  const stamp = (): string | null => {
    try {
      return localStorage.getItem(STAMP);
    } catch {
      return null;
    }
  };
  const send = (): void =>
    post({ type: 'save', total: opts.total, completed: opts.completed(), state: collect(), updatedAt: stamp() ?? new Date(0).toISOString() });

  // Every save the game makes is stamped and, a moment later, sent to the app.
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
    setItem.call(this, key, value);
    if (this === localStorage && key.startsWith(PREFIX) && key !== STAMP) {
      try {
        setItem.call(localStorage, STAMP, new Date().toISOString());
      } catch {
        /* no storage */
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(send, 400);
    }
  };

  window.addEventListener('message', (e: MessageEvent) => {
    if (e.source !== window.parent || !APP.test(e.origin)) return;
    const m = e.data as { vayikra?: number; type?: string; state?: unknown; updatedAt?: unknown; admin?: unknown } | null;
    if (!m || m.vayikra !== 1 || m.type !== 'load') return;
    app = e.origin;
    if (m.admin === true && !admin) {
      admin = true;
      adminListeners.forEach((l) => l());
    }
    const theirs = typeof m.updatedAt === 'string' ? Date.parse(m.updatedAt) : NaN;
    const mine = Date.parse(stamp() ?? '');
    if (m.state && typeof m.state === 'object' && !Number.isNaN(theirs) && (Number.isNaN(mine) || theirs > mine)) {
      // The account has newer progress (another device, or this player's progress from before the
      // game moved here): use it, and start again with it.
      try {
        for (const k of Object.keys(collect())) localStorage.removeItem(k);
        for (const [k, v] of Object.entries(m.state as Record<string, unknown>)) if (k.startsWith(PREFIX) && typeof v === 'string') setItem.call(localStorage, k, v);
        setItem.call(localStorage, STAMP, new Date(theirs).toISOString());
        location.reload();
        return;
      } catch {
        /* no storage: carry on with what's here */
      }
    }
    send(); // tell the app (and the account) what this browser has
  });

  // "exits": the game has its own way back to the app's Games page, so the app hides its button.
  window.parent.postMessage({ vayikra: 1, type: 'ready', exits: true }, '*');
}
