// Real-time Web Audio SFX Synthesizer + Offline WAV Exporter
// Zero external dependencies, zero dead links, instant playback.

let sharedCtx = null;
function getCtx() {
  if (!sharedCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function makeNoiseBuffer(ctx, durationSec) {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function buildRecipe(ctx, dest, recipe, pitch = 1) {
  const now = ctx.currentTime;
  const p = Math.max(0.5, Math.min(2, pitch));

  const tone = (type, f0, f1, dur, gainPeak = 0.35, offset = 0) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0 * p, now + offset);
    if (f1 !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * p), now + offset + dur);
    }
    g.gain.setValueAtTime(0.0001, now + offset);
    g.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
    osc.connect(g).connect(dest);
    osc.start(now + offset);
    osc.stop(now + offset + dur + 0.02);
  };

  const noise = (dur, filterType, f0, f1, gainPeak = 0.35, offset = 0, q = 1) => {
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, dur);
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f0 * p, now + offset);
    if (f1 !== null) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * p), now + offset + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now + offset);
    g.gain.linearRampToValueAtTime(gainPeak, now + offset + Math.min(0.04, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
    src.connect(flt).connect(g).connect(dest);
    src.start(now + offset);
    src.stop(now + offset + dur + 0.02);
  };

  switch (recipe) {
    case 'boom':
      tone('sine', 130, 32, 0.95, 0.75);
      tone('triangle', 90, 28, 0.75, 0.4);
      noise(0.35, 'lowpass', 420, 60, 0.25);
      return 1.05;

    case 'whoosh':
      noise(0.55, 'bandpass', 220, 2800, 0.5, 0, 1.4);
      noise(0.45, 'highpass', 800, 200, 0.2, 0.1, 0.8);
      return 0.65;

    case 'whip':
      noise(0.22, 'bandpass', 3200, 420, 0.6, 0, 2.2);
      tone('sawtooth', 900, 180, 0.12, 0.16);
      return 0.28;

    case 'airhorn':
      [349, 440, 523, 698].forEach((f) => {
        tone('sawtooth', f, f * 0.985, 0.72, 0.14);
      });
      noise(0.72, 'bandpass', 1800, 1200, 0.08, 0, 3);
      return 0.8;

    case 'trombone':
      tone('sawtooth', 293, 277, 0.34, 0.2, 0);
      tone('sawtooth', 277, 261, 0.34, 0.2, 0.36);
      tone('sawtooth', 261, 246, 0.34, 0.2, 0.72);
      tone('sawtooth', 246, 175, 0.95, 0.22, 1.08);
      return 2.1;

    case 'scratch':
      tone('sawtooth', 620, 140, 0.16, 0.26, 0);
      tone('sawtooth', 160, 920, 0.14, 0.24, 0.15);
      noise(0.28, 'bandpass', 2400, 600, 0.22, 0, 4);
      return 0.38;

    case 'cash':
      tone('sine', 1200, 1200, 0.16, 0.26, 0);
      tone('sine', 1600, 1600, 0.28, 0.28, 0.09);
      tone('sine', 2400, 2400, 0.45, 0.22, 0.16);
      return 0.65;

    case 'error':
      tone('square', 220, 185, 0.16, 0.22, 0);
      tone('square', 175, 130, 0.28, 0.24, 0.18);
      return 0.5;

    case 'pop':
      tone('sine', 520, 1180, 0.09, 0.45, 0);
      return 0.14;

    case 'ding':
      tone('sine', 1046, 1046, 0.55, 0.34, 0);
      tone('sine', 2093, 2093, 0.35, 0.14, 0);
      return 0.6;

    case 'glitch':
      for (let i = 0; i < 6; i++) {
        tone('square', 180 + (i % 3) * 420, 90 + i * 260, 0.045, 0.16, i * 0.045);
      }
      noise(0.28, 'highpass', 3000, 900, 0.22, 0, 1.5);
      return 0.34;

    case 'laser':
      tone('sawtooth', 1480, 110, 0.28, 0.28, 0);
      tone('sine', 960, 160, 0.24, 0.18, 0);
      return 0.34;

    case 'heartbeat':
      tone('sine', 78, 38, 0.18, 0.65, 0);
      tone('sine', 68, 34, 0.22, 0.48, 0.22);
      return 0.52;

    case 'riser':
      tone('sawtooth', 90, 960, 1.25, 0.18, 0);
      noise(1.25, 'bandpass', 180, 4200, 0.3, 0, 2.5);
      return 1.32;

    case 'applause':
      for (let i = 0; i < 14; i++) {
        noise(0.08, 'bandpass', 1400 + (i % 4) * 350, 900, 0.18, i * 0.065, 1.8);
      }
      return 1.1;

    case 'shutter':
      noise(0.04, 'highpass', 2200, 1200, 0.48, 0, 1);
      noise(0.05, 'bandpass', 1800, 600, 0.36, 0.06, 1.4);
      return 0.16;

    case 'click':
      tone('triangle', 1400, 420, 0.035, 0.38, 0);
      return 0.08;

    case 'dramatic':
      [110, 130.8, 164.8, 220].forEach((f) => tone('sawtooth', f, f * 0.99, 1.35, 0.11, 0));
      tone('sine', 55, 42, 1.35, 0.48, 0);
      return 1.42;

    case 'levelup':
      [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.18, 0.28, i * 0.08));
      return 0.55;

    case 'boing':
      tone('sine', 180, 560, 0.14, 0.38, 0);
      tone('sine', 560, 220, 0.18, 0.32, 0.13);
      tone('sine', 220, 440, 0.18, 0.26, 0.29);
      return 0.52;

    case 'tabla':
      tone('sine', 165, 78, 0.28, 0.55, 0);
      tone('triangle', 320, 240, 0.14, 0.3, 0.16);
      tone('sine', 190, 92, 0.26, 0.5, 0.28);
      return 0.6;

    case 'whistle':
      tone('sine', 640, 1680, 0.28, 0.28, 0);
      tone('sine', 1680, 520, 0.32, 0.24, 0.28);
      return 0.66;

    case 'cricket':
      for (let i = 0; i < 6; i++) {
        tone('sine', 4100, 3900, 0.03, 0.14, i * 0.09);
      }
      return 0.62;

    default:
      tone('sine', 440, 880, 0.2, 0.3, 0);
      return 0.25;
  }
}

