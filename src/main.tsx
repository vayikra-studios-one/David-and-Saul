/**
 * David and Saul: The Escape — a Vayikra Studios game. Played inside the VAYIKRa app (which keeps
 * the player's progress with their account through vayikraBridge.ts), or on its own at
 * vayikra-studios-one.github.io/David-and-Saul/.
 *
 * Screens (hash routes, as when the game was part of the app):
 *   #/games/david-vs-saul             the game's home: difficulty, the route of the flight, the levels
 *   #/games/david-vs-saul/play/<n>    a level
 *   #/games                           leave: back to the app's Games page (inside the app)
 */
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/300.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './design/global.css';
import { navigate, useRoute } from './lib/router';
import { DavidVsSaulOverview } from './features/games/david-vs-saul/DavidVsSaulOverview';
import { PlayScreen } from './features/games/david-vs-saul/play/PlayScreen';
import { closeGame, embedded, startVayikraBridge } from './vayikraBridge';
import { PREFIX, completedLevels } from './lib/store';
import { getEscapeLevels } from './content/repository';

const HOME = '/games/david-vs-saul';

if (embedded()) document.documentElement.classList.add('in-vayikra');
startVayikraBridge({ prefix: PREFIX, total: getEscapeLevels().length, completed: completedLevels });

function Game() {
  const { path, segments } = useRoute();
  const leaving = path === '/games' || path === '/';
  useEffect(() => {
    if (!leaving) return;
    // "Back to the games": inside the app, the app takes over; on its own, the game's home.
    if (path === '/games' && closeGame()) {
      window.history.replaceState(null, '', `#${HOME}`);
      return;
    }
    navigate(HOME);
  }, [leaving, path]);
  if (leaving) return null;
  if (segments[0] === 'games' && segments[1] === 'david-vs-saul' && segments[2] === 'play') return <PlayScreen levelNumber={Number(segments[3]) || 1} />;
  return <DavidVsSaulOverview />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>,
);
