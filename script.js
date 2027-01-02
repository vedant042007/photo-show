'use strict';

/* =====================================================================
   EASY SETTINGS  –  change photos, videos, timings and texts here
   ===================================================================== */
const CONFIG = {
  /* Opening screen text (above the START button) */
  intro: { text: 'Want to see the most beautiful girls in the world? Click START!❤️' },

  /* Title of the "pick one" screen shown after everything has played */
  pickTitle: 'So, which girl did you like the most? 😉',

  /* Message shown with the photo/video the visitor picks. Use \n for a new line. */
  pickedMessage: 'By the way, she\'s my favourite too. ❤️',

  /* ------------------------------------------------------------------
     YOUR PHOTOS AND VIDEOS  –  no list to edit!

     Put your files in the  assets  folder and name them with numbers:
         1.jpg   2.jpg   3.mp4   4.png   5.jpg ...
     They play in number order. Photo or video is detected from the ending
     (jpg jpeg png webp = photo,  mp4 webm mov m4v = video).
     Numbers must be continuous (1, 2, 3 ...). The first missing number
     is where the show stops, so don't skip one.
     ------------------------------------------------------------------ */
  mediaFolder: 'assets/',
  extensions: ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'webm', 'mov', 'm4v'],
  maxItems: 200,

  /* Widest shape allowed for the small pictures on the pick screen (width / height). 3/4 = portrait.
     The layout automatically picks the biggest size that fits ALL pictures on one screen. */
  thumbRatio: 3 / 4,

  /* Where faces sit inside the 9:16 frame (x% y%). */
  defaultPosition: '50% 30%',

  /* Optional tweaks for single files, for example:
       '3.mp4': { ms: 3000 },                      // show this video for 3 seconds
       '5.jpg': { pos: '50% 15%', fit: 'contain' } // move the face up / show the whole picture */
  perItem: {},

  timing: {
    photoMs: 700,       // time each PHOTO stays on screen, in milliseconds (100 = 0.10 sec, 1000 = 1 sec)
    videoSpeed: 2,      // videos always play at this speed (2 = double speed)
    videoMaxMs: 10000,  // longest video length counted (10000 = 10 sec). Longer videos are cut at this point
    videoMs: 0,         // 0 = each video stays on screen for its (sped-up) length. Or set a fixed time in ms
    punchScale: 1.05    // tiny zoom "punch" on every photo (1 = off)
  },

  /* Music: put a file in assets/audio/ and set its path ('' = no music).
     Videos always play muted so they never fight with the music. */
  audio: 'assets/audio/music.mp3'
};

/* =====================================================================
   Code
   ===================================================================== */
const $ = id => document.getElementById(id);
const framesEl = $('frames'), intro = $('intro'), pick = $('pick'), grid = $('grid'), result = $('result');
const startBtn = $('startBtn'), submitBtn = $('submitBtn'), errorEl = $('error');
const counterEl = $('counter'), resultNum = $('resultNum');
const resultImg = $('resultImg'), resultVideo = $('resultVideo'), resultText = $('resultText');

const VIDEO_RE = /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i;
let items = [], selected = null;
let ready = false, running = false, rafId = 0, runToken = 0, audio = null;

$('introText').textContent = CONFIG.intro.text;
$('pickTitle').textContent = CONFIG.pickTitle;
resultText.style.whiteSpace = 'pre-line';

/* ---------- helpers ---------- */
function normalise(file) {
  const o = Object.assign({ file }, CONFIG.perItem[file] || {});
  o.isVideo = VIDEO_RE.test(file);
  o.url = CONFIG.mediaFolder + file;
  o.pos = o.pos || CONFIG.defaultPosition;
  o.fit = o.fit || 'cover';
  return o;
}

