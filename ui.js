/* ============================================================
   TikTok checker fazk — UI helpers & templates
   ============================================================ */

const ICONS = {
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  comment: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
  bookmark: '<path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10Z"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  video: '<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  play: '<path d="M8 5v14l11-7Z" fill="currentColor" stroke="none"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  upload: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>'
};

function ic(name, size = 18, stroke = 2) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const compactFmt = (() => {
  try { return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }); }
  catch (e) { return null; }
})();

function fmtCompact(n) {
  n = Number(n) || 0;
  if (compactFmt) return compactFmt.format(n);
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

function fmtStat(n) {
  n = Math.max(0, Math.round(Number(n) || 0));
  if (n >= 1e9) return fmtCompact(n);
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fmtBytes(b) {
  b = Number(b) || 0;
  if (!b) return '';
  if (b < 1024) return b + ' B';
  const kb = b / 1024;
  if (kb < 1024) return (kb < 10 ? kb.toFixed(1) : Math.round(kb)) + ' KB';
  const mb = kb / 1024;
  if (mb < 1024) return (mb < 10 ? mb.toFixed(2) : mb.toFixed(1)).replace(/\.00$/, '') + ' MB';
  return (mb / 1024).toFixed(2) + ' GB';
}

function mmss(sec) {
  sec = Math.max(0, Math.round(Number(sec) || 0));
  if (!sec) return '0:00';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0');
}

function formatDate(unixSec) {
  const t = Number(unixSec) || 0;
  if (!t) return '';
  try {
    return new Date(t * 1000).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch (e) { return ''; }
}

/* ---------- categories ---------- */
const CATEGORY_RULES = [
  { name: 'Game', emoji: '🎮', re: /\b(games?|gaming|gameplay|gamer|minecraft|roblox|fortnite|pubg|freefire|free fire|valorant|gta|fps|esports|speedrun|genshin|brawl|clash)\b/i },
  { name: 'Design', emoji: '🎨', re: /\b(design|designer|graphic|ui|ux|poster|typography|branding|logo|figma|photoshop|illustrator|canva|blender|render)\b/i },
  { name: 'Drawing', emoji: '✏️', re: /\b(draw|drawing|sketch|sketching|illustration|art|artist|painting|paint|watercolor|doodle|portrait)\b/i },
  { name: 'Cartoon', emoji: '🧸', re: /\b(cartoon|animation|animated|comic|chibi|toon)\b/i },
  { name: 'Anime', emoji: '⛩️', re: /\b(anime|manga|otaku|waifu|naruto|onepiece|one piece|jujutsu|demonslayer|aot)\b/i },
  { name: 'Music', emoji: '🎵', re: /\b(music|song|songs|sing|singing|singer|cover|remix|beat|dj|rap|guitar|piano|karaoke|soundtrack|melody|lyrics)\b/i },
  { name: 'Dance', emoji: '💃', re: /\b(dance|dancing|choreography|dancer|trend|challenge)\b/i },
  { name: 'Comedy', emoji: '😂', re: /\b(comedy|funny|meme|memes|joke|jokes|prank|humor|humour|standup|skit|lol)\b/i },
  { name: 'Food', emoji: '🍜', re: /\b(food|recipe|recipes|cooking|cook|baking|bake|dessert|foodie|snack|yummy|delicious|kitchen)\b/i },
  { name: 'Sports', emoji: '⚽', re: /\b(sport|sports|football|soccer|basketball|tennis|boxing|cricket|workout|fitness|training|nba|fifa)\b/i },
  { name: 'Tech', emoji: '💻', re: /\b(tech|technology|phone|iphone|android|gadget|ai|coding|code|programming|software|unboxing|review|setup|computer)\b/i },
  { name: 'Education', emoji: '📚', re: /\b(learn|learning|education|educational|study|studytips|tutorial|howto|facts|science|history|math|lesson|english)\b/i },
  { name: 'Travel', emoji: '✈️', re: /\b(travel|traveling|travelling|trip|journey|adventure|beach|explore|wanderlust|vacation|roadtrip)\b/i },
  { name: 'Fashion', emoji: '👗', re: /\b(fashion|outfit|outfits|style|styling|ootd|clothes|clothing|haul|streetwear|dress)\b/i },
  { name: 'Beauty', emoji: '💄', re: /\b(beauty|makeup|skincare|cosmetic|hair|hairstyle|nails|grwm)\b/i },
  { name: 'Pets', emoji: '🐾', re: /\b(pet|pets|dog|dogs|cat|cats|puppy|kitten|animal|animals|bird|fish|paw)\b/i },
  { name: 'Nature', emoji: '🌿', re: /\b(nature|sunset|sunrise|ocean|sea|mountain|forest|weather|rain|sky|stars|landscape|flowers?)\b/i },
  { name: 'DIY', emoji: '🛠️', re: /\b(diy|craft|crafts|handmade|lifehack|life hacks|hack|hacks|repair)\b/i },
  { name: 'Cars', emoji: '🏎️', re: /\b(car|cars|supercar|bmw|mercedes|audi|ferrari|lamborghini|jdm|drift|racing|motorcycle)\b/i },
  { name: 'ASMR', emoji: '🎧', re: /\b(asmr|relax|relaxing|satisfying|satisfy|sleep)\b/i }
];

function detectCategories(title, hashtags) {
  const hay = ((title || '') + ' ' + (hashtags || []).join(' ')).toLowerCase();
  const found = [];
  for (const rule of CATEGORY_RULES) {
    if (rule.re.test(hay)) found.push({ name: rule.name, emoji: rule.emoji });
    if (found.length >= 4) break;
  }
  if (!found.length) found.push({ name: 'Entertainment', emoji: '🎬' });
  return found;
}

/* ---------- region ---------- */
function regionInfo(code) {
  if (!code) return { flag: '🌐', name: 'Unknown region', code: '' };
  const cc = String(code).trim().toUpperCase();
  if (cc.length !== 2) return { flag: '🌐', name: String(code), code: '' };
  const flag = cc.replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0)));
  let name = cc;
  try {
    const dn = new Intl.DisplayNames(['en'], { type: 'region' });
    name = dn.of(cc) || cc;
  } catch (e) {}
  return { flag, name, code: cc };
}

