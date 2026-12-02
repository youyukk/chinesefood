/**
 * 室内厨房环境声：低低的房间底噪、冰箱压缩机、偶尔一滴水，
 * 以及只在起灶时出现的油锅滋啦声。没有脚步声。
 */
export class KitchenAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambient = null;
    this.sizzleGain = null;
    this.sizzleSource = null;
    this.started = false;
    this.enabled = true;
    this.dripTimer = null;
    this.noiseBuffer = null;
  }

  async start() {
    if (!this.ctx) this.create();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch { return; }
    }
    if (!this.started) {
      this.started = true;
      this.buildRoom();
      this.scheduleDrip();
    }
    this.applyMute();
  }

  create() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.65;
    this.master.connect(this.ctx.destination);
    this.ambient = this.ctx.createGain();
    this.ambient.gain.value = 0.55;
    this.ambient.connect(this.master);
    this.noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 4, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.992 + white * 0.008;
      data[i] = white * 0.28 + last * 2.8;
    }
  }

  buildRoom() {
    if (!this.ctx) return;
    // 房间底噪
    const room = this.ctx.createBufferSource();
    room.buffer = this.noiseBuffer;
    room.loop = true;
    const roomFilter = this.ctx.createBiquadFilter();
    roomFilter.type = 'lowpass';
    roomFilter.frequency.value = 380;
    const roomGain = this.ctx.createGain();
    roomGain.gain.value = 0.025;
    room.connect(roomFilter).connect(roomGain).connect(this.ambient);
    room.start();

    // 冰箱压缩机：两个很轻的低频正弦
    for (const [freq, gainValue] of [[58, 0.007], [116, 0.0035]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.value = gainValue;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.05;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = gainValue * 0.35;
      lfo.connect(lfoGain).connect(gain.gain);
      osc.connect(gain).connect(this.ambient);
      osc.start();
      lfo.start();
    }

    // 灶火/油锅的底噪，起灶时淡入。
    const sizzle = this.ctx.createBufferSource();
    sizzle.buffer = this.noiseBuffer;
    sizzle.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1700;
    filter.Q.value = 0.36;
    this.sizzleGain = this.ctx.createGain();
    this.sizzleGain.gain.value = 0.0001;
    sizzle.connect(filter).connect(this.sizzleGain).connect(this.ambient);
    sizzle.start();
    this.sizzleSource = sizzle;
  }

  scheduleDrip() {
    window.clearTimeout(this.dripTimer);
    if (!this.enabled) return;
    this.dripTimer = window.setTimeout(() => {
      if (this.enabled) this.drip();
      this.scheduleDrip();
    }, 5000 + Math.random() * 9000);
  }

  drip() {
    if (!this.ctx || !this.started) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner?.();
    if (pan) { pan.pan.value = Math.random() * 1.2 - 0.6; pan.connect(this.ambient); }
    osc.type = 'sine';
    osc.frequency.setValueAtTime(900 + Math.random() * 500, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.014, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain).connect(pan || this.ambient);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  setStove(on) {
    if (!this.ctx || !this.sizzleGain) return;
    const target = on ? 0.032 : 0.0001;
    this.sizzleGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.sizzleGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.35);
    if (on) {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.25);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.018, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(g).connect(this.ambient);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  }

  note(freq, start, duration = 0.3, gainValue = 0.02, type = 'sine') {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  applyMute() {
    if (!this.ctx || !this.master) return;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(this.enabled ? 0.65 : 0, this.ctx.currentTime + 0.3);
  }

  async toggle() {
    if (!this.started) {
      this.enabled = true;
      await this.start();
      return this.enabled;
    }
    this.enabled = !this.enabled;
    this.applyMute();
    if (this.enabled) this.scheduleDrip();
    else window.clearTimeout(this.dripTimer);
    return this.enabled;
  }
}
