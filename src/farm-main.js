import './styles.css';
import './farm/farm.css';
import { initSceneMenu } from './scene-menu.js';
import { initI18n } from './i18n/index.js';
import { FarmGame } from './farm/FarmGame.js';

const canvas = document.querySelector('#game-canvas');

try {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) throw new Error('WebGL unavailable');
  initI18n().finally(() => {
    initSceneMenu();
    new FarmGame(canvas);
  });
} catch (error) {
  console.error(error);
  const fallback = document.querySelector('#farmFallback');
  if (fallback) fallback.hidden = false;
  document.querySelector('#farmLoading')?.classList.add('is-hidden');
  document.querySelector('#farmIntro')?.classList.add('is-hidden');
}
