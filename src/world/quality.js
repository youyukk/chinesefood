// 运行参数：优先保证 Mac/Intel 集显与移动端不会长时间满载。
// 可用 ?quality=high / ?quality=low 手动覆盖自动判断。
function readGpuName() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name || '');
  } catch {
    return '';
  }
}

export function detectQuality({ mobile = false } = {}) {
  const requested = new URLSearchParams(window.location.search).get('quality');
  const gpu = readGpuName();
  const cores = navigator.hardwareConcurrency || 4;
  const intelIntegrated = /Intel|Iris|HD Graphics|UHD Graphics/i.test(gpu);
  const software = /SwiftShader|Software|llvmpipe/i.test(gpu);
  const low = requested === 'low' || (!requested && (mobile || intelIntegrated || software || cores <= 8));

  if (requested === 'high') {
    return {
      low: false,
      mobile,
      dprCap: 1.35,
      antialias: true,
      shadows: mobile ? 512 : 1024,
      fishCap: 346,
      fishHz: 30,
      textureSize: 512,
      lowDetail: false,
    };
  }

  return {
    low,
    mobile,
    dprCap: low ? 1 : 1.35,
    antialias: !low,
    shadows: low ? 0 : (mobile ? 512 : 1024),
    fishCap: low ? 128 : (mobile ? 120 : 346),
    fishHz: low ? 24 : 30,
    textureSize: low ? 256 : 512,
    lowDetail: low,
  };
}