function makeMedia(o) {
  return new Promise(resolve => {
    if (!o.isVideo) {
      const img = new Image();
      img.className = 'frame'; img.alt = ''; img.draggable = false; img.decoding = 'async';
      img.style.objectPosition = o.pos; img.style.objectFit = o.fit;
      img.onload  = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve(img));
      img.onerror = () => { resolve(null); };
      img.src = o.url;
      return;
    }
    const v = document.createElement('video');
    v.className = 'frame';
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('muted', '');
    v.preload = 'auto'; v.draggable = false;
    v.style.objectPosition = o.pos; v.style.objectFit = o.fit;
    let finished = false;
    const done = ok => { if (finished) return; finished = true; resolve(ok ? v : null); };
    v.addEventListener('loadeddata', () => done(true), { once: true });
    v.addEventListener('error', () => { done(false); }, { once: true });
    setTimeout(() => done(v.readyState >= 1), 8000);          // slow connection: carry on
    v.src = o.url;
    v.load();
  });
}

/* finds 1.<ext>, 2.<ext>, ... by trying each allowed ending */
async function probe(n) {
  for (const ext of CONFIG.extensions) {
    const o = normalise(`${n}.${ext}`);
    const el = await makeMedia(o);
    if (el) return Object.assign(o, { el });
  }
  return null;
}

async function preload() {
  const found = [], BATCH = 8;
  let n = 1, stop = false;
  while (!stop && n <= CONFIG.maxItems) {
    const res = await Promise.all(Array.from({ length: BATCH }, (_, i) => probe(n + i)));
    for (const r of res) { if (!r) { stop = true; break; } found.push(r); }
    n += BATCH;
    startBtn.textContent = `LOADING ${found.length}`;
  }
  items = found;
  if (!items.length) {
    errorEl.textContent = 'No files found. Put files named 1.jpg, 2.jpg, 3.mp4 ... inside the assets folder.';
    startBtn.textContent = 'START';
    return;
  }

  const T = CONFIG.timing;
  items.forEach(o => {
    framesEl.appendChild(o.el);
    if (o.ms == null) {
      if (o.isVideo) {
        const natural = isFinite(o.el.duration) ? o.el.duration * 1000 : T.videoMaxMs;
        o.ms = T.videoMs > 0 ? T.videoMs : Math.min(natural, T.videoMaxMs) / T.videoSpeed;
      } else o.ms = T.photoMs;
    }
  });

  // thumbnails for the pick screen
  items.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cell'; b.setAttribute('aria-label', `Item ${i + 1}`);
    let t;
    if (o.isVideo) {
      t = document.createElement('video');
      t.muted = true; t.playsInline = true; t.setAttribute('playsinline', ''); t.preload = 'metadata';
      t.src = o.url + '#t=0.1';
      const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = '\u25B6 VIDEO';
      b.appendChild(t); b.appendChild(tag);
    } else {
      t = new Image(); t.src = o.url; t.alt = ''; t.draggable = false;
      b.appendChild(t);
    }
    t.style.objectPosition = o.pos;
    const num = document.createElement('span'); num.className = 'num'; num.textContent = i + 1; b.appendChild(num);
    b.addEventListener('click', () => select(o, b));
    grid.appendChild(b);
  });

  ready = true; startBtn.disabled = false; startBtn.textContent = 'START';
}

/* ---------- flow ---------- */
function stopEl(el) {
  el.classList.remove('on');
  if (el.tagName === 'VIDEO') el.pause();
}
function clearFrames() {
  counterEl.classList.remove('on');
  framesEl.querySelectorAll('.frame.on').forEach(stopEl);
  resultVideo.pause();
}

function resetPick() {
  selected = null;
  grid.querySelectorAll('.cell.sel').forEach(c => c.classList.remove('sel'));
  submitBtn.disabled = true; submitBtn.textContent = 'SELECT ONE';
  grid.scrollTop = 0;
}

