import './styles.css';
import './field/field.css';
import { initSceneMenu } from './scene-menu.js';
import { initI18n } from './i18n/index.js';
import { FieldGame } from './field/FieldGame.js';

const canvas = document.querySelector('#game-canvas');

try {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) throw new Error('WebGL unavailable');
  initI18n().finally(() => {
    initSceneMenu();
    new FieldGame(canvas);
  });
} catch (error) {
  console.error(error);
  const fallback = document.querySelector('#fieldFallback');
  if (fallback) fallback.hidden = false;
  document.querySelector('#fieldLoading')?.classList.add('is-hidden');
  document.querySelector('#fieldIntro')?.classList.add('is-hidden');
}
