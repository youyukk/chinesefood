import './styles.css';
import './field/field.css';
import { FieldGame } from './field/FieldGame.js';

const canvas = document.querySelector('#game-canvas');

try {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) throw new Error('WebGL unavailable');
  new FieldGame(canvas);
} catch (error) {
  console.error(error);
  const fallback = document.querySelector('#fieldFallback');
  if (fallback) fallback.hidden = false;
  document.querySelector('#fieldLoading')?.classList.add('is-hidden');
  document.querySelector('#fieldIntro')?.classList.add('is-hidden');
}
