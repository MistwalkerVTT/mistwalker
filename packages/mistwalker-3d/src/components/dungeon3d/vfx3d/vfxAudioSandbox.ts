import type { VfxSoundCue } from './vfxTypes';

/**
 * Layered, zero-asset WebAudio procedural SFX synthesizer for standalone
 * 3D Sandbox testing. Disabled by default in Dungeon3DViewport so MistWalker 3.0's
 * ElevenLabs SFX engine remains the single audio authority when mounted.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playNoiseBurst(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number,
  q: number,
  gainPeak: number
) {
  const bufferSize = Math.max(64, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const t0 = ctx.currentTime + startOffset;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(30, freqStart), t0);
  if (freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + duration);
  }
  filter.Q.setValueAtTime(q, t0);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + duration + 0.02);
}

function playTone(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  freqStart: number,
  freqEnd: number,
  gainPeak: number
) {
  const t0 = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), t0);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
  }
  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.012, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playSandboxVfxSound(cue?: VfxSoundCue) {
  if (!cue) return;
  const ctx = getCtx();
  if (!ctx) return;

  switch (cue) {
    case 'fire_explosion':
    case 'thunder_boom': {
      // Sub-bass punch + resonant roar sweep + ember crackle
      playTone(ctx, 0, 0.58, 'sine', cue === 'thunder_boom' ? 125 : 95, 24, 0.28);
      playTone(ctx, 0, 0.42, 'sawtooth', 145, 32, 0.14);
      playNoiseBurst(ctx, 0, 0.65, 'lowpass', 950, 120, 0.8, 0.26);
      playNoiseBurst(ctx, 0.08, 0.35, 'bandpass', 1800, 700, 1.4, 0.09);
      break;
    }
    case 'lightning_crack': {
      // High-voltage snap + dual-band crackle + rolling thunder sub
      playNoiseBurst(ctx, 0, 0.09, 'highpass', 3200, 1400, 0.9, 0.24);
      playNoiseBurst(ctx, 0.04, 0.34, 'bandpass', 2200, 520, 1.8, 0.18);
      playTone(ctx, 0, 0.18, 'square', 1120, 110, 0.11);
      playTone(ctx, 0.05, 0.45, 'sine', 95, 28, 0.18);
      break;
    }
    case 'slash_steel': {
      // Sharp air whoosh + metallic harmonic ring
      playNoiseBurst(ctx, 0, 0.14, 'bandpass', 2800, 900, 1.8, 0.15);
      playTone(ctx, 0.02, 0.16, 'triangle', 740, 220, 0.11);
      playTone(ctx, 0.02, 0.22, 'sine', 1980, 1420, 0.06);
      break;
    }
    case 'arrow_whoosh': {
      // Bowstring twang + crisp air whistle
      playTone(ctx, 0, 0.12, 'triangle', 340, 140, 0.09);
      playNoiseBurst(ctx, 0.01, 0.16, 'bandpass', 3400, 1400, 2.5, 0.13);
      break;
    }
    case 'heavy_impact': {
      // Deep kinetic thud + stone crunch
      playTone(ctx, 0, 0.34, 'sine', 150, 30, 0.28);
      playNoiseBurst(ctx, 0, 0.22, 'lowpass', 620, 140, 1.0, 0.18);
      break;
    }
    case 'holy_chime':
    case 'heal_shimmer':
    case 'arcane_shield': {
      // Shimmering harmonic triad chord
      const base = cue === 'holy_chime' ? 587.33 : cue === 'heal_shimmer' ? 523.25 : 440;
      playTone(ctx, 0, 0.55, 'sine', base, base * 1.01, 0.1);
      playTone(ctx, 0.04, 0.52, 'sine', base * 1.25, base * 1.26, 0.08);
      playTone(ctx, 0.08, 0.58, 'triangle', base * 1.5, base * 2.0, 0.07);
      break;
    }
    case 'teleport_blink': {
      // Phase-out sweep + arrival shimmer
      playTone(ctx, 0, 0.2, 'sine', 260, 980, 0.12);
      playNoiseBurst(ctx, 0.02, 0.18, 'bandpass', 1200, 3200, 2.2, 0.09);
      playTone(ctx, 0.22, 0.24, 'sine', 760, 280, 0.11);
      break;
    }
    case 'ice_shatter': {
      // Crystalline chime cascade + crisp frost crunch
      playTone(ctx, 0, 0.22, 'sine', 2100, 1280, 0.08);
      playTone(ctx, 0.03, 0.24, 'triangle', 1640, 880, 0.09);
      playTone(ctx, 0.07, 0.26, 'sine', 2680, 1720, 0.06);
      playNoiseBurst(ctx, 0.01, 0.28, 'highpass', 3600, 1800, 2.2, 0.15);
      break;
    }
    case 'necrotic_pulse':
    case 'psychic_wave':
    case 'energy_beam':
    default: {
      // Detuned dual-oscillator arcane/void resonance
      const startF = cue === 'energy_beam' ? 320 : cue === 'psychic_wave' ? 420 : 175;
      const endF = cue === 'energy_beam' ? 680 : cue === 'psychic_wave' ? 160 : 62;
      playTone(ctx, 0, 0.42, 'sawtooth', startF, endF, 0.1);
      playTone(ctx, 0, 0.44, 'sine', startF * 1.02, endF * 0.98, 0.11);
      playNoiseBurst(ctx, 0, 0.32, 'bandpass', 1100, 380, 1.5, 0.08);
      break;
    }
  }
}