/* ---------- quality helpers (portrait-aware: uses the short side) ---------- */
function qualityFromDims(w, h, hasHd) {
  w = Number(w) || 0; h = Number(h) || 0;
  const p = (w && h) ? Math.min(w, h) : (h || w || 0);
  if (!p) return hasHd ? 'HD' : 'SD';
  if (p >= 2160) return '4K · Ultra HD';
  if (p >= 1440) return '2K · QHD';
  if (p >= 1080) return '1080p · Full HD';
  if (p >= 720) return '720p · HD';
  if (p >= 480) return '480p · SD';
  return p + 'p';
}

function shortQuality(w, h) {
  w = Number(w) || 0; h = Number(h) || 0;
  const p = (w && h) ? Math.min(w, h) : (h || w || 0);
  if (!p) return 'hd';
  if (p >= 2160) return '4k';
  if (p >= 1440) return '2k';
  if (p >= 1080) return '1080p';
  if (p >= 720) return '720p';
  if (p >= 480) return '480p';
  return p + 'p';
}

/* ---------- result template ---------- */
function buildResultHtml(r) {
  const region = regionInfo(r.region);
  const durStr = mmss(r.duration);
  const posted = formatDate(r.createTime);
  const qualityStr = r.isPhoto ? 'Photo post' : r.qualityLabel;
  const fpsStr = r.isPhoto ? '—' : (r.fps ? r.fps + ' fps' : '—');
  const fpsNote = (!r.isPhoto && r.fps) ? 'from file' : '';
  const profileUrl = r.handle ? 'https://www.tiktok.com/@' + encodeURIComponent(r.handle) : r.pageUrl;
  const coverImg = r.cover
    ? `<img src="${esc(r.cover)}" alt="Video cover" referrerpolicy="no-referrer" decoding="async">`
    : '';
  const playBtn = (!r.isPhoto && r.videoUrl)
    ? `<button class="play-btn" type="button" data-action="preview" aria-label="Play preview">${ic('play', 19)}</button>`
    : '';
  const durBadge = durStr !== '0:00' ? `<span class="dur-badge">${esc(durStr)}</span>` : '';

  // ---- card 1: preview
  const cardPreview = `
  <article class="glass card preview-card reveal" style="--d:60ms">
    <div class="preview" id="previewBox">
      ${coverImg}${playBtn}${durBadge}
    </div>
    <div class="preview-meta">
      <span class="type-chip"><i></i>${r.isPhoto ? 'TikTok photo post' : 'TikTok video'}</span>
      <h2 class="caption">${esc(r.title)}</h2>
      <div class="preview-chips">
        ${durStr !== '0:00' ? `<span class="mini-chip">${ic('clock', 12)}${esc(durStr)}</span>` : ''}
        ${posted ? `<span class="mini-chip">${ic('calendar', 12)}${esc(posted)}</span>` : ''}
        <a class="mini-chip" href="${esc(r.pageUrl)}" target="_blank" rel="noopener">Open on TikTok ${ic('external', 12)}</a>
      </div>
    </div>
  </article>`;

  // ---- card 2: creator
  const cardCreator = `
  <article class="glass card creator-card reveal" style="--d:120ms">
    <div class="card-head"><span class="eyebrow">Name creator</span><span class="eyebrow-sub">who made the video</span></div>
    <div class="creator-row">
      <div class="avatar-wrap">
        ${r.avatar ? `<img class="avatar" src="${esc(r.avatar)}" alt="${esc(r.nickname)}" referrerpolicy="no-referrer" decoding="async">` : `<span class="avatar"></span>`}
      </div>
      <div class="creator-info">
        <div class="creator-name">${esc(r.nickname)}</div>
        <div class="creator-sub">
          <a href="${esc(profileUrl)}" target="_blank" rel="noopener">@${esc(r.handle || 'unknown')}</a>
          ${r.stats.likes ? `<span>·</span><span><span class="heart">♥</span> ${esc(fmtCompact(r.stats.likes))} likes</span>` : ''}
        </div>
      </div>
      <a class="ghost-btn" href="${esc(profileUrl)}" target="_blank" rel="noopener">Browse ${ic('external', 13)}</a>
    </div>
  </article>`;

  // ---- card 3: statistics
  const s = r.stats;
  const tile = (label, key, icon, cls) => `
      <div class="stat-tile">
        <span class="stat-ico ${cls}">${ic(icon, 17)}</span>
        <div>
          <div class="stat-value" data-count="${s[key]}">${fmtStat(s[key])}</div>
          <div class="stat-label">${label}</div>
        </div>
      </div>`;
  const cardStats = `
  <article class="glass card stats-card reveal" style="--d:180ms">
    <div class="card-head"><span class="eyebrow">Statistics</span><span class="eyebrow-sub">public counters</span></div>
    <div class="stat-feature">
      <span class="stat-ico ico-cyan">${ic('eye', 21)}</span>
      <div>
        <div class="stat-value" data-count="${s.views}">${fmtStat(s.views)}</div>
        <div class="stat-label">Views</div>
      </div>
    </div>
    <div class="stat-grid">
      ${tile('Shared', 'shares', 'share', 'ico-violet')}
      ${tile('Comments', 'comments', 'comment', 'ico-amber')}
      ${tile('Favorites', 'favorites', 'bookmark', 'ico-pink')}
      ${tile('Downloads', 'downloads', 'download', 'ico-green')}
    </div>
  </article>`;

  // ---- card 4: details
  const cardDetails = `
  <article class="glass card details-card reveal" style="--d:240ms">
    <div class="card-head"><span class="eyebrow">Details</span><span class="eyebrow-sub">about this post</span></div>
    <div class="detail-list">
      <div class="detail-row">
        <span class="detail-ico">${ic('globe', 16)}</span>
        <span class="detail-label">Region</span>
        <span class="detail-val"><span class="flag">${region.flag}</span> ${esc(region.name)}${region.code ? `<span class="val-code">${esc(region.code)}</span>` : ''}</span>
      </div>
      <div class="detail-row">
        <span class="detail-ico">${ic('user', 16)}</span>
        <span class="detail-label">Uploaded by</span>
        <span class="detail-val">
          <a class="inline-link" href="${esc(profileUrl)}" target="_blank" rel="noopener">@${esc(r.handle || 'unknown')}
            <span class="browse">browse ${ic('external', 11)}</span>
          </a>
        </span>
      </div>
      <div class="detail-row">
        <span class="detail-ico">${ic('monitor', 16)}</span>
        <span class="detail-label">Quality</span>
        <span class="detail-val"><span class="val-badge">${esc(qualityStr)}</span>${!r.isPhoto && r.height ? `<span class="val-code">${r.width}×${r.height}</span>` : ''}</span>
      </div>
      <div class="detail-row">
        <span class="detail-ico">${ic('gauge', 16)}</span>
        <span class="detail-label">Frame rate</span>
        <span class="detail-val">${esc(fpsStr)}${fpsNote ? `<span class="note">${esc(fpsNote)}</span>` : ''}</span>
      </div>
      <div class="detail-row">
        <span class="detail-ico">${ic('clock', 16)}</span>
        <span class="detail-label">Duration</span>
        <span class="detail-val">${esc(durStr)}</span>
      </div>
      ${posted ? `<div class="detail-row">
        <span class="detail-ico">${ic('calendar', 16)}</span>
        <span class="detail-label">Posted</span>
        <span class="detail-val">${esc(posted)}</span>
      </div>` : ''}
    </div>
  </article>`;

  // ---- card 5: categories
  const catChips = r.categories.map((c, i) =>
    `<span class="cat-chip${i === 0 ? ' primary' : ''}"><span class="emoji">${c.emoji}</span>${esc(c.name)}</span>`).join('');
  const tagChips = r.hashtags.map(t => `<span class="tag-chip">#${esc(t)}</span>`).join('');
  const cardCats = `
  <article class="glass card cat-card reveal" style="--d:300ms">
    <div class="card-head"><span class="eyebrow">Categories</span><span class="eyebrow-sub">type of video</span></div>
    <div class="chips">${catChips}</div>
    ${tagChips ? `<div class="tags-label">From the caption</div><div class="chips">${tagChips}</div>` : ''}
  </article>`;

  // ---- card 6: download
  let photoGrid = '';
  let dlRows = '';
  if (r.isPhoto && r.images.length) {
    photoGrid = `<div class="photo-grid">${r.images.slice(0, 9).map((u, i) => `
      <div class="photo-tile">
        <img src="${esc(u)}" alt="Photo ${i + 1}" referrerpolicy="no-referrer" loading="lazy" decoding="async">
        <button class="photo-dl" type="button" data-action="dl" data-kind="image" data-index="${i}" aria-label="Download photo ${i + 1}">${ic('download', 14)}</button>
      </div>`).join('')}</div>`;
  }
  const dlRow = (opts) => `
      <div class="dl-row${opts.done ? ' is-done-init' : ''}">
        <span class="pip${opts.pipOk ? ' ok' : ''}"${opts.pipOk ? ' data-default="ok"' : ''}>${ic('check', 12, 3.2)}</span>
        <span class="dl-ico">${ic(opts.icon, 17)}</span>
        <div class="dl-info">
          <div class="dl-title">${esc(opts.title)}</div>
          <div class="dl-sub">${esc(opts.sub)}</div>
        </div>
        <button class="dl-btn" type="button" data-action="dl" data-kind="${opts.kind}"${opts.index != null ? ` data-index="${opts.index}"` : ''} aria-label="Download ${esc(opts.aria || opts.title)}">
          <span class="dl-arrow">${ic('download', 18)}</span>
          <span class="stop-ico" aria-hidden="true"></span>
        </button>
        <span class="dl-bar" aria-hidden="true"><i></i></span>
      </div>`;
  if (!r.isPhoto) {
    if (r.videoUrl) {
      const subParts = [r.qualityLabel, 'MP4'];
      if (r.videoSize) subParts.push(fmtBytes(r.videoSize));
      dlRows += dlRow({ kind: 'video', title: 'Video', sub: subParts.filter(Boolean).join(' · '), icon: 'video', pipOk: true });
    }
    if (r.sdUrl) {
      const sdHeight = r.sdHeight || 0;
      const sdLabel = sdHeight ? shortQuality(0, sdHeight) : '720p';
      const subParts = [sdLabel, 'MP4'];
      if (r.sdSize) subParts.push(fmtBytes(r.sdSize));
      dlRows += dlRow({ kind: 'sd', title: 'Video · standard', sub: subParts.join(' · '), icon: 'video', aria: 'standard video' });
    }
    if (r.musicUrl) {
      const mSub = [r.musicTitle, r.musicDuration ? mmss(r.musicDuration) : ''].filter(Boolean).join(' · ');
      dlRows += dlRow({ kind: 'music', title: 'Music', sub: mSub, icon: 'music' });
    }
  } else if (r.musicUrl) {
    const mSub = [r.musicTitle, r.musicDuration ? mmss(r.musicDuration) : ''].filter(Boolean).join(' · ');
    dlRows += dlRow({ kind: 'music', title: 'Music', sub: mSub, icon: 'music' });
  }
  const canOpenFolder = !!(window.AndroidApp && typeof window.AndroidApp.openFolder === 'function');
  const folderName = window.__FAZK_DL_FOLDER || 'Fazk-video| checker';
  const folderBar = canOpenFolder ? `
    <div class="dl-folder">
      <span class="dl-folder-ico">${ic('folder', 17)}</span>
      <div class="dl-folder-info">
        <span class="dl-folder-label">Save location</span>
        <span class="dl-folder-path">Download/${esc(folderName)}</span>
      </div>
      <button class="folder-btn" type="button" data-action="open-folder" aria-label="Open download folder">${ic('folder', 13)} Open folder</button>
    </div>` : '';
  const cardDownload = `
  <article class="glass card dl-card reveal" style="--d:360ms">
    <div class="card-head"><span class="eyebrow">Download</span><span class="eyebrow-sub">${r.isPhoto ? 'photos · music' : 'video · music'}</span></div>
    ${folderBar}
    ${photoGrid}
    <div class="dl-list">${dlRows || '<div class="dl-sub">No downloadable media found for this post.</div>'}</div>
    <div class="size-guide">
      <span>720p · 60 ≈ 10 MB</span>
      <span>1080p · 60 ≈ 30 MB</span>
      <span>2K · 60 ≈ 50 MB</span>
      <span>4K · 60 ≈ 120 MB</span>
      <div class="size-note">Guide is for a full 60 fps clip — actual size is shown on each row.</div>
    </div>
  </article>`;

  return cardPreview + cardCreator + cardStats + cardDetails + cardCats + cardDownload;
}
