import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Music,
  Palette,
  Play,
  Scissors,
  Type,
  Upload
} from 'lucide-react';

const PALETTES = [
  { name: 'Viral Hook Yellow', hex: '#FACC15', note: 'High-CTR Reel captions' },
  { name: 'Clean Subtitle White', hex: '#F8FAFC', note: 'Universal crisp text' },
  { name: 'Cinema Cyan', hex: '#38BDF8', note: 'Tech & SaaS highlights' },
  { name: 'Desi Warm Orange', hex: '#FB923C', note: 'Podcast & comedy accents' },
  { name: 'Alert Red', hex: '#EF4444', note: 'Warnings & punch words' },
  { name: 'Obsidian Shadow', hex: '#0A0B0E', note: 'Clean dark drop-box' }
];

const RATIOS = [
  { label: '9:16 Reels / Shorts', w: 1080, h: 1920, note: 'Keep text inside center 1080×1260' },
  { label: '4:5 Instagram Feed', w: 1080, h: 1350, note: 'Best vertical feed reach' },
  { label: '16:9 YouTube HD', w: 1920, h: 1080, note: 'Standard landscape edit' },
  { label: '16:9 YouTube 4K', w: 3840, h: 2160, note: 'Crisp master export' },
  { label: '1:1 Square Post', w: 1080, h: 1080, note: 'Safe for cross-posting' }
];

