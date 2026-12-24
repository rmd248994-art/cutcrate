// Curated Instant-Playable SFX & Meme Sound Catalog (Hindi + English)
// Every item plays immediately via Web Audio synth and exports to real .WAV

export const CATEGORIES = [
  'All',
  'Hindi Memes',
  'English Memes',
  'Cinematic',
  'Transitions',
  'Comedy',
  'Gaming',
  'UI & Pop',
  'Horror'
];

export const SFX_CATALOG = [
  // --- HINDI MEMES / DESI CREATOR PACK ---
  { id: 'hi-01', title: 'Dramatic Serial Dun-Dun', tag: 'Hindi Drama', lang: 'Hindi', category: 'Hindi Memes', recipe: 'dramatic', duration: '1.4s', note: 'Desi TV zoom-in chord' },
  { id: 'hi-02', title: 'Bhabhi Ji / Tabla Beat', tag: 'Desi Comedy', lang: 'Hindi', category: 'Hindi Memes', recipe: 'tabla', duration: '0.6s', note: 'Classic comic punchline tabla' },
  { id: 'hi-03', title: 'Aree Bhai Shock Boom', tag: 'Reaction', lang: 'Hindi', category: 'Hindi Memes', recipe: 'boom', duration: '1.0s', note: 'Heavy bass drop on twist' },
  { id: 'hi-04', title: 'Khatam Bye Bye Horn', tag: 'Roast', lang: 'Hindi', category: 'Hindi Memes', recipe: 'airhorn', duration: '0.8s', note: 'Loud celebratory meme horn' },
  { id: 'hi-05', title: 'Sannata Cricket Night', tag: 'Awkward', lang: 'Hindi', category: 'Hindi Memes', recipe: 'cricket', duration: '0.6s', note: 'Pure silence joke killer' },
  { id: 'hi-06', title: 'Galti Ho Gayi Buzz', tag: 'Fail', lang: 'Hindi', category: 'Hindi Memes', recipe: 'error', duration: '0.5s', note: 'Wrong answer buzzer' },
  { id: 'hi-07', title: 'Paisa Hi Paisa Ding', tag: 'Cash', lang: 'Hindi', category: 'Hindi Memes', recipe: 'cash', duration: '0.6s', note: 'Profit / jackpot chime' },
  { id: 'hi-08', title: 'Twist Rewind Scratch', tag: 'Plot Twist', lang: 'Hindi', category: 'Hindi Memes', recipe: 'scratch', duration: '0.4s', note: 'Freeze-frame record stop' },
  { id: 'hi-09', title: 'Popatlal Boing Jump', tag: 'Cartoon', lang: 'Hindi', category: 'Hindi Memes', recipe: 'boing', duration: '0.5s', note: 'Bouncy funny transition' },
  { id: 'hi-10', title: 'Mast Entry Whistle', tag: 'Swag', lang: 'Hindi', category: 'Hindi Memes', recipe: 'whistle', duration: '0.7s', note: 'Hero entry slide whistle' },
  { id: 'hi-11', title: 'Moye Moye Sad Horn', tag: 'Sad', lang: 'Hindi', category: 'Hindi Memes', recipe: 'trombone', duration: '2.1s', note: 'Epic fail sad trombone' },
  { id: 'hi-12', title: 'Badi Taaliyaan Claps', tag: 'Applause', lang: 'Hindi', category: 'Hindi Memes', recipe: 'applause', duration: '1.1s', note: 'Sarcastic or real applause' },
  { id: 'hi-13', title: 'Camera Freeze Click', tag: 'Reel Edit', lang: 'Hindi', category: 'Hindi Memes', recipe: 'shutter', duration: '0.2s', note: 'Meme template freeze snap' },
  { id: 'hi-14', title: 'Darr Heartbeat Pulse', tag: 'Suspense', lang: 'Hindi', category: 'Hindi Memes', recipe: 'heartbeat', duration: '0.5s', note: 'Horror / tension beat' },
  { id: 'hi-15', title: 'Oho! Level Up Chime', tag: 'Hype', lang: 'Hindi', category: 'Hindi Memes', recipe: 'levelup', duration: '0.6s', note: 'Clean win sound effect' },
  { id: 'hi-16', title: 'Fast Whip Cut', tag: 'Transition', lang: 'Hindi', category: 'Hindi Memes', recipe: 'whip', duration: '0.3s', note: 'Snappy Hinglish reel cut' },

  // --- ENGLISH MEMES ---
  { id: 'en-01', title: 'Vine Boom Bass', tag: 'Viral', lang: 'English', category: 'English Memes', recipe: 'boom', duration: '1.0s', note: 'Iconic eyebrow raise boom' },
  { id: 'en-02', title: 'MLG Airhorn Blast', tag: 'Classic', lang: 'English', category: 'English Memes', recipe: 'airhorn', duration: '0.8s', note: 'Loud throwback airhorn' },
  { id: 'en-03', title: 'Sad Trombone Womp', tag: 'Fail', lang: 'English', category: 'English Memes', recipe: 'trombone', duration: '2.1s', note: 'Wah-wah-wah-waaah' },
  { id: 'en-04', title: 'Record Scratch Stop', tag: 'Freeze', lang: 'English', category: 'English Memes', recipe: 'scratch', duration: '0.4s', note: 'Yep, that is me moment' },
  { id: 'en-05', title: 'Windows Error Buzz', tag: 'Glitch', lang: 'English', category: 'English Memes', recipe: 'error', duration: '0.5s', note: 'Brain.exe stopped working' },
  { id: 'en-06', title: 'Cha-Ching Money', tag: 'Profit', lang: 'English', category: 'English Memes', recipe: 'cash', duration: '0.6s', note: 'Stonks cash register' },
  { id: 'en-07', title: 'Cartoon Boing', tag: 'Silly', lang: 'English', category: 'English Memes', recipe: 'boing', duration: '0.5s', note: 'Spring bounce comedy SFX' },
  { id: 'en-08', title: 'Awkward Crickets', tag: 'Cringe', lang: 'English', category: 'English Memes', recipe: 'cricket', duration: '0.6s', note: 'Nobody laughed effect' },
  { id: 'en-09', title: 'Dramatic Reveal', tag: 'Twist', lang: 'English', category: 'English Memes', recipe: 'dramatic', duration: '1.4s', note: 'Plot twist cinema chord' },
  { id: 'en-10', title: 'Crowd Applause', tag: 'Victory', lang: 'English', category: 'English Memes', recipe: 'applause', duration: '1.1s', note: 'Short burst clap track' },
  { id: 'en-11', title: 'Slide Whistle', tag: 'Goofy', lang: 'English', category: 'English Memes', recipe: 'whistle', duration: '0.7s', note: 'Up and down comedy slide' },
  { id: 'en-12', title: 'Camera Snapshot', tag: 'Caught', lang: 'English', category: 'English Memes', recipe: 'shutter', duration: '0.2s', note: 'Caught in 4K shutter' },

  // --- CINEMATIC ---
  { id: 'ci-01', title: 'Sub Impact Hit', tag: 'Trailer', lang: 'Universal', category: 'Cinematic', recipe: 'boom', duration: '1.0s', note: 'Deep trailer title drop', pitch: 0.78 },
  { id: 'ci-02', title: 'Dark Tension Riser', tag: 'Build', lang: 'Universal', category: 'Cinematic', recipe: 'riser', duration: '1.3s', note: 'Crescendo before reveal' },
  { id: 'ci-03', title: 'Brass Reveal Chord', tag: 'Epic', lang: 'Universal', category: 'Cinematic', recipe: 'dramatic', duration: '1.4s', note: 'Wide harmonic trailer sting', pitch: 0.85 },
  { id: 'ci-04', title: 'Deep Heartbeat', tag: 'Thriller', lang: 'Universal', category: 'Cinematic', recipe: 'heartbeat', duration: '0.5s', note: 'Subtle low pulse', pitch: 0.82 },
  { id: 'ci-05', title: 'Cyber Glitch Hit', tag: 'Sci-Fi', lang: 'Universal', category: 'Cinematic', recipe: 'glitch', duration: '0.3s', note: 'Digital cut interference' },

  // --- TRANSITIONS ---
  { id: 'tr-01', title: 'Smooth Air Whoosh', tag: 'Swipe', lang: 'Universal', category: 'Transitions', recipe: 'whoosh', duration: '0.6s', note: 'Clean B-roll slide' },
  { id: 'tr-02', title: 'Heavy Low Whoosh', tag: 'Zoom', lang: 'Universal', category: 'Transitions', recipe: 'whoosh', duration: '0.7s', note: 'Pitched down pass-by', pitch: 0.65 },
  { id: 'tr-03', title: 'Snap Whip Pan', tag: 'Fast Cut', lang: 'Universal', category: 'Transitions', recipe: 'whip', duration: '0.3s', note: 'High energy reel cut' },
  { id: 'tr-04', title: 'Bright Swish', tag: 'Slide', lang: 'Universal', category: 'Transitions', recipe: 'whoosh', duration: '0.5s', note: 'Crisp UI / title sweep', pitch: 1.4 },
  { id: 'tr-05', title: 'Short Riser Whoosh', tag: 'Drop', lang: 'Universal', category: 'Transitions', recipe: 'riser', duration: '1.1s', note: 'Tight scene buildup', pitch: 1.25 },

  // --- COMEDY ---
  { id: 'co-01', title: 'Bouncy Spring', tag: 'Bounce', lang: 'Universal', category: 'Comedy', recipe: 'boing', duration: '0.5s', note: 'Classic funny jump', pitch: 1.15 },
  { id: 'co-02', title: 'Double Tabla Joke', tag: 'Desi', lang: 'Hindi', category: 'Comedy', recipe: 'tabla', duration: '0.6s', note: 'Snappy comic sting', pitch: 1.1 },
  { id: 'co-03', title: 'Wrong Buzz Low', tag: 'Oops', lang: 'Universal', category: 'Comedy', recipe: 'error', duration: '0.5s', note: 'Deep fail buzzer', pitch: 0.78 },
  { id: 'co-04', title: 'Slip Whistle High', tag: 'Cartoon', lang: 'Universal', category: 'Comedy', recipe: 'whistle', duration: '0.6s', note: 'High pitch slide', pitch: 1.3 },

  // --- GAMING ---
  { id: 'gm-01', title: 'Laser Pew Zap', tag: 'Arcade', lang: 'English', category: 'Gaming', recipe: 'laser', duration: '0.3s', note: 'Retro sci-fi blaster' },
  { id: 'gm-02', title: 'XP Level Up', tag: 'Win', lang: 'English', category: 'Gaming', recipe: 'levelup', duration: '0.6s', note: 'Achievement unlocked chime' },
  { id: 'gm-03', title: 'Glitch Respawn', tag: 'FX', lang: 'English', category: 'Gaming', recipe: 'glitch', duration: '0.3s', note: 'Spawn static burst', pitch: 1.2 },
  { id: 'gm-04', title: 'Loot Coin Drop', tag: 'Reward', lang: 'English', category: 'Gaming', recipe: 'cash', duration: '0.6s', note: 'Bright coin pickup', pitch: 1.25 },

  // --- UI & POP ---
  { id: 'ui-01', title: 'Bubble Pop', tag: 'Clean', lang: 'Universal', category: 'UI & Pop', recipe: 'pop', duration: '0.1s', note: 'Sticker / caption pop-in' },
  { id: 'ui-02', title: 'Soft Bell Ding', tag: 'Alert', lang: 'Universal', category: 'UI & Pop', recipe: 'ding', duration: '0.6s', note: 'Subtle tip notification' },
  { id: 'ui-03', title: 'Crisp Tap Click', tag: 'Mouse', lang: 'Universal', category: 'UI & Pop', recipe: 'click', duration: '0.1s', note: 'UI button press click' },
  { id: 'ui-04', title: 'High Notification', tag: 'Chime', lang: 'Universal', category: 'UI & Pop', recipe: 'ding', duration: '0.5s', note: 'Bright ping', pitch: 1.35 },

  // --- HORROR ---
  { id: 'hr-01', title: 'Dread Riser', tag: 'Scare', lang: 'Universal', category: 'Horror', recipe: 'riser', duration: '1.4s', note: 'Eerie low pitch buildup', pitch: 0.62 },
  { id: 'hr-02', title: 'Panic Heartbeat', tag: 'Pulse', lang: 'Universal', category: 'Horror', recipe: 'heartbeat', duration: '0.5s', note: 'Fast close-up pulse', pitch: 1.1 },
  { id: 'hr-03', title: 'Ghostly Sub Drop', tag: 'Dark', lang: 'Universal', category: 'Horror', recipe: 'boom', duration: '1.1s', note: 'Heavy low jump scare', pitch: 0.58 },
  { id: 'hr-04', title: 'VHS Tape Glitch', tag: 'Found', lang: 'Universal', category: 'Horror', recipe: 'glitch', duration: '0.3s', note: 'Creepy tape distortion', pitch: 0.72 }
];

