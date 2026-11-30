class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playStart() {
    this.playTone(523.25, 0.09, 'square', 0.09, 0);
    this.playTone(659.25, 0.09, 'square', 0.09, 0.07);
    this.playTone(783.99, 0.16, 'triangle', 0.13, 0.14);
  }

  public playCorrect(combo: number) {
    const boost = Math.min(1.35, 1 + combo * 0.025);
    this.playTone(587.33 * boost, 0.08, 'triangle', 0.13, 0);
    this.playTone(880 * boost, 0.13, 'triangle', 0.13, 0.055);
  }

  public playCorrectMine() {
    this.playTone(660, 0.06, 'square', 0.08, 0);
    this.playTone(990, 0.08, 'square', 0.08, 0.055);
    this.playTone(1320, 0.12, 'triangle', 0.12, 0.11);
  }

  public playCorrectGem() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.12, 'triangle', 0.12, i * 0.045);
    });
  }

  public playGold() {
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'square', 0.09, i * 0.05);
      this.playTone(n * 0.5, 0.16, 'triangle', 0.1, i * 0.05);
    });
  }

  public playCatLike() {
    // Cute synthesized "nya~" pitch contour
    this.playTone(740, 0.09, 'sine', 0.14, 0, 1060);
    this.playTone(1060, 0.15, 'triangle', 0.12, 0.08, 820);
  }

  public playMiss() {
    this.playTone(230, 0.16, 'sawtooth', 0.11, 0, 150);
    this.playTone(165, 0.24, 'sawtooth', 0.11, 0.12, 105);
  }

  public playCatMiss() {
    // Angry screech + buzzer
    this.playTone(920, 0.12, 'sawtooth', 0.11, 0, 420);
    this.playTone(170, 0.28, 'sawtooth', 0.13, 0.09, 95);
  }

  public playFever() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    chord.forEach((f, i) => {
      this.playTone(f, 0.22, 'triangle', 0.11, i * 0.04);
    });
  }

  public playTick() {
    this.playTone(880, 0.04, 'sine', 0.07, 0);
  }

  public playGameOver() {
    this.playTone(523.25, 0.12, 'triangle', 0.12, 0);
    this.playTone(493.88, 0.12, 'triangle', 0.12, 0.12);
    this.playTone(440, 0.14, 'triangle', 0.12, 0.24);
    this.playTone(392, 0.34, 'triangle', 0.14, 0.38);
  }
}

export const sound = new SoundEngine();
