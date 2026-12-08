export type AmbientTrackId = 'traffic' | 'rain' | 'station' | 'hospital';

export interface AmbientTrackMeta {
  id: AmbientTrackId;
  title: string;
  subtitle: string;
  hint: string;
}

export const AMBIENT_TRACKS: AmbientTrackMeta[] = [
  {
    id: 'traffic',
    title: 'Heavy Traffic & Horns',
    subtitle: 'Road rumble with distant vehicle horns',
    hint: 'Ideal when claiming you are stuck on the road',
  },
  {
    id: 'rain',
    title: 'Rainy Street',
    subtitle: 'Steady downpour with gutter splash',
    hint: 'Ideal for weather-delay or commute excuses',
  },
  {
    id: 'station',
    title: 'Busy Station',
    subtitle: 'Concourse murmur and platform chimes',
    hint: 'Ideal for transit or pickup explanations',
  },
  {
    id: 'hospital',
    title: 'Hospital Ambience',
    subtitle: 'Quiet hallway hum and soft monitor beep',
    hint: 'Ideal for clinic, pharmacy, or medical check-ins',
  },
];

interface ActiveAmbientNode {
  stop: () => void;
  gainNode: GainNode;
}

class OfflineAudioEngine {
  private ctx: AudioContext | null = null;
  private ringtoneTimer: number | null = null;
  private activeTracks = new Map<AmbientTrackId, ActiveAmbientNode>();
  private masterVolume = 0.55;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink/brownish noise curve for natural ambient acoustics
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.5;
    }
    return buffer;
  }

  playWhatsAppChime(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.25);
    });
  }

  startRingtone(): void {
    this.stopRingtone();
    const playBurst = () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const pattern = [
        { time: 0, freq: 523.25, dur: 0.16 },
        { time: 0.18, freq: 659.25, dur: 0.16 },
        { time: 0.36, freq: 783.99, dur: 0.24 },
        { time: 0.72, freq: 659.25, dur: 0.16 },
        { time: 0.9, freq: 783.99, dur: 0.28 },
      ];
      for (const note of pattern) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.freq, now + note.time);
        gain.gain.setValueAtTime(0.001, now + note.time);
        gain.gain.exponentialRampToValueAtTime(0.18, now + note.time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + note.time + note.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + note.time);
        osc.stop(now + note.time + note.dur + 0.02);
      }
    };

    playBurst();
    if (typeof window !== 'undefined') {
      this.ringtoneTimer = window.setInterval(playBurst, 2200);
    }
  }

  stopRingtone(): void {
    if (this.ringtoneTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.ringtoneTimer);
      this.ringtoneTimer = null;
    }
  }

  playSimulatedVoiceCall(callerName: string, message: string): void {
    if (typeof window === 'undefined') return;
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(
          `Hey, it's ${callerName}. ${message}`
        );
        utterance.rate = 1.02;
        utterance.pitch = 1.0;
        utterance.volume = 0.85;
        window.speechSynthesis.speak(utterance);
        return;
      } catch {
        // Fallback below
      }
    }
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.25);
  }

  stopSimulatedVoiceCall(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    const ctx = this.ctx;
    if (!ctx) return;
    for (const node of this.activeTracks.values()) {
      node.gainNode.gain.setTargetAtTime(this.masterVolume, ctx.currentTime, 0.05);
    }
  }

  isTrackPlaying(id: AmbientTrackId): boolean {
    return this.activeTracks.has(id);
  }

  toggleAmbientTrack(id: AmbientTrackId): boolean {
    if (this.activeTracks.has(id)) {
      this.stopAmbientTrack(id);
      return false;
    }
    this.startAmbientTrack(id);
    return true;
  }

  startAmbientTrack(id: AmbientTrackId): void {
    if (this.activeTracks.has(id)) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.masterVolume, ctx.currentTime);
    masterGain.connect(ctx.destination);

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.createNoiseBuffer(ctx, 4);
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    const intervals: number[] = [];

    if (id === 'traffic') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(360, ctx.currentTime);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.55, ctx.currentTime);
      noiseSrc.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(masterGain);

      const triggerHorn = () => {
        const now = ctx.currentTime;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const hornGain = ctx.createGain();
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        const baseFreq = Math.random() > 0.5 ? 310 : 395;
        osc1.frequency.setValueAtTime(baseFreq, now);
        osc2.frequency.setValueAtTime(baseFreq * 1.24, now);
        const hornFilter = ctx.createBiquadFilter();
        hornFilter.type = 'bandpass';
        hornFilter.frequency.setValueAtTime(900, now);

        hornGain.gain.setValueAtTime(0.001, now);
        hornGain.gain.exponentialRampToValueAtTime(0.07, now + 0.04);
        hornGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

        osc1.connect(hornFilter);
        osc2.connect(hornFilter);
        hornFilter.connect(hornGain);
        hornGain.connect(masterGain);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.45);
        osc2.stop(now + 0.45);
      };
      if (typeof window !== 'undefined') {
        intervals.push(window.setInterval(triggerHorn, 3400));
      }
    } else if (id === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      filter.Q.setValueAtTime(0.4, ctx.currentTime);
      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.5, ctx.currentTime);
      noiseSrc.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(masterGain);
    } else if (id === 'station') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, ctx.currentTime);
      filter.Q.setValueAtTime(0.7, ctx.currentTime);
      const crowdGain = ctx.createGain();
      crowdGain.gain.setValueAtTime(0.45, ctx.currentTime);
      noiseSrc.connect(filter);
      filter.connect(crowdGain);
      crowdGain.connect(masterGain);

      const triggerChime = () => {
        const now = ctx.currentTime;
        const chimeNotes = [587.33, 739.99, 880];
        chimeNotes.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now + idx * 0.16);
          g.gain.setValueAtTime(0.001, now + idx * 0.16);
          g.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.16 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.35);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now + idx * 0.16);
          osc.stop(now + idx * 0.16 + 0.38);
        });
      };
      if (typeof window !== 'undefined') {
        intervals.push(window.setInterval(triggerChime, 5200));
      }
    } else {
      // hospital
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, ctx.currentTime);
      const humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0.28, ctx.currentTime);
      noiseSrc.connect(filter);
      filter.connect(humGain);
      humGain.connect(masterGain);

      const triggerMonitor = () => {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.5, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.13);
      };
      if (typeof window !== 'undefined') {
        intervals.push(window.setInterval(triggerMonitor, 1650));
      }
    }

    noiseSrc.start();

    this.activeTracks.set(id, {
      gainNode: masterGain,
      stop: () => {
        for (const iv of intervals) {
          if (typeof window !== 'undefined') window.clearInterval(iv);
        }
        try {
          noiseSrc.stop();
          noiseSrc.disconnect();
        } catch {
          // Ignore already stopped
        }
        masterGain.disconnect();
      },
    });
  }

  stopAmbientTrack(id: AmbientTrackId): void {
    const node = this.activeTracks.get(id);
    if (!node) return;
    node.stop();
    this.activeTracks.delete(id);
  }

  stopAllAmbient(): void {
    for (const id of Array.from(this.activeTracks.keys())) {
      this.stopAmbientTrack(id);
    }
  }
}

export const audioEngine = new OfflineAudioEngine();
