import './styles.css';
import './kitchen/kitchen.css';
import { initSceneMenu } from './scene-menu.js';
import { KitchenGame } from './kitchen/KitchenGame.js';

const canvas = document.querySelector('#game-canvas');

try {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) throw new Error('WebGL unavailable');
  initSceneMenu();
  new KitchenGame(canvas);
} catch (error) {
  console.error(error);
  const fallback = document.querySelector('#kitchenFallback');
  if (fallback) fallback.hidden = false;
  document.querySelector('#kitchenLoading')?.classList.add('is-hidden');
  document.querySelector('#kitchenIntro')?.classList.add('is-hidden');
}