function audioBufferToWav(buffer) {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const dataSize = length * numChannels * bytesPerSample;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (o, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const chans = [];
  for (let c = 0; c < numChannels; c++) chans.push(buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, chans[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export default function EditorTools({ initialAudio, onToast }) {
  // 1. Audio Trimmer state
  const [trimTitle, setTrimTitle] = useState('No file loaded');
  const [trimDuration, setTrimDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [trimLoading, setTrimLoading] = useState(false);
  const [trimError, setTrimError] = useState('');
  const audioBufferRef = useRef(null);
  const ctxRef = useRef(null);

  // 2. BPM Cut Calc
  const [bpm, setBpm] = useState(120);
  const [fps, setFps] = useState(30);

  // 3. Script Timer
  const [script, setScript] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  async function decodeFromUrl(url, title) {
    setTrimLoading(true);
    setTrimError('');
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!ctxRef.current) ctxRef.current = new AudioCtx();
      const res = await fetch(url);
      if (!res.ok) throw new Error('Could not load audio for trimming.');
      const buf = await res.arrayBuffer();
      const decoded = await ctxRef.current.decodeAudioData(buf);
      audioBufferRef.current = decoded;
      setTrimTitle(title || 'SoundVault Audio');
      setTrimDuration(decoded.duration);
      setTrimStart(0);
      setTrimEnd(Number(decoded.duration.toFixed(2)));
    } catch (err) {
      setTrimError(err.message || 'Failed to decode audio.');
    } finally {
      setTrimLoading(false);
    }
  }

  useEffect(() => {
    if (initialAudio?.streamUrl) {
      decodeFromUrl(initialAudio.streamUrl, initialAudio.title);
    }
  }, [initialAudio]);

  async function handleLocalFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setTrimLoading(true);
    setTrimError('');
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!ctxRef.current) ctxRef.current = new AudioCtx();
      const buf = await file.arrayBuffer();
      const decoded = await ctxRef.current.decodeAudioData(buf);
      audioBufferRef.current = decoded;
      setTrimTitle(file.name.replace(/\.[^.]+$/, ''));
      setTrimDuration(decoded.duration);
      setTrimStart(0);
      setTrimEnd(Number(decoded.duration.toFixed(2)));
    } catch {
      setTrimError('Could not decode this audio file.');
    } finally {
      setTrimLoading(false);
    }
  }

  function handlePreviewCut() {
    const buf = audioBufferRef.current;
    const ctx = ctxRef.current;
    if (!buf || !ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    const dur = Math.max(0.05, trimEnd - trimStart);
    src.start(0, Math.max(0, trimStart), dur);
  }

  function handleExportTrimmed() {
    const buf = audioBufferRef.current;
    if (!buf) return;
    const safeStart = Math.max(0, Math.min(trimStart, buf.duration - 0.05));
    const safeEnd = Math.max(safeStart + 0.05, Math.min(trimEnd, buf.duration));
    const startSample = Math.floor(safeStart * buf.sampleRate);
    const endSample = Math.floor(safeEnd * buf.sampleRate);
    const frameCount = Math.max(1, endSample - startSample);

    const out = new AudioContext().createBuffer(buf.numberOfChannels, frameCount, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      out.getChannelData(c).set(buf.getChannelData(c).subarray(startSample, endSample));
    }

    const blob = audioBufferToWav(out);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = trimTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'trimmed';
    a.download = `${slug}-cut.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast?.('Trimmed WAV downloaded');
  }

  function copyText(key, value) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    onToast?.(`Copied: ${value}`);
    setTimeout(() => setCopiedKey(''), 1400);
  }

  const beatMetrics = useMemo(() => {
    const safeBpm = Math.max(40, Math.min(260, Number(bpm) || 120));
    const beatMs = 60000 / safeBpm;
    const beatFrames = (beatMs / 1000) * fps;
    return {
      beatMs: Math.round(beatMs),
      halfMs: Math.round(beatMs / 2),
      barMs: Math.round(beatMs * 4),
      beatFrames: beatFrames.toFixed(1),
      halfFrames: (beatFrames / 2).toFixed(1),
      barFrames: (beatFrames * 4).toFixed(1)
    };
  }, [bpm, fps]);

  const scriptStats = useMemo(() => {
    const words = script.trim() ? script.trim().split(/\s+/).length : 0;
    return {
      words,
      slowSec: Math.ceil(words / 2.2),
      normalSec: Math.ceil(words / 2.8),
      fastSec: Math.ceil(words / 3.4)
    };
  }, [script]);

  return (
    <div className="tools-grid">
      {/* 1. In-Browser Audio Trimmer */}
      <section className="tool-card tool-wide">
        <div className="tool-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Scissors size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="tool-title">Quick Audio Cutter (Zero Install)</h2>
          </div>
          <label className="btn" style={{ padding: '0.38rem 0.78rem', fontSize: '0.8rem', cursor: 'pointer' }}>
            <Upload size={13} />
            Load Local File
            <input type="file" accept="audio/*" hidden onChange={handleLocalFile} />
          </label>
        </div>

        <p className="tool-sub">
          Trim silence or cut the punchline out of any SFX/meme right here — exports a clean <code>.WAV</code> instantly.
          Tip: click <strong>Trim</strong> in the bottom audio player to send any sound straight here.
        </p>

        <div className="trim-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '0.92rem' }}>
              {trimLoading ? 'Decoding audio...' : trimTitle}
            </strong>
            {trimDuration > 0 && (
              <span className="meta-count">
                Cut length: {Math.max(0.05, trimEnd - trimStart).toFixed(2)}s / {trimDuration.toFixed(2)}s
              </span>
            )}
          </div>

          {trimError && <p style={{ color: '#fca5a5', fontSize: '0.84rem', margin: '0.4rem 0 0' }}>{trimError}</p>}

          {trimDuration > 0 && (
            <>
              <div className="trim-sliders">
                <label className="field" style={{ margin: 0 }}>
                  <span>Start ({trimStart.toFixed(2)}s)</span>
                  <input
                    type="range"
                    min="0"
                    max={Math.max(0.05, trimDuration - 0.05)}
                    step="0.01"
                    value={trimStart}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTrimStart(Math.min(val, trimEnd - 0.05));
                    }}
                  />
                </label>

                <label className="field" style={{ margin: 0 }}>
                  <span>End ({trimEnd.toFixed(2)}s)</span>
                  <input
                    type="range"
                    min="0.05"
                    max={trimDuration}
                    step="0.01"
                    value={trimEnd}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTrimEnd(Math.max(val, trimStart + 0.05));
                    }}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', marginTop: '0.8rem' }}>
                <button type="button" className="btn" onClick={handlePreviewCut}>
                  <Play size={14} fill="currentColor" />
                  Preview Cut
                </button>
                <button type="button" className="btn btn-accent" onClick={handleExportTrimmed}>
                  <Download size={14} />
                  Download Trimmed .WAV
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 2. BPM Beat-Cut Calculator */}
      <section className="tool-card">
        <div className="tool-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Music size={18} style={{ color: '#818cf8' }} />
            <h2 className="tool-title">BPM → Beat Cut Calc</h2>
          </div>
        </div>
        <p className="tool-sub">Exact ms &amp; frames per beat for syncing cuts on your timeline.</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginBottom: '0.9rem' }}>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="bpm-in">Song BPM</label>
            <input
              id="bpm-in"
              className="input"
              type="number"
              min="40"
              max="260"
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
            />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor="fps-in">Timeline FPS</label>
            <select id="fps-in" className="select" value={fps} onChange={(e) => setFps(Number(e.target.value))}>
              <option value={24}>24 fps</option>
              <option value={25}>25 fps</option>
              <option value={30}>30 fps</option>
              <option value={60}>60 fps</option>
            </select>
          </div>
        </div>

        <div className="metric-rows">
          <div className="metric-row">
            <span>½ Beat (Fast Cut)</span>
            <strong>{beatMetrics.halfMs} ms • {beatMetrics.halfFrames} fr</strong>
          </div>
          <div className="metric-row">
            <span>1 Beat</span>
            <strong>{beatMetrics.beatMs} ms • {beatMetrics.beatFrames} fr</strong>
          </div>
          <div className="metric-row">
            <span>1 Bar (4 Beats)</span>
            <strong>{beatMetrics.barMs} ms • {beatMetrics.barFrames} fr</strong>
          </div>
        </div>
      </section>

      {/* 3. Voiceover Script Timer */}
      <section className="tool-card">
        <div className="tool-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Type size={18} style={{ color: '#fb923c' }} />
            <h2 className="tool-title">Hook / Voiceover Timer</h2>
          </div>
          <span className="meta-count">{scriptStats.words} words</span>
        </div>
        <textarea
          className="input"
          style={{ minHeight: 88, resize: 'vertical', marginBottom: '0.8rem' }}
          placeholder="Paste your Hindi or English Reel script to check spoken duration..."
          value={script}
          onChange={(e) => setScript(e.target.value)}
        />
        <div className="metric-rows">
          <div className="metric-row">
            <span>Slow / Storytelling</span>
            <strong>~{scriptStats.slowSec}s</strong>
          </div>
          <div className="metric-row">
            <span>Normal YouTube Pace</span>
            <strong>~{scriptStats.normalSec}s</strong>
          </div>
          <div className="metric-row">
            <span>Fast Reel Hook Pace</span>
            <strong>~{scriptStats.fastSec}s</strong>
          </div>
        </div>
      </section>

      {/* 4. Resolution & Safe-Zone Guide */}
      <section className="tool-card">
        <div className="tool-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Film size={18} style={{ color: '#34d399' }} />
            <h2 className="tool-title">Export Resolutions</h2>
          </div>
        </div>
        <div className="metric-rows">
          {RATIOS.map((r) => {
            const val = `${r.w}x${r.h}`;
            return (
              <div key={r.label} className="metric-row">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{r.label}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--ink-dim)' }}>{r.note}</div>
                </div>
                <button
                  type="button"
                  className="speed-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => copyText(r.label, val)}
                >
                  {copiedKey === r.label ? <Check size={12} /> : <Copy size={12} />}
                  {val}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Caption & Title Color Swatches */}
      <section className="tool-card">
        <div className="tool-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={18} style={{ color: '#facc15' }} />
            <h2 className="tool-title">Caption Color Swatches</h2>
          </div>
        </div>
        <div className="metric-rows">
          {PALETTES.map((p) => (
            <div key={p.hex} className="metric-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    background: p.hex,
                    border: '1px solid rgba(255,255,255,0.2)',
                    flexShrink: 0
                  }}
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.name}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--ink-dim)' }}>{p.note}</div>
                </div>
              </div>
              <button
                type="button"
                className="speed-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => copyText(p.hex, p.hex)}
              >
                {copiedKey === p.hex ? <Check size={12} /> : <Copy size={12} />}
                {p.hex}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
