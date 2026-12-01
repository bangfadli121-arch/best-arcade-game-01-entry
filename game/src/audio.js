// All sound is synthesised live with WebAudio: no audio files, no network.
// The context is created on the first real gesture, so browsers never block it.
export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Call from a click or key press; safe to call more than once. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.16;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One short oscillator note with an exponential fade. */
  tone(freq, seconds, type, volume, when = 0, slideTo = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  /** A soft filtered-noise puff for impacts. */
  noise(seconds, volume, lowFreq = 400) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  /** Firefly caught: a bright two-note chime that climbs with the combo. */
  catch(combo = 0) {
    const base = 660 * Math.pow(1.059463, Math.min(combo, 12));
    this.tone(base, 0.16, 'sine', 0.5);
    this.tone(base * 1.5, 0.22, 'sine', 0.35, 0.05);
  }

  /** Storm moth hit: a low thud and a falling buzz. */
  hit() {
    this.noise(0.25, 0.6, 300);
    this.tone(140, 0.3, 'sawtooth', 0.35, 0, 55);
  }

  /** Star shard: a sparkling four-note arpeggio. */
  shard() {
    [880, 1108.7, 1318.5, 1760].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.35, i * 0.06));
  }

  /** A new wave: a short rising fanfare. */
  wave() {
    [392, 523.25, 659.25].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.3, i * 0.07));
  }

  /** The light goes out: three slow descending notes. */
  over() {
    [392, 311.1, 233.1].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.4, i * 0.22));
  }

  /** A life relit by starlight. */
  relight() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.3, i * 0.05));
  }
}
