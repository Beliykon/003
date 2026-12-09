import type { EnvironmentMood } from '../data/shelterData';

export type SnapMaterialCategory = 'stone' | 'wood' | 'glass' | 'metal';

/**
 * Zero-dependency Web Audio API procedural soundscape & assembly foley engine.
 * Synthesizes era-appropriate ambient wind/hearth/orbital harmonics and material-specific snap thuds.
 */
export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;

  private enabled = false;
  private currentMood: EnvironmentMood = 'tundra';
  private lastSnapTime = 0;
  private crackleTimer = 0;

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return true;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Create 3-second pink-ish noise buffer for wind/rain/hearth texture
    const length = ctx.sampleRate * 3;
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
      data[i] = (b0 + b1 + b2 + white * 0.08) * 0.45;
    }
    this.noiseBuffer = buffer;

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.9;

    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.18;

    noiseSrc.connect(filter);
    filter.connect(ambGain);
    ambGain.connect(master);
    noiseSrc.start();

    this.noiseSource = noiseSrc;
    this.ambientFilter = filter;
    this.ambientGain = ambGain;

    // Warm harmonic drone oscillators for documentary space/cathedral resonance
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 65.4; // C2

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 98.0; // G2

    const dFilter = ctx.createBiquadFilter();
    dFilter.type = 'lowpass';
    dFilter.frequency.value = 240;

    const dGain = ctx.createGain();
    dGain.gain.value = 0.04;

    osc1.connect(dFilter);
    osc2.connect(dFilter);
    dFilter.connect(dGain);
    dGain.connect(master);
    osc1.start();
    osc2.start();

    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
    this.droneGain = dGain;

    return true;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.45, now, 0.18);
      this.applyMoodParams(this.currentMood);
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.12);
    }
  }

  public setMood(mood: EnvironmentMood, elapsed: number): void {
    if (mood !== this.currentMood) {
      this.currentMood = mood;
      this.applyMoodParams(mood);
    }

    // Subtle procedural fire crackle in hearth/forest eras when audio is active
    if (
      this.enabled &&
      this.ctx &&
      this.masterGain &&
      (mood === 'tundra' || mood === 'forest') &&
      elapsed - this.crackleTimer > 0.45 + Math.random() * 0.9
    ) {
      this.crackleTimer = elapsed;
      this.triggerHearthCrackle();
    }
  }

  private applyMoodParams(mood: EnvironmentMood): void {
    if (!this.ctx || !this.ambientFilter || !this.ambientGain || !this.droneGain || !this.droneOsc1 || !this.droneOsc2) {
      return;
    }
    const now = this.ctx.currentTime;
    let filterFreq = 320;
    let ambLevel = 0.16;
    let droneFreq1 = 65.4;
    let droneFreq2 = 98.0;
    let droneLevel = 0.04;

    switch (mood) {
      case 'tundra':
        filterFreq = 260;
        ambLevel = 0.22;
        droneFreq1 = 55.0;
        droneFreq2 = 82.4;
        droneLevel = 0.035;
        break;
      case 'valley':
      case 'mediterranean':
        filterFreq = 580;
        ambLevel = 0.14;
        droneFreq1 = 73.4;
        droneFreq2 = 110.0;
        droneLevel = 0.045;
        break;
      case 'forest':
        filterFreq = 420;
        ambLevel = 0.18;
        droneFreq1 = 65.4;
        droneFreq2 = 98.0;
        droneLevel = 0.055;
        break;
      case 'city':
        filterFreq = 190;
        ambLevel = 0.13;
        droneFreq1 = 58.2;
        droneFreq2 = 87.3;
        droneLevel = 0.05;
        break;
      case 'mars':
        filterFreq = 390;
        ambLevel = 0.2;
        droneFreq1 = 49.0;
        droneFreq2 = 73.4;
        droneLevel = 0.065;
        break;
      case 'orbit':
        filterFreq = 150;
        ambLevel = 0.05;
        droneFreq1 = 65.4;
        droneFreq2 = 130.8;
        droneLevel = 0.095;
        break;
    }

    this.ambientFilter.frequency.setTargetAtTime(filterFreq, now, 0.45);
    this.ambientGain.gain.setTargetAtTime(ambLevel, now, 0.45);
    this.droneOsc1.frequency.setTargetAtTime(droneFreq1, now, 0.5);
    this.droneOsc2.frequency.setTargetAtTime(droneFreq2, now, 0.5);
    this.droneGain.gain.setTargetAtTime(droneLevel, now, 0.45);
  }

  private triggerHearthCrackle(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600 + Math.random() * 1800;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.06, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 2, 0.06);
  }

  public playPartSnap(category: SnapMaterialCategory): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Prevent audio muddiness when many parts settle simultaneously
    if (now - this.lastSnapTime < 0.065) return;
    this.lastSnapTime = now;

    if (category === 'glass') {
      // Crisp crystalline harmonic chime
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180 + Math.random() * 220, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.16);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);
      return;
    }

    if (category === 'metal') {
      // Precision metallic lock click + ring
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + Math.random() * 120, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    // Stone or Wood heavy physical placement thud
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const startFreq = category === 'stone' ? 128 : 185;
    const endFreq = category === 'stone' ? 44 : 72;
    osc.frequency.setValueAtTime(startFreq + Math.random() * 18, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.11);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(category === 'stone' ? 0.22 : 0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public dispose(): void {
    try {
      this.noiseSource?.stop();
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors on already-closed AudioContext
    }
    this.ctx = null;
  }
}
