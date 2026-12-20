/* ============================================================
   TikTok checker fazk — app logic
   ============================================================ */
(() => {
'use strict';

const $ = (sel, root) => (root || document).querySelector(sel);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const DEMO_URL = 'https://www.tiktok.com/@tiktok/video/7106594312292453675';
const NATIVE = (window.AndroidApp && typeof window.AndroidApp.download === 'function') ? window.AndroidApp : null;
if (NATIVE) document.documentElement.classList.add('native-app');

/* download config: native build saves into Download/Fazk-video| checker */
const DL_FOLDER = 'Fazk-video| checker';
const DL_NAME = 'fazk_tiktok_checker(random81827737hshen).mp4';
const DL_BASE = DL_NAME.replace(/\.[a-z0-9]+$/i, '');
window.__FAZK_DL_FOLDER = DL_FOLDER;

const form = $('#checkForm'), linkInput = $('#linkInput'), field = $('#field'),
      clearBtn = $('#clearBtn'), pasteBtn = $('#pasteBtn'), checkBtn = $('#checkBtn'),
      checkBtnText = $('#checkBtnText'), ctaSpinner = $('#ctaSpinner'),
      progressWrap = $('#progressWrap'), progressLabel = $('#progressLabel'),
      progressPct = $('#progressPct'), progressFill = $('#progressFill'), progressBar = $('#progressBar'),
      errorBox = $('#errorBox'), demoBtn = $('#demoBtn'), resultsEl = $('#results'),
      toastEl = $('#toast');

const state = { loading: false, result: null, progress: 0, target: 0, onComplete: null, toastTimer: 0 };
let tickerId = 0;

/* ============ toast / error ============ */
function showToast(msg, ms) {
  clearTimeout(state.toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  state.toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms || 2600);
}
function showError(msg) { errorBox.textContent = msg; errorBox.hidden = false; }
function hideError() { errorBox.hidden = true; errorBox.textContent = ''; }

/* ============ loading button ============ */
function setLoading(on) {
  state.loading = on;
  checkBtn.disabled = on;
  checkBtn.classList.toggle('is-loading', on);
  ctaSpinner.hidden = !on;
  checkBtnText.textContent = on ? 'Checking…' : 'Check link';
}

/* ============ liquid progress 1 → 100% ============ */
function paintProgress() {
  const p = Math.max(0, Math.min(100, state.progress));
  progressFill.style.width = p.toFixed(1) + '%';
  progressPct.textContent = Math.round(p) + '%';
  progressBar.setAttribute('aria-valuenow', String(Math.round(p)));
}
function ensureTicker() {
  if (tickerId) return;
  const step = () => {
    const diff = state.target - state.progress;
    if (Math.abs(diff) > 0.12) {
      state.progress += Math.max(diff * 0.1, 0.3);
      if (state.progress > state.target) state.progress = state.target;
      paintProgress();
      tickerId = requestAnimationFrame(step);
    } else {
      state.progress = state.target;
      paintProgress();
      tickerId = 0;
      if (state.target >= 100 && state.onComplete) {
        const fn = state.onComplete;
        state.onComplete = null;
        fn();
      }
    }
  };
  tickerId = requestAnimationFrame(step);
}
function startProgress() {
  cancelAnimationFrame(tickerId); tickerId = 0;
  state.progress = 0; state.target = 5; state.onComplete = null;
  progressWrap.hidden = false;
  progressLabel.textContent = 'Reading your link…';
  paintProgress();
  ensureTicker();
}
function setProgress(target, label) {
  state.target = Math.min(100, target);
  if (label) progressLabel.textContent = label;
  ensureTicker();
}
function stopProgress() {
  cancelAnimationFrame(tickerId); tickerId = 0;
  state.onComplete = null;
  progressWrap.hidden = true;
}
function waitProgressDone() {
  if (state.progress >= 99.9 && state.target >= 100) return Promise.resolve();
  return new Promise(resolve => {
    state.onComplete = resolve;
    ensureTicker();
    setTimeout(resolve, 1800);
  });
}
function closeProgress() { cancelAnimationFrame(tickerId); tickerId = 0; progressWrap.hidden = true; }

/* ============ link parsing ============ */
function extractUrl(input) {
  let s = String(input || '').trim();
  if (!s) return null;
  let candidate = '';
  const m = s.match(/https?:\/\/[^\s<>"']+/i) || s.match(/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com\/[^\s<>"']+/i);
  if (m) candidate = m[0];
  else if (/^(?:[a-z0-9-]+\.)?tiktok\.com\//i.test(s)) candidate = s;
  else return null;
  if (!/^https?:\/\//i.test(candidate)) candidate = 'https://' + candidate;
  candidate = candidate.replace(/[)\]}>.,;!?'"]+$/, '');
  try {
    const u = new URL(candidate);
    if (!/(^|\.)tiktok\.com$/i.test(u.hostname)) return null;
    return u.href;
  } catch (e) { return null; }
}

/* ============ API ============ */
async function fetchApi(url) {
  const api = 'https://www.tikwm.com/api/?url=' + encodeURIComponent(url) + '&hd=1';
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 18000);
    try {
      const res = await fetch(api, { signal: ctrl.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!res.ok) throw new Error('Network error (' + res.status + ')');
      const json = await res.json();
      if (!json || json.code !== 0 || !json.data) throw new Error((json && json.msg) || 'Link not recognised');
      return json.data;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt === 0) await sleep(650);
    }
  }
  throw lastErr || new Error('Request failed');
}

/* ============ MP4 metadata probe: true fps + resolution, no playback ============ */
function u32(b, o) { return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0; }
function u64(b, o) { return u32(b, o) * 4294967296 + u32(b, o + 4); }
function boxName(b, o) { return String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]); }

function eachBox(b, start, end, fn) {
  let o = start;
  while (o + 8 <= end) {
    let size = u32(b, o), header = 8;
    if (size === 1) {
      if (o + 16 > end) return;
      size = u64(b, o + 8); header = 16;
    }
    if (size === 0) size = end - o;
    if (size < header || o + size > end) return;
    if (fn(boxName(b, o + 4), o + header, o + size) === false) return;
    o += size;
  }
}

function findBox(b, start, end, path) {
  let found = null;
  eachBox(b, start, end, (type, body, boxEnd) => {
    if (type !== path[0]) return;
    if (path.length === 1) { found = { body: body, end: boxEnd }; return false; }
    const r = findBox(b, body, boxEnd, path.slice(1));
    if (r) { found = r; return false; }
  });
  return found;
}

function parseMoov(moov) {
  const out = { width: 0, height: 0, fps: null, duration: 0, codec: '', hasAudio: false };
  const mvhd = findBox(moov, 8, moov.length, ['mvhd']);
  if (mvhd) {
    const v = moov[mvhd.body];
    const ts = v === 0 ? u32(moov, mvhd.body + 12) : u32(moov, mvhd.body + 20);
    const du = v === 0 ? u32(moov, mvhd.body + 16) : u64(moov, mvhd.body + 24);
    if (ts && du) out.duration = du / ts;
  }
  eachBox(moov, 8, moov.length, (type, body, end) => {
    if (type !== 'trak') return;
    const hdlr = findBox(moov, body, end, ['mdia', 'hdlr']);
    const handler = hdlr ? boxName(moov, hdlr.body + 8) : '';
    if (handler === 'soun') { out.hasAudio = true; return; }
    if (handler !== 'vide') return;

    const mdhd = findBox(moov, body, end, ['mdia', 'mdhd']);
    if (mdhd) {
      const v = moov[mdhd.body];
      const ts = v === 0 ? u32(moov, mdhd.body + 12) : u32(moov, mdhd.body + 20);
      const du = v === 0 ? u32(moov, mdhd.body + 16) : u64(moov, mdhd.body + 24);
      if (ts && du) out.duration = du / ts;

      const stts = findBox(moov, body, end, ['mdia', 'minf', 'stbl', 'stts']);
      if (stts && ts) {
        const count = u32(moov, stts.body + 4);
        let total = 0, samples = 0, firstDelta = 0;
        for (let i = 0; i < count; i++) {
          const o = stts.body + 8 + i * 8;
          const sc = u32(moov, o), delta = u32(moov, o + 4);
          if (!i) firstDelta = delta;
          total += sc * delta;
          samples += sc;
        }
        if (samples && total) {
          let fps = (count === 1 && firstDelta) ? ts / firstDelta : (samples * ts) / total;
          const common = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 90, 100, 120, 144, 240];
          for (const c of common) { if (Math.abs(c - fps) / c < 0.012) { fps = c; break; } }
          if (fps >= 5 && fps <= 300) out.fps = Math.round(fps * 100) / 100;
        }
      }
    }

    const stsd = findBox(moov, body, end, ['mdia', 'minf', 'stbl', 'stsd']);
    if (stsd) {
      const entry = stsd.body + 8;
      if (entry + 36 <= stsd.end) {
        out.codec = boxName(moov, entry + 4);
        const w = (moov[entry + 32] << 8) | moov[entry + 33];
        const h = (moov[entry + 34] << 8) | moov[entry + 35];
        if (w && h) { out.width = w; out.height = h; }
      }
    }
    if (!out.width || !out.height) {
      const tkhd = findBox(moov, body, end, ['tkhd']);
      if (tkhd) {
        const v = moov[tkhd.body];
        const wOff = v === 0 ? tkhd.body + 76 : tkhd.body + 88;
        const w = u32(moov, wOff) / 65536;
        const h = u32(moov, wOff + 4) / 65536;
        if (w && h) { out.width = Math.round(w); out.height = Math.round(h); }
      }
    }
  });
  return out;
}

