import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Film,
  FolderHeart,
  Heart,
  Loader2,
  Pause,
  Play,
  Repeat,
  Scissors,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  Wrench,
  X
} from 'lucide-react';
import Aurora from './components/react-bits/Aurora.jsx';
import GradientText from './components/react-bits/GradientText.jsx';
import SpotlightCard from './components/react-bits/SpotlightCard.jsx';
import EditorTools from './components/EditorTools.jsx';

const FAV_KEY = 'cutcrate_favs_v1';
const RECENT_KEY = 'cutcrate_recent_v1';
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const QUICK_TAGS = [
  { label: 'Hindi Trending', mode: 'trending', region: 'in', query: '' },
  { label: 'English Trending', mode: 'trending', region: 'us', query: '' },
  { label: 'Hera Pheri', mode: 'search', query: 'hera pheri' },
  { label: 'CID / ACP', mode: 'search', query: 'cid' },
  { label: 'Mirzapur', mode: 'search', query: 'mirzapur' },
  { label: 'Vine Boom', mode: 'search', query: 'vine boom' },
  { label: 'Bruh / Funny', mode: 'search', query: 'bruh' },
  { label: 'Whoosh SFX', mode: 'search', query: 'whoosh' },
  { label: 'Explosion / Boom', mode: 'search', query: 'explosion' },
  { label: 'Sad / Moye Moye', mode: 'search', query: 'moye moye' },
  { label: 'Anime', mode: 'search', query: 'anime' },
  { label: 'Horror', mode: 'search', query: 'horror' },
  { label: 'Gaming', mode: 'search', query: 'gaming' },
  { label: 'Transitions', mode: 'search', query: 'transition' }
];

const VIDEO_TAGS = [
  'Hindi Meme',
  'Hera Pheri',
  'Rajpal Yadav',
  'Akshay Kumar',
  'Pankaj Tripathi',
  'Mirzapur',
  'CID Meme',
  'Jethalal',
  'Salman Khan',
  'English Meme',
  'Reaction',
  'Shocked',
  'Laughing',
  'Crying',
  'Cat Meme',
  'Anime Meme'
];

const VOICE_VIDEO_TAGS = [
  'funny',
  'reaction',
  'bruh',
  'laughing',
  'shocked',
  'crying',
  'fail',
  'hindi',
  'indian',
  'anime',
  'cat',
  'wait'
];

