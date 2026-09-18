/**
 * Lightweight Web Audio SFX + mellow music + soft bird ambience.
 * Synthesized — no asset files required.
 */

let sharedAudio: AudioManager | null = null;

export function getAudio(): AudioManager | null {
  return sharedAudio;
}

export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicOn = true;
  private sfxOn = true;
  private rainGain: GainNode | null = null;
  private rainNodes: AudioNode[] = [];
  private musicGain: GainNode | null = null;
  private musicOsc: OscillatorNode[] = [];
  private birdTimer: number | null = null;
  private started = false;
  private readonly btn: HTMLButtonElement | null;

  constructor() {
    sharedAudio = this;
    this.btn = document.getElementById('music-toggle') as HTMLButtonElement | null;
    this.btn?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.toggleMusic();
    });
    this.syncButton();
    const unlock = () => {
      void this.ensure();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  get musicEnabled() {
    return this.musicOn;
  }

  private async ensure() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    if (!this.started) {
      this.started = true;
      const lite =
        typeof document !== 'undefined' &&
        (document.body.classList.contains('touch-play') ||
          document.body.classList.contains('embedded'));
      // Soft beds on all platforms — birds are cheap pulses; music is quieter on phone
      this.startWindBed(lite ? 0.016 : 0.028);
      this.startMusicBed(lite ? 0.028 : 0.045);
      this.startBirdAmbience(lite);
    }
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicGain) this.musicGain.gain.value = this.musicOn ? (this.musicGain as GainNode & { __base?: number }).__base ?? 0.045 : 0;
    if (this.rainGain) this.rainGain.gain.value = this.musicOn ? (this.rainGain as GainNode & { __base?: number }).__base ?? 0.028 : 0;
    if (!this.musicOn && this.birdTimer != null) {
      window.clearTimeout(this.birdTimer);
      this.birdTimer = null;
    } else if (this.musicOn && this.birdTimer == null && this.started) {
      this.scheduleBird();
    }
    this.syncButton();
  }

  setSfx(on: boolean) {
    this.sfxOn = on;
  }

  private syncButton() {
    if (!this.btn) return;
    this.btn.textContent = this.musicOn ? '♪' : '🔇';
    this.btn.title = this.musicOn ? 'Sound on' : 'Sound off';
    this.btn.setAttribute('aria-pressed', this.musicOn ? 'true' : 'false');
  }

  private startWindBed(level: number) {
    if (!this.ctx) return;
    const gain = this.ctx.createGain();
    gain.gain.value = this.musicOn ? level : 0;
    (gain as GainNode & { __base?: number }).__base = level;
    gain.connect(this.ctx.destination);
    this.rainGain = gain;

    for (let i = 0; i < 2; i++) {
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320 + i * 100;
      filter.Q.value = 0.35;
      const g = this.ctx.createGain();
      g.gain.value = 0.35;
      src.connect(filter);
      filter.connect(g);
      g.connect(gain);
      src.start();
      this.rainNodes.push(src, filter, g);
    }
  }

  /** Soft mellow pad — pentatonic, slow sway. */
  private startMusicBed(level: number) {
    if (!this.ctx) return;
    const gain = this.ctx.createGain();
    gain.gain.value = this.musicOn ? level : 0;
    (gain as GainNode & { __base?: number }).__base = level;
    gain.connect(this.ctx.destination);
    this.musicGain = gain;

    // C major-ish cozy: C3 E3 G3 A3 C4 — very soft sines
    const notes = [130.81, 164.81, 196.0, 220.0, 261.63];
    for (const [i, freq] of notes.entries()) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.value = 0.09 - i * 0.012;
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.05 + i * 0.01;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.012;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      osc.connect(g);
      g.connect(gain);
      osc.start();
      lfo.start();
      this.musicOsc.push(osc, lfo);
    }
  }

  private startBirdAmbience(lite: boolean) {
    void lite;
    this.scheduleBird();
  }

  private scheduleBird() {
    if (!this.musicOn) return;
    const wait = 1800 + Math.random() * 4200;
    this.birdTimer = window.setTimeout(() => {
      this.birdTimer = null;
      if (this.musicOn) {
        this.playBirdChirp();
        this.scheduleBird();
      }
    }, wait);
  }

  /** Tiny synthesized chirp — high sine hop. */
  private playBirdChirp() {
    if (!this.ctx || !this.musicOn) return;
    const now = this.ctx.currentTime;
    const hops = 2 + Math.floor(Math.random() * 3);
    const base = 1800 + Math.random() * 900;
    for (let i = 0; i < hops; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = base;
      filter.Q.value = 4;
      osc.type = 'sine';
      const t0 = now + i * 0.09;
      osc.frequency.setValueAtTime(base + i * 120, t0);
      osc.frequency.exponentialRampToValueAtTime(base + 280 + i * 80, t0 + 0.07);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.035, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    }
  }

  async playBellSequence(): Promise<void> {
    await this.ensure();
    for (let i = 0; i < 3; i++) {
      this.playBell(0.7 + i * 0.05);
      await wait(i === 2 ? 900 : 1400);
    }
  }

  playBell(volume = 0.7) {
    if (!this.sfxOn) return;
    void this.ensure().then(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [523.25, 659.25, 784];
      for (const [i, f] of freqs.entries()) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(volume * (0.35 - i * 0.08), now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 2.5);
      }
    });
  }

  playThunder() {
    if (!this.sfxOn) return;
    void this.ensure().then(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(60, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.8);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.25, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }

  playUi() {
    if (!this.sfxOn) return;
    void this.ensure().then(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 740;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.07, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }

  playGather() {
    if (!this.sfxOn) return;
    void this.ensure().then(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.09, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    });
  }

  playFootstep() {
    // Disabled — oscillators every stride hitch Firefox
  }
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