export function playSfx(recipe, { volume = 0.85, pitch = 1 } = {}) {
  const ctx = getCtx();
  const master = ctx.createGain();
  master.gain.value = Math.max(0, Math.min(1.5, volume));
  master.connect(ctx.destination);
  return buildRecipe(ctx, master, recipe, pitch);
}

function audioBufferToWav(buffer) {
  const numChannels = 1;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.getChannelData(0);
  const byteLength = samples.length * 2;
  const arrayBuffer = new ArrayBuffer(44 + byteLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + byteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, byteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function downloadSfxWav(recipe, filename, pitch = 1) {
  const duration = 2.2;
  const sampleRate = 44100;
  const offline = new OfflineAudioContext(1, Math.floor(sampleRate * duration), sampleRate);
  const master = offline.createGain();
  master.gain.value = 0.9;
  master.connect(offline.destination);
  const actualDur = buildRecipe(offline, master, recipe, pitch);
  const rendered = await offline.startRendering();
  const trimLen = Math.min(rendered.length, Math.max(1, Math.floor(sampleRate * (actualDur + 0.08))));
  const trimmed = offline.createBuffer(1, trimLen, sampleRate);
  trimmed.getChannelData(0).set(rendered.getChannelData(0).subarray(0, trimLen));
  const blob = audioBufferToWav(trimmed);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.wav`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
