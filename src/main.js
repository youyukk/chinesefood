import './styles.css';
import { initSceneMenu } from './scene-menu.js';
import { initI18n } from './i18n/index.js';
import { Game } from './game/Game.js';

const canvas = document.querySelector('#game-canvas');

function supportsWebGL() {
  try {
    const test = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (test.getContext('webgl2') || test.getContext('webgl') || test.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

if (!canvas) {
  console.error('找不到画布元素');
} else if (!supportsWebGL()) {
  const fallback = document.querySelector('#webglFallback');
  const loading = document.querySelector('#loading');
  if (fallback) fallback.hidden = false;
  if (loading) loading.classList.add('is-done');
} else {
  try {
    initI18n().finally(() => {
      initSceneMenu();
      const game = new Game(canvas);
      if (import.meta.hot) {
        import.meta.hot.dispose(() => game.destroy?.());
      }
    });
  } catch (error) {
    console.error(error);
    const fallback = document.querySelector('#webglFallback');
    const loading = document.querySelector('#loading');
    if (fallback) fallback.hidden = false;
    if (loading) loading.classList.add('is-done');
  }
}
