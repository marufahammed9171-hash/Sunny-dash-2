const MUTE_STORAGE_KEY = 'sunny_dash_muted_v1';
const MUSIC_STORAGE_KEY = 'sunny_dash_music_v1';

// Original 64-step (8-bar, eighth-note) upbeat meadow melody in C Major
// 0 = rest, numbers = MIDI note numbers
const MELODY_STEPS: number[] = [
  // Bar 1 (C)
  72, 0, 76, 79, 84, 0, 79, 76,
  // Bar 2 (G)
  74, 0, 79, 74, 71, 0, 74, 0,
  // Bar 3 (Am)
  72, 0, 76, 81, 79, 0, 76, 72,
  // Bar 4 (F -> G)
  69, 0, 72, 77, 76, 74, 72, 74,
  // Bar 5 (C)
  76, 0, 79, 84, 83, 0, 79, 76,
  // Bar 6 (F)
  77, 0, 81, 84, 81, 0, 77, 72,
  // Bar 7 (Dm -> G)
  74, 76, 77, 79, 81, 0, 79, 74,
  // Bar 8 (C turnaround)
  76, 74, 72, 0, 79, 0, 72, 0,
];

// Warm bassline per bar (eighth-note groove, 0 = rest)
const BASS_STEPS: number[] = [
  // C
  48, 0, 55, 0, 48, 0, 55, 0,
  // G
  43, 0, 50, 0, 43, 0, 50, 0,
  // Am
  45, 0, 52, 0, 45, 0, 52, 0,
  // F / G
  41, 0, 48, 0, 43, 0, 50, 0,
  // C
  48, 0, 55, 0, 48, 0, 55, 0,
  // F
  41, 0, 48, 0, 41, 0, 48, 0,
  // Dm / G
  50, 0, 57, 0, 43, 0, 50, 0,
  // C / G
  48, 0, 55, 0, 43, 0, 48, 0,
];

