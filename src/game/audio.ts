import { BiomeId, GameSettings } from './types';

class StrongholdAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientNoise: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private settings: GameSettings = {
    fov: 72,
    renderDistance: 3,
    masterVolume: 75,
    musicVolume: 50,
    sfxVolume: 80,
  };
  private currentBiome: BiomeId = 'PLAINS';
  private initialized = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      this.startAmbientWind();
      this.startMusicLoop();
      this.initialized = true;
    } catch {
      // Web Audio blocked or unavailable
    }
  }

  public updateSettings(s: GameSettings): void {
    this.settings = { ...s };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.masterVolume / 100, now, 0.05);
    this.musicGain.gain.setTargetAtTime((this.settings.musicVolume / 100) * 0.24, now, 0.08);
    this.sfxGain.gain.setTargetAtTime((this.settings.sfxVolume / 100) * 0.5, now, 0.05);
  }

  public setBiome(biome: BiomeId): void {
    this.currentBiome = biome;
    if (!this.ctx || !this.ambientFilter) return;
    const targetFreq =
      biome === 'SNOWY_MOUNTAINS' || biome === 'HIGHLAND_PEAKS' || biome === 'TAIGA'
        ? 620
        : biome === 'DARK_FOREST' || biome === 'SWAMP'
          ? 240
          : biome === 'DESERT' || biome === 'SAVANNA'
            ? 460
            : 340;
    this.ambientFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.8);
  }

  private startAmbientWind(): void {
    if (!this.ctx || !this.musicGain) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 1.4;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.28;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start();
    this.ambientNoise = src;
    this.ambientFilter = filter;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    // Nordic Dorian atmospheric notes
    const scale = [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 392.0, 440.0];
    const pattern = [0, 2, 4, 2, 3, 5, 4, 1, 0, 4, 6, 4, 2, 3, 1, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const darkShift = this.currentBiome === 'DARK_FOREST' || this.currentBiome === 'SWAMP' ? 0.89 : 1;
      const freq = scale[pattern[this.musicStep % pattern.length]] * darkShift;
      this.musicStep++;

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.5);
    }, 2400);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol = 0.25, slideTo?: number): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    const pitchVar = 0.92 + Math.random() * 0.16;
    osc.frequency.setValueAtTime(freq * pitchVar, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo * pitchVar), now + dur);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noiseBurst(dur: number, filterFreq: number, vol = 0.22): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const len = Math.max(128, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq * (0.9 + Math.random() * 0.2);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  public playClick(): void {
    this.unlock();
    this.tone(520, 0.05, 'triangle', 0.14, 340);
  }

  public playFootstep(isSnowOrSand = false): void {
    this.noiseBurst(0.065, isSnowOrSand ? 1200 : 380, 0.09);
  }

  public playChopWood(): void {
    this.tone(170, 0.09, 'square', 0.18, 72);
    this.noiseBurst(0.09, 550, 0.2);
  }

  public playMineStone(): void {
    this.tone(720, 0.07, 'triangle', 0.16, 260);
    this.noiseBurst(0.08, 1900, 0.22);
  }

  public playSwing(): void {
    this.noiseBurst(0.12, 820, 0.14);
    this.tone(240, 0.09, 'sine', 0.08, 90);
  }

  public playHitEnemy(): void {
    this.tone(150, 0.12, 'sawtooth', 0.26, 48);
    this.noiseBurst(0.1, 900, 0.2);
  }

  public playPlayerHurt(heavy = false): void {
    this.tone(heavy ? 110 : 165, heavy ? 0.28 : 0.18, 'sawtooth', heavy ? 0.36 : 0.24, 42);
    this.noiseBurst(0.16, 380, 0.24);
  }

  public playCraft(): void {
    this.tone(440, 0.11, 'triangle', 0.18, 554);
    setTimeout(() => this.tone(659, 0.18, 'triangle', 0.18), 75);
  }

  public playBuildPlace(): void {
    this.tone(190, 0.09, 'square', 0.2, 110);
    this.noiseBurst(0.08, 420, 0.18);
  }

  public playDoor(): void {
    this.tone(135, 0.18, 'sawtooth', 0.1, 180);
  }

  public playHeal(): void {
    this.tone(380, 0.18, 'sine', 0.15, 620);
  }

  public playCreatureRoar(): void {
    this.tone(125, 0.32, 'sawtooth', 0.15, 65);
  }

  public playDiscovery(): void {
    this.tone(293.66, 0.22, 'triangle', 0.2);
    setTimeout(() => this.tone(440, 0.28, 'triangle', 0.2), 140);
    setTimeout(() => this.tone(587.33, 0.42, 'triangle', 0.22), 290);
  }

  public playSplash(): void {
    this.noiseBurst(0.24, 980, 0.2);
    this.tone(320, 0.14, 'sine', 0.12, 110);
  }

  public playCatchSuccess(): void {
    this.tone(523.25, 0.12, 'triangle', 0.18);
    setTimeout(() => this.tone(659.25, 0.14, 'triangle', 0.18), 80);
    setTimeout(() => this.tone(783.99, 0.28, 'triangle', 0.22), 160);
  }

  public playThunder(): void {
    this.noiseBurst(1.1, 140, 0.34);
    this.tone(68, 0.65, 'sawtooth', 0.14, 34);
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      this.ambientNoise?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.initialized = false;
  }
}

export const audio = new StrongholdAudio();