async function probeMp4(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 9000);
  const readRange = async (start, end) => {
    const res = await fetch(url, {
      headers: { Range: 'bytes=' + start + '-' + end },
      signal: ctrl.signal,
      cache: 'no-store',
      credentials: 'omit'
    });
    if (res.status !== 206) {
      try { if (res.body) res.body.cancel(); } catch (e) {}
      throw new Error('range ' + res.status);
    }
    const buf = new Uint8Array(await res.arrayBuffer());
    const cr = res.headers.get('content-range') || '';
    const m = cr.match(/\/(\d+)\s*$/);
    return { buf: buf, total: m ? Number(m[1]) : 0 };
  };
  try {
    let offset = 0, total = 0, moov = null;
    for (let guard = 0; guard < 40; guard++) {
      const head = await readRange(offset, offset + 31);
      if (head.total) total = head.total;
      if (head.buf.length < 8) break;
      let size = u32(head.buf, 0), header = 8;
      if (size === 1) {
        if (head.buf.length < 16) break;
        size = u64(head.buf, 8); header = 16;
      }
      const type = boxName(head.buf, 4);
      if (!size || size < header) break;
      if (type === 'moov') {
        if (size > 8388608) throw new Error('moov too large');
        const box = size <= 32 ? head.buf.subarray(0, size) : (await readRange(offset, offset + size - 1)).buf;
        if (box.length < size) throw new Error('short moov');
        moov = box.subarray(0, size);
        break;
      }
      offset += size;
      if (total && offset >= total) break;
    }
    if (!moov) throw new Error('no moov');
    const info = parseMoov(moov);
    info.size = total;
    return info;
  } finally {
    clearTimeout(timer);
    try { ctrl.abort(); } catch (e) {}
  }
}

