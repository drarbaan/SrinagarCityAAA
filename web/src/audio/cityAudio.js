export class CityAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
  }

  toggle() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      // Engine hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;
      this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engineOsc.start();

      // Emergency siren
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.value = 660;
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0.0;
      this.sirenOsc.connect(this.sirenGain).connect(this.ctx.destination);
      this.sirenOsc.start();
    }

    this.enabled = !this.enabled;
    if (this.enabled && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.enabled) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.enabled;
  }

  update(speedKmh, inAmbulance, sirenOn, elapsed) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (inAmbulance) {
      const freq = 52 + Math.min(110, speedKmh * 1.35);
      this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0.032, now, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.08);
    }

    if (inAmbulance && sirenOn) {
      const hiLo = Math.sin(elapsed * 7.5) > 0 ? 840 : 620;
      this.sirenOsc.frequency.setTargetAtTime(hiLo, now, 0.03);
      this.sirenGain.gain.setTargetAtTime(0.038, now, 0.04);
    } else {
      this.sirenGain.gain.setTargetAtTime(0.0, now, 0.04);
    }
  }
}