function play() {
  const token = ++runToken;
  running = true;
  cancelAnimationFrame(rafId);
  clearFrames();
  pick.classList.add('hidden'); result.classList.add('hidden');
  resetPick();

  if (CONFIG.audio) {
    try { if (!audio) { audio = new Audio(CONFIG.audio); audio.loop = true; audio.preload = 'auto'; } audio.currentTime = 0; audio.play().catch(() => {}); } catch (e) {}
  }

  // start time of every item (each lasts its own .ms)
  const starts = []; let total = 0;
  items.forEach(o => { starts.push(total); total += o.ms; });

  const t0 = performance.now();
  let idx = -1, current = null;

  (function tick(now) {
    if (token !== runToken) return;
    const el = now - t0;
    if (el >= total) {                           // everything played -> pick screen
      if (current) stopEl(current);
      running = false;
      counterEl.classList.remove('on');
      pick.classList.remove('hidden');
      layoutGrid();
      return;
    }
    let next = idx;
    while (next + 1 < items.length && el >= starts[next + 1]) next++;
    if (next !== idx) {
      idx = next;
      if (current) stopEl(current);
      const o = items[idx];
      current = o.el;
      current.style.setProperty('--d', Math.min(o.ms, 240) + 'ms');
      current.style.setProperty('--ps', CONFIG.timing.punchScale);
      current.classList.add('on');
      counterEl.textContent = idx + 1; counterEl.classList.add('on');
      if (o.isVideo) { try { current.currentTime = 0; } catch (e) {} current.playbackRate = CONFIG.timing.videoSpeed; current.play().catch(() => {}); }
    }
    rafId = requestAnimationFrame(tick);
  })(performance.now());
}

/* Fit ALL thumbnails on one screen: pick the column count that makes the tiles biggest */
function layoutGrid() {
  const cells = grid.querySelectorAll('.cell');
  const n = cells.length; if (!n) return;
  const W = grid.clientWidth, H = grid.clientHeight, gap = 6;
  const rMax = CONFIG.thumbRatio, rMin = 9 / 16;              // tile width/height may vary between these
  if (W < 50 || H < 50) return;
  let best = { area: 0, cols: 1, w: 0, h: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    let w = (W - gap * (cols - 1)) / cols, h = (H - gap * (rows - 1)) / rows;
    if (w / h < rMin) h = w / rMin;                           // too tall -> shorten
    else if (w / h > rMax) w = h * rMax;                      // too wide -> narrow
    if (w * h > best.area) best = { area: w * h, cols, w, h };
  }
  const w = Math.floor(best.w), h = Math.floor(best.h);
  grid.style.gridTemplateColumns = `repeat(${best.cols}, ${w}px)`;
  grid.style.gridAutoRows = h + 'px';
  grid.style.gap = gap + 'px';
  grid.style.setProperty('--nf', Math.max(9, Math.min(16, Math.round(w * 0.2))) + 'px');
  cells.forEach(c => { c.style.width = w + 'px'; c.style.height = h + 'px'; });
}
window.addEventListener('resize', () => { if (!pick.classList.contains('hidden')) layoutGrid(); });

function select(o, cell) {
  selected = o;
  grid.querySelectorAll('.cell.sel').forEach(c => c.classList.remove('sel'));
  cell.classList.add('sel');
  submitBtn.disabled = false; submitBtn.textContent = 'SUBMIT';
}

function showResult() {
  if (!selected) return;
  const o = selected;
  if (o.isVideo) {
    resultImg.style.display = 'none';
    resultVideo.style.display = 'block';
    resultVideo.style.objectPosition = o.pos; resultVideo.style.objectFit = o.fit;
    resultVideo.src = o.url;
    resultVideo.muted = true;
    resultVideo.playbackRate = CONFIG.timing.videoSpeed;
    resultVideo.play().catch(() => {});
  } else {
    resultVideo.pause(); resultVideo.style.display = 'none';
    resultImg.style.display = 'block';
    resultImg.src = o.url;
    resultImg.style.objectPosition = o.pos; resultImg.style.objectFit = o.fit;
  }
  resultNum.textContent = items.indexOf(o) + 1;
  resultText.textContent = String(CONFIG.pickedMessage).replace(/\\n/g, '\n');
  pick.classList.add('hidden');
  result.classList.remove('hidden');
}

/* ---------- buttons ---------- */
startBtn.addEventListener('click', () => {
  if (!ready) return;
  errorEl.textContent = '';
  intro.classList.add('out');
  play();
});
submitBtn.addEventListener('click', showResult);
$('replayBtn').addEventListener('click', () => play());
$('closeBtn').addEventListener('click', () => {      // back to the first page
  runToken++; running = false; cancelAnimationFrame(rafId);
  if (audio) audio.pause();
  clearFrames(); resetPick();
  result.classList.add('hidden'); pick.classList.add('hidden');
  intro.classList.remove('out');
});

document.addEventListener('visibilitychange', () => { if (document.hidden && audio) audio.pause(); });

preload();
