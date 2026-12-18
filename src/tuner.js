// Interactive CRT Broadcast Shrine Frequency Tuner
export class ShrineTuner {
  constructor({ modal, canvas, slider, titleEl, freqEl, lockFillEl, onComplete, onCancel, sound }) {
    this.modal = modal;
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.slider = slider;
    this.titleEl = titleEl;
    this.freqEl = freqEl;
    this.lockFillEl = lockFillEl;
    this.onComplete = onComplete;
    this.onCancel = onCancel;
    this.sound = sound;

    this.active = false;
    this.shrine = null;
    this.value = 18;
    this.lockProgress = 0; // 0..1
    this.time = 0;
    this.keys = { left: false, right: false };

    this.slider.addEventListener("input", () => {
      this.value = parseFloat(this.slider.value);
    });
  }

  open(shrine) {
    this.shrine = shrine;
    this.active = true;
    this.lockProgress = 0;
    this.time = 0;
    // Start away from target frequency
    this.value = shrine.targetFreq > 50 ? 18 : 82;
    this.slider.value = String(this.value);
    this.titleEl.textContent = shrine.name;
    this.lockFillEl.style.width = "0%";
    this.modal.classList.remove("hidden");
  }

  close(cancelled = false) {
    if (!this.active) return;
    this.active = false;
    this.modal.classList.add("hidden");
    this.sound.setTunerSignal(false, 0);
    const s = this.shrine;
    this.shrine = null;
    if (cancelled && this.onCancel) this.onCancel(s);
  }

  setKey(dir, down) {
    this.keys[dir] = down;
  }

  update(dt) {
    if (!this.active || !this.shrine) return;
    this.time += dt;

    const speed = 34;
    if (this.keys.left) this.value = Math.max(0, this.value - speed * dt);
    if (this.keys.right) this.value = Math.min(100, this.value + speed * dt);
    this.slider.value = String(this.value);

    const freqMHz = (88.0 + this.value * 0.2).toFixed(1);
    this.freqEl.textContent = `${freqMHz} MHz`;

    const diff = Math.abs(this.value - this.shrine.targetFreq);
    const alignment = Math.max(0, 1 - diff / 14);
    this.sound.setTunerSignal(true, alignment);

    if (diff <= 5.5) {
      this.lockProgress = Math.min(1, this.lockProgress + dt * 0.72);
    } else {
      this.lockProgress = Math.max(0, this.lockProgress - dt * 0.45);
    }
    this.lockFillEl.style.width = `${Math.round(this.lockProgress * 100)}%`;

    this.render(alignment);

    if (this.lockProgress >= 1) {
      const doneShrine = this.shrine;
      this.close(false);
      if (this.onComplete) this.onComplete(doneShrine);
    }
  }

  render(alignment) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.fillStyle = "#07090f";
    ctx.fillRect(0, 0, w, h);

    // Subtle oscilloscope grid
    ctx.fillStyle = "#131926";
    for (let x = 0; x < w; x += 20) ctx.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 1);

    // Static snow proportional to misalignment
    const snowCount = Math.floor((1 - alignment * 0.85) * 180);
    ctx.fillStyle = "rgba(185, 198, 220, 0.35)";
    for (let i = 0; i < snowCount; i++) {
      const sx = (Math.random() * w) | 0;
      const sy = (Math.random() * h) | 0;
      ctx.fillRect(sx, sy, 2, 1);
    }

    // Target ghost waveform (warm dim amber)
    const targetFreq = 0.045 + this.shrine.targetFreq * 0.0012;
    ctx.strokeStyle = "rgba(255, 174, 43, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < w; x += 3) {
      const y = h * 0.5 + Math.sin(x * targetFreq + this.time * 4.2) * 24;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Player live waveform
    const curFreq = 0.045 + this.value * 0.0012;
    const jitter = (1 - alignment) * 12;
    ctx.strokeStyle = alignment > 0.62 ? "#ffd166" : "#8fb0e0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < w; x += 3) {
      const n = (Math.random() - 0.5) * jitter;
      const y = h * 0.5 + Math.sin(x * curFreq + this.time * 4.2) * 24 + n;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Amber vertical slit eye opening in center as signal locks
    const eyeOpen = Math.max(0, alignment - 0.25) * 1.33 + this.lockProgress * 0.4;
    if (eyeOpen > 0.05) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rx = Math.min(18, 6 + eyeOpen * 11);
      const ry = Math.min(30, 8 + eyeOpen * 22);
      ctx.save();
      ctx.globalAlpha = Math.min(0.95, eyeOpen * 0.85);
      ctx.fillStyle = "#ff9d1c";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff1bd";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.65, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      // Vertical slit pupil
      ctx.fillStyle = "#160802";
      ctx.fillRect(Math.round(cx - 1.5), Math.round(cy - ry * 0.68), 3, Math.round(ry * 1.36));
      ctx.restore();
    }
  }
}