// Direct search hubs into massive free online libraries (lakhs of SFX & memes)
export const MEGA_SOURCES = [
  {
    name: 'Myinstants',
    count: '150,000+ Buttons',
    desc: 'Instant Hindi & English viral meme sound buttons (Hera Pheri, Vine Boom, Anime, Gaming).',
    url: (q) => `https://www.myinstants.com/en/search/?name=${encodeURIComponent(q || 'hindi meme')}`
  },
  {
    name: 'Pixabay SFX',
    count: '90,000+ Royalty-Free',
    desc: 'Clean cinematic whooshes, booms, ambient tracks, and commercial-safe MP3 sound effects.',
    url: (q) => `https://pixabay.com/sound-effects/search/${encodeURIComponent(q || 'whoosh')}/`
  },
  {
    name: 'Freesound',
    count: '650,000+ CC Sounds',
    desc: 'Largest open audio database on earth for foley, ambience, glitches, and rare SFX.',
    url: (q) => `https://freesound.org/search/?q=${encodeURIComponent(q || 'meme')}`
  },
  {
    name: 'Mixkit SFX',
    count: '3,000+ Curated WAVs',
    desc: 'No-login high quality WAV downloads for YouTube, Reels, and Premiere Pro edits.',
    url: (q) => `https://mixkit.co/free-sound-effects/${encodeURIComponent((q || 'transition').toLowerCase().replace(/\s+/g, '-'))}/`
  },
  {
    name: 'Imgflip Templates',
    count: '100,000+ Memes',
    desc: 'Search and grab blank English & global meme templates for instant edits.',
    url: (q) => `https://imgflip.com/memesearch?q=${encodeURIComponent(q || 'funny')}`
  },
  {
    name: 'Tenor Hindi GIFs',
    count: 'Millions of Clips',
    desc: 'Search trending Hindi dialogue reaction GIFs and video meme clips.',
    url: (q) => `https://tenor.com/search/${encodeURIComponent(q || 'hindi meme')}-gifs`
  }
];
