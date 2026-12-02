/**
 * 全部声音由 Web Audio 实时合成，不依赖外部音频文件。
 * 水声、风、鸟鸣、脚步、收网与琵琶式叮咚都很轻，留白比热闹重要。
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambientBus = null;
    this.effectsBus = null;
    this.started = false;
    this.enabled = true;
    this.birdTimer = null;
    this.noiseBuffer = null;
  }

  async start() {
    if (!this.ctx) this.create();
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return;
      }
    }
    if (!this.started) {
      this.started = true;
      this.buildAmbient();
      this.scheduleBird();
    }
    this.applyMute();
  }

  create() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.82;
    this.master.connect(this.ctx.destination);
    this.ambientBus = this.ctx.createGain();
    this.ambientBus.gain.value = 0.46;
    this.ambientBus.connect(this.master);
    this.effectsBus = this.ctx.createGain();
    this.effectsBus.gain.value = 0.7;
    this.effectsBus.connect(this.master);
    this.noiseBuffer = this.makeNoise(4.5);
  }

  makeNoise(seconds) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.985 + white * 0.015;
      data[i] = white * 0.45 + last * 3.2;
    }
    return buffer;
  }

  buildAmbient() {
    if (!this.ctx) return;
    // 一层缓慢的水面
    const water = this.ctx.createBufferSource();
    water.buffer = this.noiseBuffer;
    water.loop = true;
    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'lowpass';
    waterFilter.frequency.value = 480;
    waterFilter.Q.value = 0.35;
    const waterGain = this.ctx.createGain();
    waterGain.gain.value = 0.042;
    const waterPan = this.ctx.createStereoPanner?.() || null;
    water.connect(waterFilter).connect(waterGain);
    if (waterPan) {
      waterPan.pan.value = -0.12;
      waterGain.connect(waterPan).connect(this.ambientBus);
    } else {
      waterGain.connect(this.ambientBus);
    }
    water.start();

    const breeze = this.ctx.createBufferSource();
    breeze.buffer = this.noiseBuffer;
    breeze.loop = true;
    const breezeFilter = this.ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 1250;
    breezeFilter.Q.value = 0.28;
    const breezeGain = this.ctx.createGain();
    breezeGain.gain.value = 0.007;
    breeze.connect(breezeFilter).connect(breezeGain).connect(this.ambientBus);
    breeze.start(0.3);

    // 让水声随一个极慢的呼吸起伏
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.055;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain).connect(waterGain.gain);
    lfo.start();
  }

  applyMute() {
    if (!this.ctx || !this.master) return;
    const target = this.enabled ? 0.82 : 0;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.35);
  }

  scheduleBird() {
    window.clearTimeout(this.birdTimer);
    if (!this.enabled) return;
    const delay = 6500 + Math.random() * 9000;
    this.birdTimer = window.setTimeout(() => {
      if (this.enabled) this.birdChirp();
      this.scheduleBird();
    }, delay);
  }

  birdChirp() {
    if (!this.ctx || !this.started) return;
    const now = this.ctx.currentTime;
    const pan = this.ctx.createStereoPanner?.();
    if (pan) pan.pan.value = Math.random() * 1.5 - 0.75;
    const out = pan || this.ambientBus;
    if (pan) pan.connect(this.ambientBus);
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i += 1) {
      const t = now + i * 0.15 + Math.random() * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const base = 1700 + Math.random() * 850;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.055);
      osc.frequency.exponentialRampToValueAtTime(base * 0.86, t + 0.17);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.026, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 0.23);
    }
  }

  async toggle() {
    if (!this.started) {
      this.enabled = true;
      await this.start();
      return this.enabled;
    }
    this.enabled = !this.enabled;
    this.applyMute();
    if (this.enabled) this.scheduleBird();
    else window.clearTimeout(this.birdTimer);
    return this.enabled;
  }

  async setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled && !this.started) await this.start();
    else this.applyMute();
    if (enabled && this.ctx) this.scheduleBird();
    else window.clearTimeout(this.birdTimer);
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  noiseBurst({ duration = 0.25, gain = 0.06, from = 1200, to = 300, q = 0.7, type = 'bandpass' }) {
    if (!this.ctx || !this.enabled) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    const t = this.now();
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(g).connect(this.effectsBus);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  note(freq, start, duration, gainValue = 0.045, type = 'sine') {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(this.effectsBus);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  ui() {
    if (!this.ctx || !this.enabled) return;
    this.noiseBurst({ duration: 0.06, gain: 0.018, from: 2200, to: 900, q: 0.5 });
  }

  step() {
    if (!this.ctx || !this.enabled) return;
    this.noiseBurst({ duration: 0.11, gain: 0.024, from: 260, to: 110, q: 0.4, type: 'lowpass' });
  }

  wade() {
    if (!this.ctx || !this.enabled) return;
    this.noiseBurst({ duration: 0.22, gain: 0.035, from: 1500, to: 380, q: 0.4 });
    this.noiseBurst({ duration: 0.32, gain: 0.012, from: 620, to: 160, q: 0.5 });
  }

  cast() {
    if (!this.ctx || !this.enabled) return;
    this.noiseBurst({ duration: 0.35, gain: 0.035, from: 320, to: 1900, q: 0.3 });
    const t = this.now() + 0.1;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(82, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.022, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(g).connect(this.effectsBus);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  splash(strength = 1) {
    if (!this.ctx || !this.enabled) return;
    this.noiseBurst({ duration: 0.42, gain: 0.07 * strength, from: 2600, to: 420, q: 0.35 });
    this.noiseBurst({ duration: 0.75, gain: 0.024 * strength, from: 800, to: 120, q: 0.6 });
    const t = this.now() + 0.04;
    for (let i = 0; i < 3; i += 1) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const f = 180 + i * 80 + Math.random() * 60;
      osc.frequency.setValueAtTime(f, t + i * 0.035);
      osc.frequency.exponentialRampToValueAtTime(f * 1.8, t + i * 0.035 + 0.06);
      g.gain.setValueAtTime(0.0001, t + i * 0.035);
      g.gain.exponentialRampToValueAtTime(0.012, t + i * 0.035 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.035 + 0.12);
      osc.connect(g).connect(this.effectsBus);
      osc.start(t + i * 0.035);
      osc.stop(t + i * 0.035 + 0.14);
    }
  }

  catchSound() {
    if (!this.ctx || !this.enabled) return;
    const t = this.now() + 0.02;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      this.note(f, t + i * 0.07, 0.32, 0.032, 'sine');
      this.note(f * 2, t + i * 0.07 + 0.01, 0.17, 0.012, 'triangle');
    });
  }

  recipeReveal() {
    if (!this.ctx || !this.enabled) return;
    const t = this.now();
    [392, 523.25, 659.25].forEach((f, i) => {
      this.note(f, t + i * 0.12, 0.8, 0.022, 'sine');
    });
  }

  success() {
    if (!this.ctx || !this.enabled) return;
    const t = this.now() + 0.05;
    [392, 523.25, 587.33, 783.99, 1046.5].forEach((f, i) => {
      this.note(f, t + i * 0.13, 1.2, 0.028, 'sine');
      this.note(f * 0.5, t + i * 0.13, 1.4, 0.015, 'triangle');
    });
    this.noiseBurst({ duration: 1.2, gain: 0.015, from: 2200, to: 500, q: 0.4 });
  }

  fail() {
    if (!this.ctx || !this.enabled) return;
    const t = this.now() + 0.03;
    [220, 196, 164.81, 130.81].forEach((f, i) => {
      this.note(f, t + i * 0.18, 1.2, 0.03, 'sine');
    });
    this.note(65.4, t, 1.8, 0.025, 'triangle');
  }
}
