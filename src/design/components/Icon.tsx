/** Line icons drawn for Vayikra. 24px grid, 1.5 stroke. */
const paths = {
  home: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" />
      <path d="M12 8.5l1.6 3.5L12 15.5 10.4 12z" fill="currentColor" stroke="none" />
    </>
  ),
  games: (
    <>
      <path d="M3 18c3-1 4.5-4 7-4s3.5 2 6 2 3.5-2 5-2" />
      <circle cx="16.5" cy="6.5" r="2" />
      <path d="M4 9l3.5 1.5L10 7" />
    </>
  ),
  genealogy: (
    <>
      <circle cx="12" cy="4.5" r="2" />
      <circle cx="5.5" cy="19" r="2" />
      <circle cx="12" cy="19" r="2" />
      <circle cx="18.5" cy="19" r="2" />
      <path d="M12 6.5v6M5.5 17v-4.5h13V17M12 12.5V17" />
    </>
  ),
  maps: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c-2.6 2.4-3.8 5.3-3.8 8.5s1.2 6.1 3.8 8.5M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5" />
    </>
  ),
  /** Devarim Media: the quill sweeping up from its nib, with the D beneath it (from the logo). */
  devarim: (
    <>
      <path d="M5 13.2C8.4 8.6 13.4 4.9 20.5 3c-1.6 4.6-5.2 8.4-10.6 10.4" />
      <path d="M8.6 12.9c2.3-.6 4.6-1.6 6.4-3.3M11.4 9.4 16 6" />
      <path d="M5 13.2 3.6 14.6" />
      <path d="M6.2 15.4v5.4h3.2a2.7 2.7 0 0 0 0-5.4z" />
    </>
  ),
  /** Vayikra Media: the M, its V running to a point, with the flame rising inside it (from the logo). */
  vayikra: (
    <>
      <path d="M4 5.5c1 .4 1.6 1.3 1.6 2.6v9.2c0 1.2-.7 2.1-1.9 2.6" />
      <path d="M20 5.5c-1 .4-1.6 1.3-1.6 2.6v9.2c0 1.2.7 2.1 1.9 2.6" />
      <path d="M4 5.5h2.6L12 20.5l5.4-15H20" />
      <path d="M12 15.2c-1.7-1.6-2-3.8-.4-6 .3-1.2.2-2.3-.2-3.4 1.9 1.1 3.1 3 2.6 5.2-.3 1.6-.9 2.9-2 4.2z" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.3 15.3 20.5 20.5" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20.5c.9-3.9 3.9-6 7.5-6s6.6 2.1 7.5 6" />
    </>
  ),
  bookmark: <path d="M6.5 3.5h11v17L12 16.5l-5.5 4z" />,
  bookmarked: <path d="M6.5 3.5h11v17L12 16.5l-5.5 4z" fill="currentColor" />,
  external: (
    <>
      <path d="M13.5 4.5h6v6M19.5 4.5l-8.5 8.5" />
      <path d="M17.5 13.5v5a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18.5V8.5A1.5 1.5 0 0 1 6 7h5" />
    </>
  ),
  share: (
    <>
      <path d="M12 14.5V3.5M8 7.5l4-4 4 4" />
      <path d="M8.5 10.5H6.5A1.5 1.5 0 0 0 5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7a1.5 1.5 0 0 0-1.5-1.5h-2" />
    </>
  ),
  play: <path d="M8 5.5v13l10-6.5z" />,
  speaker: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  stop: <rect x="7" y="7" width="10" height="10" rx="1.5" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  // Previous / next song: a triangle against a bar
  prev: (
    <>
      <path d="M17.5 6.5v11l-8-5.5z" />
      <path d="M6.5 6v12" />
    </>
  ),
  next: (
    <>
      <path d="M6.5 6.5v11l8-5.5z" />
      <path d="M17.5 6v12" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  replay: (
    <>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4h4" />
    </>
  ),
  pin: (
    <>
      <circle cx="12" cy="10" r="3" />
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.4M6.3 7.3C3.9 8.9 2.5 12 2.5 12S6 18.5 12 18.5c1.7 0 3.2-.5 4.5-1.2" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3.5 3.5l17 17" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="1.5" />
      <path d="M3.5 6.5 12 13l8.5-6.5" />
    </>
  ),
  shield: <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z" />,
  signOut: (
    <>
      <path d="M14.5 4.5h-8a1.5 1.5 0 0 0-1.5 1.5v12a1.5 1.5 0 0 0 1.5 1.5h8" />
      <path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="1.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  muted: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  note: (
    <>
      <path d="M9 18V5.5l10-2V16" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2" />
      <path d="M11 18.5h2" />
    </>
  ),
  tablet: (
    <>
      <rect x="4.5" y="3" width="15" height="18" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  computer: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="1.5" />
      <path d="M8.5 20h7M12 16.5V20" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  chart: <path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c-2.6 2.4-3.8 5.3-3.8 8.5s1.2 6.1 3.8 8.5M12 3.5c2.6 2.4 3.8 5.3 3.8 8.5s-1.2 6.1-3.8 8.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="16.5" cy="9.5" r="2.4" />
      <path d="M15.5 14.2c2.4-.2 4.4 1.4 5 4.3" />
    </>
  ),
  grip: (
    <>
      <circle cx="9" cy="6" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="9" cy="18" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="15" cy="18" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  pointer: <path d="M6 3.5 18 12l-5.2 1.3L15.5 20l-2.3 1-2.7-6.6L6 18z" />,
  /** A thumb up: like on YouTube. */
  like: <path d="M7.5 10.5v9.5M7.5 10.5 11 3.8c1.6 0 2.6 1.2 2.3 2.8l-.6 3.4h5.1a2 2 0 0 1 2 2.4l-1.3 6a2 2 0 0 1-2 1.6H7.5M7.5 10.5H4.5a1 1 0 0 0-1 1V19a1 1 0 0 0 1 1h3" />,
  liked: <path d="M7.5 10.5v9.5M7.5 10.5 11 3.8c1.6 0 2.6 1.2 2.3 2.8l-.6 3.4h5.1a2 2 0 0 1 2 2.4l-1.3 6a2 2 0 0 1-2 1.6H7.5M7.5 10.5H4.5a1 1 0 0 0-1 1V19a1 1 0 0 0 1 1h3" fill="currentColor" fillOpacity={0.9} />,
  comment: <path d="M4 5.5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10l-4.5 3.5v-3.5H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z" />,
  /** A record. */
  record: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M7.6 8.6a5.5 5.5 0 0 1 3-2" />
    </>
  ),
  check: <path d="M5 12.5 10 17.5 19.5 7" />,
  bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" />,
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
