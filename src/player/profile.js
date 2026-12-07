// 浏览器指纹 + 本地游戏记录。
// 指纹只在本机生成并保存 hash，不发送到服务器；记录按指纹隔离在 localStorage。
const FP_KEY = 'xunwei-player-fp-v1';
const CURRENT_KEY = 'xunwei-player-current-v1';
const DATA_PREFIX = 'xunwei-player-data-v1:';

function hashString(value) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function canvasSignature() {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'no-canvas';
    const gradient = ctx.createLinearGradient(0, 0, 280, 80);
    gradient.addColorStop(0, '#1f3b32');
    gradient.addColorStop(1, '#e6c981');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 280, 80);
    ctx.font = '18px "Songti SC", serif';
    ctx.fillStyle = '#f7e8c8';
    ctx.fillText('寻味山河 · 鲜 · 火 · 田', 12, 34);
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.arc(230, 42, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,50,40,.55)';
    ctx.fillRect(12, 52, 120 + (navigator.hardwareConcurrency || 0) * 3, 3);
    return canvas.toDataURL('image/png').slice(-1800);
  } catch {
    return 'canvas-fallback';
  }
}

function webglSignature() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return 'no-webgl';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const version = gl.getParameter(gl.VERSION);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return `${vendor}|${renderer}|${version}`;
  } catch {
    return 'webgl-fallback';
  }
}

function fingerprintSource() {
  const nav = navigator;
  return [
    canvasSignature(),
    webglSignature(),
    nav.userAgent,
    nav.platform || '',
    nav.language || '',
    (nav.languages || []).join(','),
    nav.hardwareConcurrency || 0,
    nav.deviceMemory || 0,
    nav.maxTouchPoints || 0,
    screen.width, screen.height, screen.colorDepth, screen.pixelDepth,
    window.devicePixelRatio || 1,
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    new Date().getTimezoneOffset(),
  ].join('::');
}

export function getFingerprint() {
  try {
    const cached = localStorage.getItem(FP_KEY);
    if (cached && /^p-[0-9a-f]{16}$/.test(cached)) return cached;
    const fingerprint = `p-${hashString(fingerprintSource())}`;
    localStorage.setItem(FP_KEY, fingerprint);
    return fingerprint;
  } catch {
    return `p-${hashString(fingerprintSource())}`;
  }
}

function dataKey(fingerprint) {
  return `${DATA_PREFIX}${fingerprint}`;
}

function blankPlayer(fingerprint) {
  return {
    fingerprint,
    coins: 0,
    records: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function loadPlayer() {
  const fingerprint = getFingerprint();
  try {
    const raw = localStorage.getItem(dataKey(fingerprint));
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.records)) {
      return {
        ...blankPlayer(fingerprint),
        ...parsed,
        fingerprint,
        coins: Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 0,
        records: parsed.records.slice(0, 200),
      };
    }
    const player = blankPlayer(fingerprint);
    localStorage.setItem(dataKey(fingerprint), JSON.stringify(player));
    localStorage.setItem(CURRENT_KEY, fingerprint);
    return player;
  } catch {
    return blankPlayer(fingerprint);
  }
}

export function addDishRecord(record) {
  const player = loadPlayer();
  const coins = Math.max(0, Math.floor(Number(record.coins) || 0));
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    ...record,
    coins,
  };
  player.coins += coins;
  player.records.unshift(entry);
  player.records = player.records.slice(0, 200);
  player.updatedAt = entry.at;
  try {
    localStorage.setItem(dataKey(player.fingerprint), JSON.stringify(player));
    localStorage.setItem(CURRENT_KEY, player.fingerprint);
  } catch {
    // 无痕模式/localStorage 被禁用时仍返回本次结果。
  }
  window.dispatchEvent(new CustomEvent('xunwei:player-update', { detail: { player, entry } }));
  return { player, entry };
}

export function refreshPlayerHud() {
  const player = loadPlayer();
  for (const el of document.querySelectorAll('[data-player-coins]')) {
    el.textContent = String(player.coins);
  }
  for (const el of document.querySelectorAll('[data-player-dishes]')) {
    el.textContent = String(player.records.length);
  }
  return player;
}

export function initPlayerHud() {
  refreshPlayerHud();
  window.addEventListener('xunwei:player-update', refreshPlayerHud);
  return loadPlayer();
}
