type BrowserAudioContext = typeof AudioContext;

function getAudioContextConstructor(): BrowserAudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & { webkitAudioContext?: BrowserAudioContext };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export class BondAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicEl: HTMLAudioElement | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean;
  private volume: number;
  private audioSrc: string | null;
  private disposed = false;

  constructor(enabled: boolean, volume = 0.72, audioSrc: string | null = null) {
    this.muted = !enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.audioSrc = audioSrc;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isRunning(): boolean {
    return (
      this.ctx?.state === 'running' &&
      (this.musicEl === null || !this.musicEl.paused)
    );
  }

  public getMusicTimeSec(): number | null {
    if (
      this.disposed ||
      this.muted ||
      !this.musicEl ||
      this.musicEl.paused ||
      !Number.isFinite(this.musicEl.currentTime)
    ) {
      return null;
    }
    return this.musicEl.currentTime;
  }

  /** Total duration of the intro track in seconds, or null until metadata is loaded. */
  public getMusicDurationSec(): number | null {
    if (this.disposed || !this.musicEl) return null;
    const duration = this.musicEl.duration;
    return Number.isFinite(duration) && duration > 0 ? duration : null;
  }

  /** Must be called on mount and optionally inside pointer/key handlers to unlock autoplay. */
  public async initAndUnlock(timelineTimeSec = 0): Promise<boolean> {
    if (this.disposed) return false;
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.audioSrc ? 0.28 : 1.0;
      this.sfxGain.connect(this.masterGain);

      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.5);

      if (this.audioSrc && typeof Audio !== 'undefined') {
        try {
          const el = new Audio(this.audioSrc);
          el.preload = 'auto';
          el.crossOrigin = 'anonymous';
          const source = this.ctx.createMediaElementSource(el);
          this.musicGain = this.ctx.createGain();
          this.musicGain.gain.value = 0.92;
          source.connect(this.musicGain);
          this.musicGain.connect(this.masterGain);
          this.musicEl = el;
        } catch {
          this.musicEl = null;
        }
      }
    }

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }

    // The engine may have been disposed while awaiting the resume above.
    if (this.disposed || !this.ctx) return false;

    if (!this.muted && this.musicEl && this.musicEl.paused) {
      this.syncMusicToTime(timelineTimeSec);
      try {
        await this.musicEl.play();
      } catch {
        // Autoplay blocked until next user gesture; unlockOnGesture will retry
      }
    }

    return this.ctx?.state === 'running';
  }

  public syncMusicToTime(timelineTimeSec: number): void {
    if (!this.musicEl) return;
    const target = Math.max(0, timelineTimeSec);
    if (Math.abs(this.musicEl.currentTime - target) > 0.12) {
      try {
        this.musicEl.currentTime = target;
      } catch {
        // Ignore seek errors before metadata is loaded
      }
    }
  }

  public pauseMusic(): void {
    if (this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
    }
  }

  public resumeMusic(timelineTimeSec: number): void {
    if (this.disposed || this.muted || !this.musicEl) return;
    this.syncMusicToTime(timelineTimeSec);
    if (this.musicEl.paused && this.ctx?.state === 'running') {
      void this.musicEl.play().catch(() => {
        // Ignore autoplay block
      });
    }
  }

  public setMusicFade(factor: number): void {
    if (!this.ctx || !this.musicGain) return;
    const clamped = Math.max(0.0001, Math.min(1, factor));
    this.musicGain.gain.setTargetAtTime(0.92 * clamped, this.ctx.currentTime, 0.025);
  }

  public setMuted(muted: boolean, timelineTimeSec = 0): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        now,
        0.025
      );
    }
    if (muted && this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
    } else if (!muted) {
      void this.initAndUnlock(timelineTimeSec);
    }
  }

  /** Act 1: Crisp analog projector/optical pulse for each Binder dot (step 0..4). */
  public playDotPulse(stepIndex: number): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;

    const freqs = [110, 123.47, 130.81, 146.83, 164.81];
    const baseFreq = freqs[Math.min(stepIndex, freqs.length - 1)];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.12, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.08);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800 + stepIndex * 240;
      filter.Q.value = 3.2;

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.0001, now);
      clickGain.gain.linearRampToValueAtTime(0.14, now + 0.003);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

      src.connect(filter);
      filter.connect(clickGain);
      clickGain.connect(out);
      src.start(now, Math.random() * 0.5, 0.04);
    }
  }

  /** Act 2: Metallic barrel expansion + atmospheric minor-major-9th spy tension swell. */
  public playBarrelOpen(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;

    const chordFreqs = [82.41, 123.47, 196.0, 311.13, 369.99];
    const chordBus = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    lp.frequency.exponentialRampToValueAtTime(1650, now + 0.85);
    lp.frequency.exponentialRampToValueAtTime(420, now + 2.0);
    lp.Q.value = 1.4;

    chordBus.gain.setValueAtTime(0.0001, now);
    chordBus.gain.linearRampToValueAtTime(0.16, now + 0.35);
    chordBus.gain.exponentialRampToValueAtTime(0.0001, now + 2.05);

    chordBus.connect(lp);
    lp.connect(out);

    chordFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 2) * 4.5, now);

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx < 2 ? 0.24 : 0.16;
      osc.connect(voiceGain);
      voiceGain.connect(chordBus);
      osc.start(now);
      osc.stop(now + 2.1);
    });

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(320, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.52);
      bp.Q.value = 4.0;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.18, now + 0.14);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(out);
      src.start(now, 0, 0.7);
    }
  }

  /** Act 3 Peak ("Masala" Beat): Two-stage mechanical shutter lock + deep cinema sub-drop. */
  public playTargetLock(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(105, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.58);

    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.55, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.82);

    [0, 0.032].forEach((offset, i) => {
      const t = now + offset;
      const ping = ctx.createOscillator();
      const pGain = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(i === 0 ? 2450 : 3720, t);
      ping.frequency.exponentialRampToValueAtTime(i === 0 ? 1100 : 1900, t + 0.04);

      pGain.gain.setValueAtTime(0.0001, t);
      pGain.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.13, t + 0.002);
      pGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

      ping.connect(pGain);
      pGain.connect(out);
      ping.start(t);
      ping.stop(t + 0.06);
    });
  }

  /** Act 2b: Chromatic spy-guitar ostinato note during the barrel stroll. */
  public playSpyNote(freq: number): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.42);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** Act 3b: Snap-turn brass tension stab right before the draw. */
  public playTurnStab(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;
    const freqs = [164.81, 246.94, 311.13];

    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1850, now + 0.48);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.64);
    });
  }

  /** Act 4: Craig-era gunshot crack with a metallic barrel tail. */
  public playGunshot(): void {
    if (!this.canPlay() || !this.noiseBuffer) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuffer;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(5200, now);
    lowpass.frequency.exponentialRampToValueAtTime(280, now + 0.95);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.88, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    noiseSrc.connect(lowpass);
    lowpass.connect(nGain);
    nGain.connect(out);
    noiseSrc.start(now, 0, 1.4);

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    subGain.gain.setValueAtTime(0.75, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.45);
  }

  /** Act 5: Dark E minor-major 9 chord as the code curtain pours. */
  public playCodeCurtainChord(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;
    const chord = [82.41, 123.47, 196.0, 311.13, 369.99];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.linearRampToValueAtTime(420, now + 4.4);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx < 2 ? 0.11 : 0.065, now + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 5.2);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 5.3);
    });
  }

  /** Act 4: Smooth low-pass air-dolly whoosh synced to the iris zoom-out. */
  public playIrisZoom(durationSec: number): void {
    if (!this.canPlay() || !this.noiseBuffer) return;
    const ctx = this.ctx!;
    const out = this.sfxGain ?? this.masterGain!;
    const now = ctx.currentTime;
    const dur = Math.max(0.5, durationSec);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(980, now + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(190, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now, 0.2, dur + 0.05);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.musicEl) {
      this.musicEl.pause();
      this.musicEl.src = '';
      this.musicEl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.noiseBuffer = null;
    }
  }

  private canPlay(): boolean {
    return (
      !this.disposed &&
      !this.muted &&
      this.ctx !== null &&
      this.masterGain !== null &&
      this.ctx.state === 'running'
    );
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
    }
    return buffer;
  }
}