async function probeVideo(src, timeoutMs) {
  try {
    const info = await probeMp4(src, timeoutMs);
    return { width: info.width, height: info.height, fps: info.fps, duration: info.duration, size: info.size, hasAudio: info.hasAudio };
  } catch (e) {
    return { width: 0, height: 0, fps: null, duration: 0, size: 0, hasAudio: false };
  }
}

/* ============ build result model ============ */
function absUrl(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (u.indexOf('//') === 0) return 'https:' + u;
  if (u.charAt(0) === '/') return 'https://www.tikwm.com' + u;
  return u;
}

function buildInfo(d, originalUrl) {
  const rawTitle = String(d.title || '').trim();
  const hashtags = [];
  const pushTags = (list) => {
    for (const h of list) {
      const t = String(h).replace(/^#/, '');
      if (t && !hashtags.includes(t)) hashtags.push(t);
      if (hashtags.length >= 8) break;
    }
  };
  try { pushTags(rawTitle.match(new RegExp('#[\\p{L}\\p{N}_]+', 'gu')) || []); }
  catch (e) { pushTags(rawTitle.match(/#[A-Za-z0-9_]+/g) || []); }

  const author = d.author || {};
  const handle = String(author.unique_id || '').replace(/^@/, '');
  const nickname = author.nickname || (handle ? '@' + handle : 'Unknown creator');
  const id = String(d.id || '');
  const images = Array.isArray(d.images)
    ? d.images.map(x => typeof x === 'string' ? x : (x && (x.url || (x.url_list && x.url_list[0]))) || '').map(absUrl).filter(Boolean)
    : [];
  const isPhoto = images.length > 0;
  const videoUrl = isPhoto ? '' : absUrl(d.hdplay || d.play || d.wmplay || '');
  const sdUrl = (!isPhoto && d.hdplay && d.play && d.hdplay !== d.play) ? absUrl(d.play) : '';
  const musicInfo = d.music_info || {};
  const musicUrl = absUrl(musicInfo.play || d.music || '');
  const musicTitle = musicInfo.title || 'Original sound';
  const musicDuration = num(musicInfo.duration);
  const duration = num(d.duration) || musicDuration;
  const stats = {
    views: num(d.play_count),
    shares: num(d.share_count),
    comments: num(d.comment_count),
    favorites: num(d.collect_count != null ? d.collect_count : d.digg_count),
    downloads: num(d.download_count),
    likes: num(d.digg_count)
  };
  const pageUrl = (handle && id)
    ? 'https://www.tiktok.com/@' + encodeURIComponent(handle) + '/video/' + encodeURIComponent(id)
    : originalUrl;

  return {
    id,
    title: rawTitle || 'TikTok post',
    hashtags,
    handle,
    nickname,
    avatar: absUrl(author.avatar || ''),
    region: String(d.region || ''),
    cover: absUrl(d.origin_cover || d.cover || d.ai_dynamic_cover || (images[0] || '')),
    duration,
    createTime: num(d.create_time),
    isPhoto,
    images,
    videoUrl,
    videoSize: num(d.hd_size) || num(d.size),
    playUrl: isPhoto ? '' : absUrl(d.hdplay || d.play || d.wmplay || ''),
    sdUrl,
    sdSize: num(d.size),
    sdHeight: 0,
    musicUrl,
    musicTitle,
    musicDuration,
    stats,
    categories: detectCategories(rawTitle, hashtags),
    pageUrl,
    width: 0,
    height: 0,
    fps: null,
    qualityLabel: '',
    qShort: ''
  };
}

/* ============ render ============ */
function renderResults(r) {
  resultsEl.innerHTML = buildResultHtml(r);
  resultsEl.hidden = false;
  /* One frame loop for all counters instead of one per stat */
  const counters = Array.prototype.map.call(resultsEl.querySelectorAll('[data-count]'), el => ({
    el: el, target: Number(el.dataset.count) || 0
  }));
  const animated = [];
  for (const c of counters) {
    if (REDUCED || !c.target) c.el.textContent = fmtStat(c.target);
    else animated.push(c);
  }
  if (animated.length) {
    const t0 = performance.now(), dur = 950;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      for (const c of animated) c.el.textContent = fmtStat(Math.round(c.target * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  requestAnimationFrame(() => {
    const rect = resultsEl.getBoundingClientRect();
    if (rect.top > window.innerHeight * 0.35) {
      window.scrollTo({ top: rect.top + window.scrollY - 10, behavior: REDUCED ? 'auto' : 'smooth' });
    }
  });
}

/* ============ main check flow ============ */
function friendlyError(err) {
  const m = String((err && err.message) || '').trim();
  if (/valid tiktok/i.test(m)) return m;
  if (/abort|timed?\s?out/i.test(m)) return 'The request timed out. Check your connection and try again.';
  if (/failed to fetch|networkerror|load failed|network error/i.test(m)) return "Couldn't reach the checker service. Check your internet connection and try again.";
  if (/link not recognised/i.test(m)) return 'TikTok did not return any data for this link. It may be private, deleted, or invalid.';
  return 'Could not read this TikTok link' + (m ? ' — ' + m.slice(0, 140) : '') + '. It may be private, removed, or the link is wrong.';
}

async function checkLink(raw) {
  if (state.loading) return;
  const url = extractUrl(raw);
  if (!url) {
    showError('Paste a valid TikTok link — e.g. https://www.tiktok.com/@user/video/… or a vm.tiktok.com short link.');
    field.classList.remove('shake');
    void field.offsetWidth;
    field.classList.add('shake');
    linkInput.focus();
    return;
  }
  hideError();
  state.result = null;
  resultsEl.hidden = true;
  resultsEl.innerHTML = '';
  setLoading(true);
  startProgress();
  try {
    setProgress(10, 'Reading your link…');
    await sleep(130);
    setProgress(28, 'Resolving the TikTok link…');
    const data = await fetchApi(url);
    setProgress(56, 'Video found — pulling statistics…');
    await sleep(140);
    setProgress(68, 'Analyzing caption & hashtags…');
    const info = buildInfo(data, url);
    setProgress(80, info.isPhoto ? 'Reading photo details…' : 'Detecting quality & frame rate…');
    if (!info.isPhoto && info.playUrl) {
      const probe = await probeVideo(info.playUrl, 9000);
      info.width = probe.width;
      info.height = probe.height;
      info.fps = probe.fps;
      if (probe.size) info.videoSize = probe.size;
      if (!info.duration && probe.duration) info.duration = probe.duration;
      info.qualityLabel = qualityFromDims(probe.width, probe.height, !!data.hdplay);
      info.qShort = probe.height ? shortQuality(probe.width, probe.height) : 'hd';
    } else {
      info.qualityLabel = 'Photo post';
      info.qShort = 'photo';
    }
    setProgress(94, 'Preparing downloads…');
    await sleep(150);
    state.result = info;
    setProgress(100, 'Done — building your result…');
    await waitProgressDone();
    await sleep(240);
    progressWrap.hidden = true;
    renderResults(info);
  } catch (err) {
    stopProgress();
    showError(friendlyError(err));
  } finally {
    setLoading(false);
  }
}

/* ============ downloads ============ */
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function chooseExt(contentType, url, fallback) {
  const t = String(contentType || '').toLowerCase();
  if (t.includes('audio/mpeg') || t.includes('audio/mp3')) return 'mp3';
  if (t.includes('audio/mp4') || t.includes('audio/aac') || t.includes('audio/x-m4a')) return 'm4a';
  if (t.includes('video/mp4')) return 'mp4';
  if (t.includes('image/jpeg')) return 'jpg';
  if (t.includes('image/png')) return 'png';
  if (t.includes('image/webp')) return 'webp';
  const m = String(url || '').split('?')[0].match(/\.(mp3|m4a|aac|ogg|mp4|jpe?g|png|webp)$/i);
  if (m) return m[1].toLowerCase().replace('jpeg', 'jpg');
  return fallback || 'bin';
}

async function fetchWithProgress(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const type = res.headers.get('content-type') || '';
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body || typeof res.body.getReader !== 'function') {
    const blob = await res.blob();
    onProgress(1, blob.size, blob.size);
    return { blob, type };
  }
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0, last = 0;
  while (true) {
    const step = await reader.read();
    if (step.done) break;
    chunks.push(step.value);
    received += step.value.length;
    const now = performance.now();
    if (now - last > 60) {
      last = now;
      onProgress(total ? Math.min(1, received / total) : 0, received, total);
    }
  }
  onProgress(1, received, received);
  return { blob: new Blob(chunks, { type: type || 'application/octet-stream' }), type };
}

function openDownloadFolder() {
  if (!(NATIVE && typeof NATIVE.openFolder === 'function')) {
    showToast('Open folder works in the Android app', 2400);
    return;
  }
  let res = '';
  try { res = String(NATIVE.openFolder() || ''); } catch (e) { res = 'error'; }
  if (res === 'downloads') showToast('Opening Downloads — open ' + DL_FOLDER, 3200);
  else if (res !== 'opened') showToast('No file manager found to open the folder', 2800);
}

function followNativeDownload(ctx) {
  const { btn, row, rowState, sub, bar, pip, origSub, id, nativeName, isImage, expectedSize } = ctx;
  let unknown = 0, lastImageToast = 0;
  const stop = () => clearInterval(timer);
  const finishFail = (msg) => {
    stop();
    btn.disabled = false;
    btn.classList.remove('is-busy');
    btn.removeAttribute('aria-busy');
    if (row) {
      row.classList.remove('is-busy');
      row.classList.remove('is-done');
      if (bar) bar.style.width = '0%';
    } else if (rowState) {
      rowState.classList.remove('is-done');
    }
    if (sub) sub.textContent = origSub;
    showToast(msg || 'Download failed — check your connection and tap again', 3200);
  };
  const timer = setInterval(() => {
    if (!btn.isConnected) { stop(); return; }
    let d;
    try { d = JSON.parse(String(NATIVE.getDownloadStatus(String(id)) || '{}')); }
    catch (e) { d = { status: 'error' }; }
    const st = d && d.status;
    if (st === 'unknown') {
      if (++unknown > 25) finishFail('Download could not start — tap to retry');
      return;
    }
    unknown = 0;
    const bytes = Math.max(0, Number(d.bytes) || 0);
    const total = Math.max(0, Number(d.total) || 0);
    const denom = total > 0 ? total : Math.max(0, Number(expectedSize) || 0);

    if (st === 'pending' || st === 'running' || st === 'paused') {
      let pct = 0;
      if (denom > 0) pct = Math.max(1, Math.min(99, Math.floor(bytes * 100 / denom)));
      else if (bytes > 0) pct = 1;
      const sizeTxt = denom > 0
        ? (bytes > 0 ? fmtBytes(bytes) : '0 KB') + ' / ' + fmtBytes(denom)
        : (bytes > 0 ? fmtBytes(bytes) : '');
      const pctTxt = denom > 0 ? ' ' + Math.max(1, pct) + '%' : '';
      const label = st === 'paused'
        ? 'Paused' + pctTxt + (sizeTxt ? ' · ' + sizeTxt : '')
        : (st === 'pending' && !bytes
            ? 'Loading' + (denom > 0 ? ' 1%' : '…') + ' · starting…'
            : 'Loading' + (pctTxt || '…') + (sizeTxt ? ' · ' + sizeTxt : ''));
      if (denom > 0 && bar) bar.style.width = Math.max(1, pct) + '%';
      if (sub) sub.textContent = label;
      else if (isImage) {
        const now = Date.now();
        if (now - lastImageToast > 650) { lastImageToast = now; showToast(label, 1100); }
      }
      return;
    }

    if (st === 'successful') {
      stop();
      const size = total > 0 ? total : (bytes > 0 ? bytes : denom);
      if (bar) bar.style.width = '100%';
      if (sub) sub.textContent = 'Done 100% · Saved ' + (fmtBytes(size) || 'file');
      if (pip) pip.classList.add('ok');
      if (row) {
        row.classList.remove('is-busy');
        row.classList.add('is-done');
      } else if (rowState) {
        rowState.classList.add('is-done');
      }
      btn.disabled = false;
      btn.classList.remove('is-busy');
      btn.removeAttribute('aria-busy');
      showToast('Done 100% · ' + nativeName + (size ? ' · ' + fmtBytes(size) : '') + ' → Download/' + DL_FOLDER, 3600);
      return;
    }

    finishFail(st === 'failed'
      ? 'Download failed' + (d.reason ? ' (' + d.reason + ')' : '') + ' — tap to retry'
      : 'Download error — tap to retry');
  }, 300);
}

async function handleDownload(btn) {
  const r = state.result;
  if (!r || btn.disabled) return;
  const kind = btn.dataset.kind;
  let url = '', base = '', fallbackExt = 'mp4', expectedSize = 0;
  if (kind === 'video') { url = r.videoUrl; base = DL_BASE; fallbackExt = 'mp4'; expectedSize = r.videoSize || 0; }
  else if (kind === 'sd') { url = r.sdUrl; base = DL_BASE + '_sd'; fallbackExt = 'mp4'; expectedSize = r.sdSize || 0; }
  else if (kind === 'music') { url = r.musicUrl; base = DL_BASE + '_sound'; fallbackExt = 'mp3'; }
  else if (kind === 'image') {
    const i = Number(btn.dataset.index) || 0;
    url = (r.images || [])[i] || '';
    base = DL_BASE + '_photo_' + (i + 1);
    fallbackExt = 'jpg';
  }
  if (!url) { showToast('Nothing to download here'); return; }

  const isImage = kind === 'image';
  const row = isImage ? null : btn.closest('.dl-row');
  const sub = row ? $('.dl-sub', row) : null;
  const origSub = sub ? sub.textContent : '';
  const bar = row ? $('.dl-bar i', row) : null;
  const pip = row ? $('.pip', row) : null;
  const rowState = row || btn.closest('.photo-tile');

  /* native Android build: DownloadManager saves into Download/Fazk-video| checker with live 1-100% progress */
  if (NATIVE) {
    const nativeName = base + '.' + fallbackExt;
    let res;
    try { res = JSON.parse(String(NATIVE.download(url, nativeName) || '{}')); }
    catch (e) { res = { status: 'error' }; }
    const status = res && res.status ? String(res.status) : 'error';
    if (status === 'started' && res.id != null) {
      btn.disabled = true;
      btn.classList.add('is-busy');
      btn.setAttribute('aria-busy', 'true');
      if (row) {
        row.classList.remove('is-done');
        row.classList.add('is-busy');
      } else if (rowState) {
        rowState.classList.remove('is-done');
      }
      if (pip) pip.classList.remove('ok');
      if (bar) bar.style.width = '1%';
      if (sub) sub.textContent = 'Loading 1% · starting…';
      if (isImage) showToast('Loading photo ' + ((Number(btn.dataset.index) || 0) + 1) + '…', 1200);
      followNativeDownload({ btn, row, rowState, sub, bar, pip, origSub, id: res.id, nativeName, isImage, expectedSize });
    } else if (status === 'permission') {
      if (sub) sub.textContent = 'Allow storage access to save…';
      showToast('Allow storage access to save the file', 2800);
    } else {
      showToast('Download failed' + (status && status !== 'error' ? ' (' + status + ')' : '') + ' — try again', 3000);
    }
    return;
  }

  btn.disabled = true;
  btn.classList.add('is-busy');
  btn.setAttribute('aria-busy', 'true');
  if (row) row.classList.add('is-busy');
  if (sub) sub.textContent = 'Starting download…';
  if (isImage) showToast('Downloading photo ' + ((Number(btn.dataset.index) || 0) + 1) + '…', 1400);

  try {
    const out = await fetchWithProgress(url, (p, received, total) => {
      if (!sub) return;
      if (total) {
        sub.textContent = 'Downloading ' + Math.min(100, Math.round(p * 100)) + '%…';
        if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
      } else {
        sub.textContent = 'Downloading…';
      }
    });
    const ext = chooseExt(out.type, url, fallbackExt);
    const filename = base + '.' + ext;
    saveBlob(out.blob, filename);
    btn.disabled = false;
    btn.classList.remove('is-busy');
    btn.removeAttribute('aria-busy');
    if (row) {
      row.classList.remove('is-busy');
      row.classList.add('is-done');
      if (bar) bar.style.width = '100%';
      if (sub) sub.textContent = 'Saved · ' + fmtBytes(out.blob.size);
      if (pip) pip.classList.add('ok');
      setTimeout(() => {
        if (!row.isConnected) return;
        row.classList.remove('is-done');
        if (bar) bar.style.width = '0%';
        if (sub) sub.textContent = origSub;
      }, 4200);
    }
    showToast('Saved ' + filename);
  } catch (err) {
    btn.disabled = false;
    btn.classList.remove('is-busy');
    btn.removeAttribute('aria-busy');
    if (row) {
      row.classList.remove('is-busy');
      if (bar) bar.style.width = '0%';
      if (sub) sub.textContent = origSub;
    }
    showToast('Direct save blocked — opening in a new tab…', 2600);
    setTimeout(() => { try { window.open(url, '_blank', 'noopener'); } catch (e) {} }, 350);
  }
}

/* ============ inline video preview ============ */
function startPreview() {
  const r = state.result;
  const box = $('#previewBox');
  if (!r || !box || !r.videoUrl) return;
  const existing = box.querySelector('video');
  if (existing) {
    try { if (existing.paused) existing.play(); else existing.pause(); } catch (e) {}
    return;
  }
  box.dataset.coverHtml = box.innerHTML;
  box.classList.add('is-playing');
  box.innerHTML =
    '<video src="' + esc(r.videoUrl) + '" poster="' + esc(r.cover) + '" controls autoplay playsinline></video>' +
    '<button class="close-preview" type="button" data-action="close-preview" aria-label="Close preview">' + ic('x', 13, 2.4) + '</button>';
  const v = box.querySelector('video');
  if (v) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
}
function closePreview() {
  const box = $('#previewBox');
  if (!box) return;
  const v = box.querySelector('video');
  if (v) { try { v.pause(); } catch (e) {} }
  if ('coverHtml' in box.dataset) {
    box.innerHTML = box.dataset.coverHtml;
    delete box.dataset.coverHtml;
    box.classList.remove('is-playing');
  }
}

/* ============ events ============ */
form.addEventListener('submit', (e) => {
  e.preventDefault();
  checkLink(linkInput.value);
});

linkInput.addEventListener('input', () => {
  clearBtn.hidden = !linkInput.value;
  if (!errorBox.hidden) hideError();
});

clearBtn.addEventListener('click', () => {
  linkInput.value = '';
  clearBtn.hidden = true;
  hideError();
  linkInput.focus();
});

pasteBtn.addEventListener('click', async () => {
  try {
    let text = '';
    if (NATIVE && typeof NATIVE.readClipboard === 'function') {
      text = NATIVE.readClipboard() || '';
    } else {
      if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('unsupported');
      text = await navigator.clipboard.readText();
    }
    if (text && text.trim()) {
      linkInput.value = text.trim();
      clearBtn.hidden = false;
      hideError();
      showToast('Link pasted — tap Check link', 1800);
    } else {
      showToast('Clipboard is empty');
    }
  } catch (e) {
    linkInput.focus();
    showToast('Long-press the field and paste manually', 2400);
  }
});

demoBtn.addEventListener('click', () => {
  linkInput.value = DEMO_URL;
  clearBtn.hidden = false;
  hideError();
  if (!state.loading) checkLink(DEMO_URL);
});

resultsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || !state.result) return;
  const action = btn.dataset.action;
  if (action === 'preview') startPreview();
  else if (action === 'close-preview') closePreview();
  else if (action === 'dl') handleDownload(btn);
  else if (action === 'open-folder') openDownloadFolder();
});

resultsEl.addEventListener('error', (e) => {
  const t = e.target;
  if (!t || t.tagName !== 'IMG') return;
  t.style.display = 'none';
  const holder = t.closest('.preview, .avatar-wrap, .photo-tile');
  if (holder) holder.classList.add('img-failed');
}, true);

/* ============ PWA service worker ============ */
if (!NATIVE && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

/* ============ init ============ */
clearBtn.hidden = true;
paintProgress();
const openFolderTop = $('#openFolderTop');
if (openFolderTop) {
  openFolderTop.hidden = !(NATIVE && typeof NATIVE.openFolder === 'function');
  openFolderTop.addEventListener('click', openDownloadFolder);
}

})();
