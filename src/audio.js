// Procedural Web Audio soundscape for The Dead Signal
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.started = false;
    this.staticGain = null;
    this.droneGain = null;
    this.tunerOsc = null;
    this.tunerGain = null;
    this.noiseBuffer = null;
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.65;
    this.master.connect(this.ctx.destination);

    // Pre-generate 2s white/pinkish noise buffer
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.08 * w) / 1.08;
      data[i] = last * 1.9 + w * 0.35;
    }

    this._startAmbientBeds();
    this.started = true;
  }

  _startAmbientBeds() {
    const ctx = this.ctx;

    // 1. Eerie low cathedral drone (two detuned dark oscillators through lowpass)
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.09;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 175;

    const o1 = ctx.createOscillator();
    o1.type = "sawtooth";
    o1.frequency.value = 55; // A1
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = 82.41; // E2
    const o3 = ctx.createOscillator();
    o3.type = "sine";
    o3.frequency.value = 55.6; // subtle beating

    o1.connect(droneFilter);
    o2.connect(droneFilter);
    o3.connect(droneFilter);
    droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.master);
    o1.start();
    o2.start();
    o3.start();

    // 2. Subtle rain/fog bed
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1100;
    rainFilter.Q.value = 0.6;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.032;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.master);
    rainSrc.start();

    // 3. Proximity-driven CRT static bed
    const statSrc = ctx.createBufferSource();
    statSrc.buffer = this.noiseBuffer;
    statSrc.loop = true;
    const statFilter = ctx.createBiquadFilter();
    statFilter.type = "bandpass";
    statFilter.frequency.value = 2600;
    statFilter.Q.value = 1.4;
    this.staticGain = ctx.createGain();
    this.staticGain.gain.value = 0.008;
    statSrc.connect(statFilter);
    statFilter.connect(this.staticGain);
    this.staticGain.connect(this.master);
    statSrc.start();

    // 4. Tuner carrier tone (silent unless tuning)
    this.tunerOsc = ctx.createOscillator();
    this.tunerOsc.type = "sine";
    this.tunerOsc.frequency.value = 240;
    this.tunerGain = ctx.createGain();
    this.tunerGain.gain.value = 0;
    this.tunerOsc.connect(this.tunerGain);
    this.tunerGain.connect(this.master);
    this.tunerOsc.start();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.65, this.ctx.currentTime, 0.04);
    }
  }

  setStaticProximity(level) {
    if (!this.staticGain || !this.ctx) return;
    const g = 0.006 + Math.min(1, Math.max(0, level)) * 0.16;
    this.staticGain.gain.setTargetAtTime(g, this.ctx.currentTime, 0.08);
  }

  setTunerSignal(active, alignment = 0) {
    if (!this.tunerGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.tunerGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }
    this.tunerOsc.frequency.setTargetAtTime(190 + alignment * 260, now, 0.04);
    this.tunerGain.gain.setTargetAtTime(0.035 + alignment * 0.08, now, 0.05);
  }

  playFootstep(onStone = false) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = onStone ? 820 + Math.random() * 240 : 420 + Math.random() * 140;
    f.Q.value = onStone ? 2.2 : 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(onStone ? 0.055 : 0.048, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now, Math.random() * 1.2, 0.085);
  }

  playKick(stage = 1, hit = false) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(stage === 3 ? 650 : 950, now);
    f.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now, Math.random(), 0.16);

    // Impact thud
    if (hit) {
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(stage === 3 ? 175 : 145, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(stage === 3 ? 0.36 : 0.24, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(og);
      og.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  }

  playFoxfireCast() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(420, now);
    f.frequency.exponentialRampToValueAtTime(1600, now + 0.12);
    f.frequency.exponentialRampToValueAtTime(340, now + 0.34);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now, Math.random(), 0.38);

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.24);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.11, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(og);
    og.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  playFoxfireBoom() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(980, now);
    f.frequency.exponentialRampToValueAtTime(140, now + 0.36);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now, Math.random(), 0.4);
  }

  playDodge() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now, Math.random(), 0.13);
  }

  playHurt() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playStaticBurst() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 3200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(now, Math.random(), 0.3);
  }

  playShrineTuned() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [220, 329.63, 440, 659.25];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.14, now + idx * 0.08 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.08 + 0.9);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.95);
    });
  }

  playGateUnseal() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.linearRampToValueAtTime(48, now + 1.4);
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 180;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(f);
    f.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 1.55);
  }
}