const YT_SAMPLE_TAGS = [
  'hindi meme template',
  'hera pheri meme template',
  'cid meme template',
  'mirzapur meme template',
  'rajpal yadav meme template',
  'jethalal meme template',
  'akshay kumar meme template',
  'indian meme sound'
];

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  const [tab, setTab] = useState('browse'); // browse | videos | saved | uploads
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [region, setRegion] = useState('in');
  const [activeTag, setActiveTag] = useState('Hindi Trending');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Dedicated Meme Videos state (loops = No WM, voice = With Voice + WM, yt = YouTube Embed Sample, vault = Local No WM + Voice)
  const [videoMode, setVideoMode] = useState('loops'); // loops | voice | yt | vault
  const [ytItems, setYtItems] = useState([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState('');
  const [ytPreview, setYtPreview] = useState(null);
  const [videoTag, setVideoTag] = useState('Hindi Meme');
  const [videoItems, setVideoItems] = useState([]);
  const [customVideos, setCustomVideos] = useState([]);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [previewVideo, setPreviewVideo] = useState(null);
  const [videoMeta, setVideoMeta] = useState({ sizeLabel: '', width: 0, height: 0, duration: 0 });
  const [uploadKind, setUploadKind] = useState('audio'); // audio | video

  const [favs, setFavs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [recent, setRecent] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);
  const searchInputRef = useRef(null);

  const [uploads, setUploads] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadLang, setUploadLang] = useState('Hindi');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadBusy, setUploadBusy] = useState(false);

  // Real Audio Player & Quality Inspector
  const audioRef = useRef(null);
  const [current, setCurrent] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [speed, setSpeed] = useState(1);
  const [loopOn, setLoopOn] = useState(false);
  const [qualityInfo, setQualityInfo] = useState(null); // { sizeLabel, bytes, format }
  const [trimTarget, setTrimTarget] = useState(null);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(''), 2000);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {
      // ignore
    }
  }, [recent]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.loop = loopOn;
  }, [loopOn]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favs));
    } catch {
      // ignore
    }
  }, [favs]);

  const fetchUploads = useCallback(() => {
    fetch('/api/custom-sfx')
      .then((r) => r.json())
      .then((d) => setUploads(d.items || []))
      .catch(() => {});
    fetch('/api/custom-videos')
      .then((r) => r.json())
      .then((d) => setCustomVideos(d.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchUploads();
  }, [fetchUploads]);

  const loadFeed = useCallback(async ({ q, reg, pg, append = false }) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError('');
    try {
      const url = q
        ? `/api/sounds?q=${encodeURIComponent(q)}&page=${pg}`
        : `/api/trending?region=${encodeURIComponent(reg)}&page=${pg}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch sounds');
      const nextItems = data.items || [];
      setItems((prev) => {
        if (!append) return nextItems;
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...nextItems.filter((x) => !seen.has(x.id))];
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    loadFeed({ q: '', reg: 'in', pg: 1, append: false });
  }, [loadFeed]);

  const loadYtSamples = useCallback(async (q) => {
    setYtLoading(true);
    setYtError('');
    try {
      const res = await fetch(`/api/yt-memes?q=${encodeURIComponent(q || 'hindi meme template')}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load YouTube samples');
      setYtItems(data.items || []);
    } catch (err) {
      setYtError(err.message);
    } finally {
      setYtLoading(false);
    }
  }, []);

  const loadVideos = useCallback(async (q, mode = 'loops') => {
    if (mode === 'vault' || mode === 'yt') return;
    setVideoLoading(true);
    setVideoError('');
    try {
      const defaultQ = mode === 'voice' ? 'funny' : 'hindi meme';
      const res = await fetch(
        `/api/meme-videos?mode=${encodeURIComponent(mode)}&q=${encodeURIComponent(q || defaultQ)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load meme videos');
      setVideoItems(data.items || []);
    } catch (err) {
      setVideoError(err.message);
    } finally {
      setVideoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'videos' && videoMode === 'yt' && ytItems.length === 0 && !ytLoading) {
      loadYtSamples(videoTag);
    } else if (tab === 'videos' && videoMode !== 'vault' && videoMode !== 'yt' && videoItems.length === 0 && !videoLoading) {
      loadVideos(videoTag, videoMode);
    }
  }, [tab, videoMode, ytItems.length, ytLoading, videoItems.length, videoLoading, videoTag, loadYtSamples, loadVideos]);

  function openVideoPreview(v) {
    setPreviewVideo(v);
    setVideoMeta({
      sizeLabel: v.sizeBytes
        ? v.sizeBytes > 1024 * 1024
          ? `${(v.sizeBytes / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(v.sizeBytes / 1024))} KB`
        : '',
      width: 0,
      height: 0,
      duration: 0
    });
    if (v.videoUrl) {
      fetch(`/api/video-info?url=${encodeURIComponent(v.videoUrl)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setVideoMeta((prev) => ({ ...prev, sizeLabel: d.sizeLabel }));
        })
        .catch(() => {});
    }
  }

  // Attach volume to HTML5 audio element
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const favIds = useMemo(() => new Set(favs.map((f) => f.id)), [favs]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchInput.trim();
    if (tab === 'videos') {
      if (videoMode === 'yt') {
        const yq = q || 'hindi meme template';
        setVideoTag(yq);
        loadYtSamples(yq);
        return;
      }
      const nextMode = videoMode === 'vault' ? 'loops' : videoMode;
      const vq = q || (nextMode === 'voice' ? 'funny' : 'hindi meme');
      setVideoMode(nextMode);
      setVideoTag(vq);
      loadVideos(vq, nextMode);
      return;
    }
    setTab('browse');
    setActiveQuery(q);
    setActiveTag(q ? '' : region === 'in' ? 'Hindi Trending' : 'English Trending');
    setPage(1);
    loadFeed({ q, reg: region, pg: 1, append: false });
  }

  function handleTagClick(tag) {
    setTab('browse');
    setActiveTag(tag.label);
    setPage(1);
    if (tag.mode === 'trending') {
      setSearchInput('');
      setActiveQuery('');
      setRegion(tag.region);
      loadFeed({ q: '', reg: tag.region, pg: 1, append: false });
    } else {
      setSearchInput(tag.query);
      setActiveQuery(tag.query);
      loadFeed({ q: tag.query, reg: region, pg: 1, append: false });
    }
  }

  function handleLoadMore() {
    const nextPg = page + 1;
    setPage(nextPg);
    loadFeed({ q: activeQuery, reg: region, pg: nextPg, append: true });
  }

  function handlePlay(item) {
    const audio = audioRef.current;
    if (!audio) return;

    if (current?.id === item.id) {
      if (isPlaying) {
        audio.pause();
      } else {
        audio.play().catch(() => {});
      }
      return;
    }

    setCurrent(item);
    setCurrentTime(0);
    setDuration(0);
    setAudioLoading(true);
    setQualityInfo(
      item.sizeBytes
        ? {
            bytes: item.sizeBytes,
            sizeLabel:
              item.sizeBytes > 1024 * 1024
                ? `${(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB`
                : `${Math.max(1, Math.round(item.sizeBytes / 1024))} KB`,
            format: item.format || 'MP3'
          }
        : null
    );

    audio.src = item.streamUrl;
    audio.volume = volume;
    audio.playbackRate = speed;
    audio.loop = loopOn;
    audio.load();
    audio.play().catch(() => {
      setIsPlaying(false);
      setAudioLoading(false);
    });

    setRecent((prev) => [item, ...prev.filter((r) => r.id !== item.id)].slice(0, 6));

    // Fetch real file size metadata for quality inspection before download
    if (item.path) {
      fetch(`/api/audio-info?path=${encodeURIComponent(item.path)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setQualityInfo(d);
        })
        .catch(() => {});
    }
  }

  function toggleFav(item) {
    setFavs((prev) => {
      const exists = prev.some((f) => f.id === item.id);
      showToast(exists ? 'Removed from Saved' : 'Saved to Favorites');
      if (exists) return prev.filter((f) => f.id !== item.id);
      return [item, ...prev];
    });
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    setUploadError('');
    if (!uploadFile) {
      setUploadError(
        uploadKind === 'video'
          ? 'Select an .mp4, .webm, or .mov file.'
          : 'Select an .mp3, .wav, .ogg, or .m4a file.'
      );
      return;
    }
    setUploadBusy(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(uploadFile);
      });
      const endpoint = uploadKind === 'video' ? '/api/custom-videos' : '/api/custom-sfx';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadTitle.trim(),
          lang: uploadLang,
          filename: uploadFile.name,
          dataUrl
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      if (uploadKind === 'video') {
        setCustomVideos((prev) => [data.item, ...prev]);
        setTab('videos');
        setVideoMode('vault');
      } else {
        setUploads((prev) => [data.item, ...prev]);
        setTab('uploads');
      }
      setUploadTitle('');
      setUploadFile(null);
      setShowUpload(false);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploadBusy(false);
    }
  }

  async function handleDeleteCustomVideo(file) {
    await fetch(`/api/custom-videos/${encodeURIComponent(file)}`, { method: 'DELETE' }).catch(() => {});
    setCustomVideos((prev) => prev.filter((v) => v.file !== file));
  }

  async function handleDeleteUpload(file) {
    await fetch(`/api/custom-sfx/${encodeURIComponent(file)}`, { method: 'DELETE' }).catch(() => {});
    setUploads((prev) => prev.filter((u) => u.file !== file));
  }

  const displayedList =
    tab === 'saved' ? favs : tab === 'uploads' ? uploads : items;

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (e.key === 'Escape') {
        setPreviewVideo(null);
        setYtPreview(null);
        setShowUpload(false);
        return;
      }

      if (typing) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (e.code === 'Space' && current && audioRef.current) {
        e.preventDefault();
        if (audioRef.current.paused) audioRef.current.play().catch(() => {});
        else audioRef.current.pause();
        return;
      }

      if (tab !== 'videos' && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const target = displayedList[idx];
        if (target) {
          e.preventDefault();
          handlePlay(target);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const estBitrate =
    qualityInfo?.bytes && duration > 0.2
      ? `${Math.round((qualityInfo.bytes * 8) / duration / 1000)} kbps`
      : null;

  return (
    <div className="app">
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setAudioLoading(false);
        }}
        onCanPlay={() => setAudioLoading(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => {
          setAudioLoading(false);
          setIsPlaying(false);
        }}
      />

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <svg width="28" height="28" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <rect width="64" height="64" rx="16" fill="#0F131A" />
              <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke="#263042" strokeWidth="3" />
              <path d="M18 22C18 19.7909 19.7909 18 22 18H34" stroke="#F4F6FA" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M18 22V42C18 44.2091 19.7909 46 22 46H42C44.2091 46 46 44.2091 46 42V32" stroke="#F4F6FA" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M29 29V39L39 34L29 29Z" fill="#38BDF8" />
              <line x1="40" y1="15" x2="48" y2="23" stroke="#FB923C" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <span>CutCrate</span>
          </div>

          <nav className="nav-tabs" aria-label="Views">
            <button
              type="button"
              className={`nav-tab ${tab === 'browse' ? 'active' : ''}`}
              onClick={() => setTab('browse')}
            >
              <Sparkles size={14} />
              Sounds
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'videos' ? 'active' : ''}`}
              onClick={() => setTab('videos')}
            >
              <Film size={14} />
              Meme Videos
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'saved' ? 'active' : ''}`}
              onClick={() => setTab('saved')}
            >
              <Heart size={14} />
              Saved ({favs.length})
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'uploads' ? 'active' : ''}`}
              onClick={() => setTab('uploads')}
            >
              <FolderHeart size={14} />
              Vault ({uploads.length + customVideos.length})
            </button>
            <button
              type="button"
              className={`nav-tab ${tab === 'tools' ? 'active' : ''}`}
              onClick={() => setTab('tools')}
            >
              <Wrench size={14} />
              Tools
            </button>
          </nav>

          <button type="button" className="btn" onClick={() => setShowUpload(true)}>
            <Upload size={14} />
            Upload
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <Aurora
            colorStops={['#38bdf8', '#6366f1', '#fb923c']}
            blend={0.48}
            amplitude={0.75}
            speed={0.35}
          />
        </div>
        <div className="hero-fade" aria-hidden="true" />

        <div className="hero-inner">
          <h1 className="hero-title">
            Every sound, meme &amp; cut tool{' '}
            <GradientText colors={['#f4f6fa', '#93c5fd', '#fdba74', '#f4f6fa']} animationSpeed={10}>
              in one crate.
            </GradientText>
          </h1>
          <p className="hero-sub">
            Hindi &amp; English meme audio, SFX downloads, reaction video loops, and quick timeline utilities built for editors.
          </p>

          <form className="search-form" onSubmit={handleSearchSubmit}>
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                ref={searchInputRef}
                className="search-input"
                style={{ paddingRight: '2.5rem' }}
                placeholder={
                  tab === 'videos'
                    ? 'Search meme videos — Hera Pheri, Rajpal Yadav, Reaction, Cat...'
                    : 'Search SFX or meme audio — Hera Pheri, Vine Boom, CID, Whoosh...'
                }
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput ? (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearchInput('')}
                >
                  <X size={13} />
                </button>
              ) : (
                <span className="kbd-hint" aria-hidden="true">/</span>
              )}
            </div>
            <button type="submit" className="btn btn-primary">
              Search
            </button>
          </form>
        </div>
      </section>

      <main className="main">
        {tab === 'tools' ? (
          <EditorTools initialAudio={trimTarget} onToast={showToast} />
        ) : tab === 'videos' ? (
          <>
            <div className="chips-row">
              <div className="chips">
                <button
                  type="button"
                  className={`chip ${videoMode === 'loops' ? 'active' : ''}`}
                  onClick={() => {
                    setVideoMode('loops');
                    setVideoTag('Hindi Meme');
                    setSearchInput('Hindi Meme');
                    loadVideos('Hindi Meme', 'loops');
                  }}
                >
                  No Watermark • Loops
                </button>
                <button
                  type="button"
                  className={`chip ${videoMode === 'voice' ? 'active' : ''}`}
                  onClick={() => {
                    setVideoMode('voice');
                    setVideoTag('funny');
                    setSearchInput('funny');
                    loadVideos('funny', 'voice');
                  }}
                >
                  With Voice • Watermark
                </button>
                <button
                  type="button"
                  className={`chip ${videoMode === 'yt' ? 'active' : ''}`}
                  onClick={() => {
                    setVideoMode('yt');
                    setVideoTag('hindi meme template');
                    setSearchInput('hindi meme template');
                    loadYtSamples('hindi meme template');
                  }}
                >
                  Hindi Voice • YT Sample
                </button>
                <button
                  type="button"
                  className={`chip ${videoMode === 'vault' ? 'active' : ''}`}
                  onClick={() => setVideoMode('vault')}
                >
                  My MP4 Vault • No WM + Voice ({customVideos.length})
                </button>
              </div>
              <button
                type="button"
                className="btn"
                style={{ padding: '0.38rem 0.78rem', fontSize: '0.8rem' }}
                onClick={() => {
                  setUploadKind('video');
                  setUploadError('');
                  setShowUpload(true);
                }}
              >
                <Upload size={13} />
                Add MP4 Video
              </button>
            </div>

            {videoMode === 'yt' ? (
              <>
                <div className="chips-row">
                  <div className="chips">
                    {YT_SAMPLE_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className={`chip ${videoTag.toLowerCase() === tag.toLowerCase() ? 'active' : ''}`}
                        onClick={() => {
                          setVideoTag(tag);
                          setSearchInput(tag);
                          loadYtSamples(tag);
                        }}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <span className="meta-count">{ytItems.length} YT embed samples (playback only)</span>
                </div>

                {ytError && (
                  <div className="state-box" style={{ marginBottom: '1rem' }}>
                    <p>{ytError}</p>
                    <button type="button" className="btn" onClick={() => loadYtSamples(videoTag)}>
                      Retry
                    </button>
                  </div>
                )}

                {ytLoading ? (
                  <div className="state-box">
                    <Loader2 size={22} />
                    <p>Loading YouTube Hindi meme embed samples...</p>
                  </div>
                ) : (
                  <div className="video-grid">
                    {ytItems.map((item) => (
                      <article key={item.id} className="video-card">
                        <div
                          className="video-thumb-wrap"
                          onClick={() => setYtPreview(item)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') setYtPreview(item);
                          }}
                        >
                          <img src={item.thumbUrl} alt={item.title} className="video-thumb" loading="lazy" />
                          <div className="video-overlay">
                            <span className="video-play-pill">
                              <Play size={11} fill="currentColor" />
                              Play w/ Hindi Voice
                            </span>
                            <span className="badge badge-ok">YT EMBED</span>
                          </div>
                        </div>
                        <div className="video-body">
                          <h3 className="sound-title" title={item.title}>
                            {item.title}
                          </h3>
                          <div className="sound-actions" style={{ paddingTop: '0.45rem' }}>
                            <span className="badge badge-hi">Hindi Voice</span>
                            <button
                              type="button"
                              className="btn"
                              style={{ padding: '0.34rem 0.7rem', fontSize: '0.78rem' }}
                              onClick={() => setYtPreview(item)}
                            >
                              <Play size={12} fill="currentColor" />
                              Watch Here
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
            {videoMode !== 'vault' && (
              <div className="chips-row">
                <div className="chips">
                  {(videoMode === 'voice' ? VOICE_VIDEO_TAGS : VIDEO_TAGS).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`chip ${videoTag.toLowerCase() === tag.toLowerCase() ? 'active' : ''}`}
                      onClick={() => {
                        setVideoTag(tag);
                        setSearchInput(tag);
                        loadVideos(tag, videoMode);
                      }}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <span className="meta-count">
                  {videoItems.length} {videoMode === 'voice' ? 'WM voice clips' : 'clean MP4 clips'}
                </span>
              </div>
            )}

            {videoMode !== 'vault' && videoError && (
              <div className="state-box" style={{ marginBottom: '1rem' }}>
                <p>{videoError}</p>
                <button type="button" className="btn" onClick={() => loadVideos(videoTag, videoMode)}>
                  Retry
                </button>
              </div>
            )}

            {videoMode !== 'vault' && videoLoading ? (
              <div className="state-box">
                <Loader2 size={22} />
                <p>
                  Loading {videoMode === 'voice' ? 'voice meme videos (WM preview)' : 'no-watermark MP4 loops'} for &ldquo;{videoTag}&rdquo;...
                </p>
              </div>
            ) : (videoMode === 'vault' ? customVideos : videoItems).length === 0 ? (
              <div className="state-box">
                <p>
                  {videoMode === 'vault'
                    ? 'Your private zero-watermark MP4 vault is empty. Upload any clean Hindi/English meme video (.mp4 with full audio) to play, search & download it anytime.'
                    : `No MP4 meme videos found for "${videoTag}". Try another keyword.`}
                </p>
                {videoMode === 'vault' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setUploadKind('video');
                      setShowUpload(true);
                    }}
                  >
                    <Upload size={14} />
                    Upload MP4 with Audio
                  </button>
                )}
              </div>
            ) : (
              <div className="video-grid">
                {(videoMode === 'vault' ? customVideos : videoItems).map((v) => {
                  const isHindi = /hindi/i.test(v.lang || '');
                  const badgeText =
                    v.hasAudio && v.hasWatermark
                      ? 'WM • VOICE'
                      : v.hasAudio
                        ? 'NO WM • VOICE'
                        : 'NO WM • LOOP';
                  return (
                    <article key={v.id} className="video-card">
                      <div
                        className="video-thumb-wrap"
                        onClick={() => openVideoPreview(v)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') openVideoPreview(v);
                        }}
                      >
                        <video
                          src={v.streamUrl}
                          className="video-thumb"
                          muted
                          loop
                          autoPlay
                          playsInline
                          preload="metadata"
                        />
                        <div className="video-overlay">
                          <span className="video-play-pill">
                            <Play size={11} fill="currentColor" />
                            {v.hasAudio ? 'Play w/ Voice' : 'Preview Loop'}
                          </span>
                          <span className={`badge ${v.hasAudio && !v.hasWatermark ? 'badge-ok' : v.hasWatermark ? 'badge-hi' : ''}`}>
                            {badgeText}
                          </span>
                        </div>
                      </div>

                      <div className="video-body">
                        <h3 className="sound-title" title={v.title}>
                          {v.title}
                        </h3>
                        <div className="sound-actions" style={{ paddingTop: '0.45rem' }}>
                          <span className={`badge ${isHindi ? 'badge-hi' : ''}`}>
                            {v.lang}
                          </span>
                          <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                            {videoMode === 'vault' && v.file && (
                              <button
                                type="button"
                                className="icon-btn"
                                title="Delete video"
                                aria-label={`Delete ${v.title}`}
                                onClick={() => handleDeleteCustomVideo(v.file)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                            <a
                              href={v.downloadUrl}
                              download
                              className="btn btn-accent"
                              style={{ padding: '0.36rem 0.72rem', fontSize: '0.78rem' }}
                            >
                              <Download size={13} />
                              Download
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
              </>
            )}
          </>
        ) : (
          <>
            {tab === 'browse' && (
          <div className="chips-row">
            <div className="chips">
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag.label}
                  type="button"
                  className={`chip ${activeTag === tag.label ? 'active' : ''}`}
                  onClick={() => handleTagClick(tag)}
                >
                  {tag.label}
                </button>
              ))}
            </div>
            <span className="meta-count">
              {activeQuery
                ? `Results for "${activeQuery}" (${displayedList.length})`
                : `${region === 'in' ? 'India Trending' : 'Global Trending'} (${displayedList.length})`}
            </span>
          </div>
        )}

        {tab === 'browse' && recent.length > 0 && (
          <div className="recent-strip" aria-label="Recently played">
            <span className="recent-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={12} /> Recent
            </span>
            {recent.map((r) => (
              <button
                key={r.id}
                type="button"
                className="recent-chip"
                onClick={() => handlePlay(r)}
                title={`Play ${r.title}`}
              >
                <Play size={10} fill="currentColor" />
                {r.title}
              </button>
            ))}
          </div>
        )}

        {tab === 'browse' && error && (
          <div className="state-box" style={{ marginBottom: '1rem' }}>
            <p>{error}</p>
            <button
              type="button"
              className="btn"
              onClick={() => loadFeed({ q: activeQuery, reg: region, pg: 1, append: false })}
            >
              Retry
            </button>
          </div>
        )}

        {tab === 'browse' && loading ? (
          <div className="state-box">
            <Loader2 size={22} style={{ animation: 'spin 1s linear infinite' }} />
            <p>Loading real MP3 sounds...</p>
          </div>
        ) : displayedList.length === 0 ? (
          <div className="state-box">
            <p>
              {tab === 'saved'
                ? 'No saved sounds yet. Click the heart icon on any sound to keep it here.'
                : tab === 'uploads'
                  ? 'No custom uploads yet. Click Upload Audio above to add your own MP3/WAV files.'
                  : `No sounds found for "${activeQuery}". Try a simpler keyword like "hindi", "meme", or "whoosh".`}
            </p>
          </div>
        ) : (
          <>
            <div className="sound-grid">
              {displayedList.map((item, idx) => {
                const isThis = current?.id === item.id;
                const isFav = favIds.has(item.id);
                const isHindi = /hindi|in/i.test(item.lang || '');

                return (
                  <SpotlightCard
                    key={item.id}
                    className={`sound-card ${isThis ? 'active' : ''}`}
                    spotlightColor={isHindi ? 'rgba(251, 146, 60, 0.18)' : 'rgba(56, 189, 248, 0.18)'}
                  >
                    <div className="sound-head">
                      <div style={{ minWidth: 0 }}>
                        <h3 className="sound-title" title={item.title}>
                          {item.title}
                        </h3>
                        <div className="sound-badges">
                          <span className={`badge ${isHindi ? 'badge-hi' : ''}`}>
                            {item.lang || 'Audio'}
                          </span>
                          <span className="badge badge-ok">{item.format || 'MP3'}</span>
                        </div>
                      </div>
                      {idx < 9 && tab === 'browse' && (
                        <span className="card-key" title={`Press ${idx + 1} to play`}>
                          {idx + 1}
                        </span>
                      )}
                    </div>

                    <div className="sound-actions">
                      <button
                        type="button"
                        className="play-btn"
                        onClick={() => handlePlay(item)}
                      >
                        {isThis && audioLoading ? (
                          <Loader2 size={13} />
                        ) : isThis && isPlaying ? (
                          <Pause size={13} fill="currentColor" />
                        ) : (
                          <Play size={13} fill="currentColor" />
                        )}
                        {isThis && isPlaying ? 'Pause' : 'Play'}
                      </button>

                      <div className="icon-group">
                        <button
                          type="button"
                          className={`icon-btn ${isFav ? 'fav' : ''}`}
                          title={isFav ? 'Remove from Saved' : 'Save sound'}
                          aria-label="Save sound"
                          onClick={() => toggleFav(item)}
                        >
                          <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
                        </button>

                        <a
                          href={item.downloadUrl}
                          download
                          className="icon-btn"
                          title="Download MP3 directly"
                          aria-label={`Download ${item.title}`}
                        >
                          <Download size={15} />
                        </a>

                        {tab === 'uploads' && item.file && (
                          <button
                            type="button"
                            className="icon-btn"
                            title="Delete upload"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => handleDeleteUpload(item.file)}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>

            {tab === 'browse' && items.length >= 12 && (
              <div className="load-more-wrap">
                <button
                  type="button"
                  className="btn"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                >
                  {loadingMore ? 'Loading more...' : 'Load more sounds'}
                </button>
              </div>
            )}
          </>
        )}
          </>
        )}
      </main>

      {ytPreview && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setYtPreview(null);
          }}
        >
          <div className="video-modal" style={{ width: 'min(100%, 760px)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1.15rem', borderBottom: '1px solid var(--line)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', paddingRight: '1rem' }}>{ytPreview.title}</div>
              <button type="button" className="icon-btn" aria-label="Close YouTube preview" onClick={() => setYtPreview(null)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ position: 'relative', aspectRatio: '16 / 9', background: '#050609' }}>
              <iframe
                src={ytPreview.embedUrl}
                title={ytPreview.title}
                style={{ width: '100%', height: '100%', border: 0 }}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
            <div className="video-modal-foot">
              <div className="player-quality" style={{ fontSize: '0.78rem' }}>
                <span className="badge badge-ok">OFFICIAL YT EMBED</span>
                <span>• Full Hindi Voice • In-App Playback Only</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {previewVideo && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewVideo(null);
          }}
        >
          <div className="video-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1.15rem', borderBottom: '1px solid var(--line)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>{previewVideo.title}</div>
              <button type="button" className="icon-btn" aria-label="Close preview" onClick={() => setPreviewVideo(null)}>
                <X size={18} />
              </button>
            </div>

            <video
              src={previewVideo.streamUrl}
              className="video-stage"
              controls
              autoPlay
              loop
              playsInline
              onLoadedMetadata={(e) => {
                const el = e.currentTarget;
                setVideoMeta((prev) => ({
                  ...prev,
                  width: el.videoWidth || 0,
                  height: el.videoHeight || 0,
                  duration: el.duration || 0
                }));
              }}
            />

            <div className="video-modal-foot">
              <div className="player-quality" style={{ fontSize: '0.78rem' }}>
                <span className={`badge ${previewVideo.hasAudio ? 'badge-ok' : ''}`}>
                  {previewVideo.hasAudio ? 'WITH SOUND' : 'SILENT LOOP'}
                </span>
                <span>• {previewVideo.quality} MP4</span>
                {videoMeta.width > 0 && (
                  <span>• {videoMeta.width}×{videoMeta.height}</span>
                )}
                {videoMeta.duration > 0 && <span>• {fmtTime(videoMeta.duration)}</span>}
                {videoMeta.sizeLabel && <span>• {videoMeta.sizeLabel}</span>}
              </div>

              <a href={previewVideo.downloadUrl} download className="btn btn-accent">
                <Download size={15} />
                Download MP4 Directly
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sticky Audio Player + Quality Inspector + Direct Download */}
      {current && (
        <div className="player-bar" role="region" aria-label="Audio player and quality check">
          <div className="player-inner">
            <div className="player-track">
              <button
                type="button"
                className="player-play"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                onClick={() => handlePlay(current)}
              >
                {audioLoading ? (
                  <Loader2 size={17} />
                ) : isPlaying ? (
                  <Pause size={17} fill="currentColor" />
                ) : (
                  <Play size={17} fill="currentColor" />
                )}
              </button>
              <div className="player-info">
                <div className="player-title" title={current.title} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{current.title}</span>
                  <span className={`eq-bars ${isPlaying ? 'on' : ''}`} aria-hidden="true">
                    <span className="eq-bar" />
                    <span className="eq-bar" />
                    <span className="eq-bar" />
                    <span className="eq-bar" />
                  </span>
                </div>
                <div className="player-quality">
                  <span>{qualityInfo?.format || current.format || 'MP3'}</span>
                  {qualityInfo?.sizeLabel && <span>• {qualityInfo.sizeLabel}</span>}
                  {duration > 0 && <span>• {fmtTime(duration)}</span>}
                  {estBitrate && <span>• ~{estBitrate}</span>}
                  <span style={{ color: 'var(--good)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <CheckCircle2 size={11} /> Verified
                  </span>
                </div>
              </div>
            </div>

            <div className="player-seek">
              <span className="time-code">{fmtTime(currentTime)}</span>
              <input
                type="range"
                min="0"
                max={duration || 1}
                step="0.05"
                value={Math.min(currentTime, duration || 1)}
                onChange={(e) => {
                  const t = Number(e.target.value);
                  setCurrentTime(t);
                  if (audioRef.current) audioRef.current.currentTime = t;
                }}
              />
              <span className="time-code">{fmtTime(duration)}</span>
            </div>

            <div className="player-right">
              <button
                type="button"
                className="speed-btn"
                title="Trim this sound in Editor Tools"
                aria-label="Trim audio"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => {
                  setTrimTarget({ ...current });
                  setTab('tools');
                  showToast('Opened in Quick Audio Cutter');
                }}
              >
                <Scissors size={12} />
                Trim
              </button>

              <button
                type="button"
                className={`speed-btn ${loopOn ? 'active' : ''}`}
                title="Toggle loop"
                aria-label="Toggle loop"
                onClick={() => {
                  const next = !loopOn;
                  setLoopOn(next);
                  showToast(next ? 'Loop ON' : 'Loop OFF');
                }}
              >
                <Repeat size={13} />
              </button>

              <button
                type="button"
                className="speed-btn"
                title="Change playback speed"
                onClick={() => {
                  const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
                  setSpeed(next);
                  showToast(`Speed ${next}x`);
                }}
              >
                {speed}x
              </button>

              <div className="vol-wrap">
                <Volume2 size={15} />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                />
              </div>

              <a
                href={current.downloadUrl}
                download
                className="btn btn-accent"
                onClick={() => showToast(`Downloading ${current.format || 'MP3'}...`)}
              >
                <Download size={15} />
                Download {current.format || 'MP3'}
              </a>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      {showUpload && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUpload(false);
          }}
        >
          <div className="modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
                {uploadKind === 'video' ? 'Upload Clean MP4 Meme Video' : 'Upload Your Own SFX / Meme'}
              </h2>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setShowUpload(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="chips" style={{ marginBottom: '0.9rem' }}>
              <button
                type="button"
                className={`chip ${uploadKind === 'audio' ? 'active' : ''}`}
                onClick={() => {
                  setUploadKind('audio');
                  setUploadFile(null);
                  setUploadError('');
                }}
              >
                Audio (.mp3/.wav)
              </button>
              <button
                type="button"
                className={`chip ${uploadKind === 'video' ? 'active' : ''}`}
                onClick={() => {
                  setUploadKind('video');
                  setUploadFile(null);
                  setUploadError('');
                }}
              >
                Video (.mp4/.webm)
              </button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="field">
                <label htmlFor="up-title">Title</label>
                <input
                  id="up-title"
                  className="input"
                  required
                  placeholder={uploadKind === 'video' ? 'e.g. Hera Pheri Full Audio Clip' : 'e.g. Babu Bhaiya Dialogue'}
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="up-lang">Language</label>
                <select id="up-lang" className="select" value={uploadLang} onChange={(e) => setUploadLang(e.target.value)}>
                  <option value="Hindi">Hindi</option>
                  <option value="English">English</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="up-file">
                  {uploadKind === 'video'
                    ? 'Video File (.mp4, .webm, .mov — max 30MB)'
                    : 'Audio File (.mp3, .wav, .ogg, .m4a — max 8MB)'}
                </label>
                <input
                  id="up-file"
                  className="input"
                  type="file"
                  accept={uploadKind === 'video' ? '.mp4,.webm,.mov,video/*' : '.mp3,.wav,.ogg,.m4a,audio/*'}
                  required
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                />
              </div>
              {uploadError && <p style={{ color: '#fca5a5', fontSize: '0.84rem', margin: '0 0 0.8rem' }}>{uploadError}</p>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn" onClick={() => setShowUpload(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={uploadBusy}>
                  {uploadBusy ? 'Saving...' : uploadKind === 'video' ? 'Save Video' : 'Save Audio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