// Gentle chord sparkle arpeggio
const ARP_STEPS: number[] = [
  60, 64, 67, 64, 60, 64, 67, 64,
  59, 62, 67, 62, 59, 62, 67, 62,
  60, 64, 69, 64, 60, 64, 69, 64,
  57, 60, 65, 60, 59, 62, 67, 62,
  60, 64, 67, 64, 60, 64, 67, 64,
  57, 60, 65, 60, 57, 60, 65, 60,
  57, 62, 65, 62, 59, 62, 67, 62,
  60, 64, 67, 64, 60, 64, 67, 64,
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicEnabled: boolean = true;
  private hasInteracted: boolean = false;

  private musicMasterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private schedulerTimer: number | null = null;
  private nextStepTime: number = 0;
  private currentStep: number = 0;
  private musicDucked: boolean = false;
  private musicPaused: boolean = false;

  private readonly stepDuration = 60 / 132 / 2; // 132 BPM eighth notes (~0.227s)

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
      const storedMusic = localStorage.getItem(MUSIC_STORAGE_KEY);
      this.musicEnabled = storedMusic === null ? true : storedMusic === 'true';
    } catch {
      this.muted = false;
      this.musicEnabled = true;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.hasInteracted = true;
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this.playTick();
    }
    return this.muted;
  }

  public toggleMusic(): boolean {
    this.hasInteracted = true;
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem(MUSIC_STORAGE_KEY, String(this.musicEnabled));
    } catch {
      // Ignore storage errors
    }

    if (this.musicEnabled) {
      this.unlock();
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
    return this.musicEnabled;
  }

  public setMusicState(options: { paused?: boolean; ducked?: boolean }): void {
    if (options.paused !== undefined) {
      this.musicPaused = options.paused;
    }
    if (options.ducked !== undefined) {
      this.musicDucked = options.ducked;
    }

    if (this.musicPaused) {
      this.stopMusicLoop();
    } else if (this.hasInteracted && this.musicEnabled) {
      this.startMusicLoop();
    }
    this.updateMusicGain();
  }

  public unlock(): void {
    this.hasInteracted = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.musicEnabled && !this.musicPaused) {
            this.startMusicLoop();
          }
        })
        .catch(() => {});
    } else if (this.musicEnabled && !this.musicPaused) {
      this.startMusicLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' && this.hasInteracted) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureMusicMasterGain(): GainNode | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (!this.musicMasterGain) {
      this.musicMasterGain = ctx.createGain();
      this.musicMasterGain.gain.setValueAtTime(this.targetMusicGain(), ctx.currentTime);
      this.musicMasterGain.connect(ctx.destination);
    }
    return this.musicMasterGain;
  }

  private targetMusicGain(): number {
    if (!this.musicEnabled || this.musicPaused) return 0;
    return this.musicDucked ? 0.36 : 0.85;
  }

  private updateMusicGain(): void {
    if (!this.ctx || !this.musicMasterGain) return;
    const now = this.ctx.currentTime;
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setTargetAtTime(this.targetMusicGain(), now, 0.08);
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.05);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public startMusicLoop(): void {
    if (!this.hasInteracted || !this.musicEnabled || this.musicPaused) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.ensureMusicMasterGain();
    this.updateMusicGain();

    if (this.schedulerTimer !== null) return;

    this.nextStepTime = Math.max(ctx.currentTime + 0.04, this.nextStepTime);
    if (this.nextStepTime > ctx.currentTime + 0.5) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }

    this.schedulerTimer = window.setInterval(() => {
      this.scheduleMusicAhead();
    }, 60);
  }

  public stopMusicLoop(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.updateMusicGain();
  }

  private scheduleMusicAhead(): void {
    if (!this.ctx || !this.musicMasterGain || !this.musicEnabled || this.musicPaused) return;
    if (this.ctx.state !== 'running') return;

    const lookahead = 0.22;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this.scheduleMusicStep(this.currentStep, this.nextStepTime);
      this.nextStepTime += this.stepDuration;
      this.currentStep = (this.currentStep + 1) % MELODY_STEPS.length;
    }
  }

  private scheduleMusicStep(step: number, time: number): void {
    if (!this.ctx || !this.musicMasterGain) return;

    const melodyNote = MELODY_STEPS[step];
    const bassNote = BASS_STEPS[step];
    const arpNote = ARP_STEPS[step];

    // 1. Lead melody (warm filtered triangle)
    if (melodyNote > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(melodyNote), time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.085, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, time + this.stepDuration * 1.45);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicMasterGain);

      osc.start(time);
      osc.stop(time + this.stepDuration * 1.5);
    }

    // 2. Warm bouncy bassline
    if (bassNote > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(bassNote), time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.11, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, time + this.stepDuration * 1.6);

      osc.connect(gain);
      gain.connect(this.musicMasterGain);

      osc.start(time);
      osc.stop(time + this.stepDuration * 1.65);
    }

    // 3. Soft chord shimmer arpeggio
    if (arpNote > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(arpNote), time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.026, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0005, time + this.stepDuration * 0.88);

      osc.connect(gain);
      gain.connect(this.musicMasterGain);

      osc.start(time);
      osc.stop(time + this.stepDuration * 0.92);
    }

    // 4. Subtle brush hi-hat on offbeats
    if (step % 2 === 1) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.ensureNoiseBuffer(this.ctx);

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6500, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.014, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0004, time + 0.04);

      noise.connect(hp);
      hp.connect(gain);
      gain.connect(this.musicMasterGain);

      noise.start(time);
      noise.stop(time + 0.045);
    }
  }

  public dispose(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  public playJump(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.13);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playDoubleJump(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [480, 720, 960];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.032;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, start + 0.09);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  public playLand(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.07);

    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playCoin(comboCount: number): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const semitoneBoost = Math.min(comboCount, 8) * 0.5;
    const pitchMult = Math.pow(2, semitoneBoost / 12);
    const baseFreq = 880 * pitchMult;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);
    osc1.frequency.setValueAtTime(baseFreq * 1.334, now + 0.055);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 2, now);
    osc2.frequency.setValueAtTime(baseFreq * 2.668, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.23);
    osc2.stop(now + 0.23);
  }

  public playMilestone(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.055;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playStart(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.05;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playGameOver(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [330, 277.18, 220];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.09;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, t + 0.14);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playTick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playPowerUp(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.042;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playShieldBreak(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [880, 660, 520];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.04;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.1);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  }

  public playPurchase(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.055;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playAchievement(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.07;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}
