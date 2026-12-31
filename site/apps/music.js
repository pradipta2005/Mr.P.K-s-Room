// PK XP: "My Music" — Compact Windows XP × YouTube Music audio-first player.
// Features:
//  - Persistent single YouTube IFrame API (YT.Player) instance for instant track switching
//  - Interactive live seekable timeline / progress bar synced every 250ms
//  - Buffering indicator on Play button, auto-advance on end, onError toast with YT Music fallback
//  - Nested folders: All Songs, Bengali (Rabindra Sangeet / Others), Hindi, English
import { spriteURL } from '../lib/icons.js';

const ytWatchUrl = (id) => (id ? `https://music.youtube.com/watch?v=${encodeURIComponent(id)}` : 'https://music.youtube.com/');
const ytThumbUrl = (id) => (id ? `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg` : '');

const fmtSec = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const fmtMs = (ms) => fmtSec((ms || 0) / 1000);

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return el;
};

const ICON = {
  folder: '<svg viewBox="0 0 16 16" width="14" height="14"><path d="M1.5 3h4.5l1.3 1.6H14.5v8.9h-13z" fill="#f7c852" stroke="#a67c1f" stroke-width="1"/></svg>',
  music: '<svg viewBox="0 0 16 16" width="14" height="14"><path d="M11.5 2.5v8.2a2.2 2.2 0 1 1-1.2-1.9V4.8l-5 1.1v6a2.2 2.2 0 1 1-1.2-1.9V4.8z" fill="#2f6fd6"/></svg>',
  musicLg: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M17 3.5v12.2a3.3 3.3 0 1 1-1.8-2.9V7l-7.2 1.6v8.8a3.3 3.3 0 1 1-1.8-2.9V6.8z" fill="#4f7fd9"/></svg>',
  prev: '<svg viewBox="0 0 16 16" width="14" height="14"><rect x="2.5" y="3" width="2" height="10" fill="currentColor"/><path d="M13 3L5.5 8 13 13z" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M4.5 2.8L13.2 8l-8.7 5.2z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 16 16" width="16" height="16"><rect x="4" y="3" width="3" height="10" rx=".6" fill="currentColor"/><rect x="9" y="3" width="3" height="10" rx=".6" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 16 16" width="14" height="14"><rect x="11.5" y="3" width="2" height="10" fill="currentColor"/><path d="M3 3l7.5 5L3 13z" fill="currentColor"/></svg>',
  shuffle: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 4h3l6 8h3M2 12h3l2-2.7M9.6 6.2L11 4h3"/><path d="M12.5 2.5L14 4l-1.5 1.5M12.5 10.5L14 12l-1.5 1.5"/></svg>',
  ext: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9 3h4v4M13 3L7 9M12 9.5V13H3V4h3.5"/></svg>',
};

// Load YouTube IFrame API exactly once across the page
let ytApiP = null;
function loadYTApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiP) return ytApiP;
  ytApiP = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev();
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  });
  return ytApiP;
}

function matchesFolder(t, folderId) {
  if (!folderId || folderId === 'all') return true;
  if (folderId.includes('/')) {
    const [f, sf] = folderId.split('/');
    return t.folder === f && t.subfolder === sf;
  }
  return t.folder === folderId;
}

function makeThumb(youtubeId, cls) {
  const wrap = h('span', { class: cls + ' mu-thumb-fallback' });
  const fallback = () => { wrap.textContent = ''; wrap.innerHTML = ICON.musicLg; };
  if (youtubeId) {
    const img = h('img', { src: ytThumbUrl(youtubeId), alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
    img.addEventListener('error', fallback, { once: true });
    wrap.append(img);
  } else {
    fallback();
  }
  return wrap;
}

export default {
  id: 'music',
  title: "PK's Late-Night Desk",
  icon: 'music',
  size: [820, 560],
  minSize: [420, 320],
  single: true,
  resizable: true,
  mount(root, ctx) {
    root.className = 'app-music mu-compact-ui';
    let cssLink = document.querySelector('link[data-pk-music-css]');
    if (!cssLink) {
      cssLink = h('link', { rel: 'stylesheet', href: new URL('./music.css', import.meta.url).href, 'data-pk-music-css': '1' });
      document.head.appendChild(cssLink);
    }

    const st = {
      name: "PK's Late-Night Desk",
      owner: 'Pradipta Khan',
      tracks: [],
      folder: 'all',
      query: '',
      curIndex: -1,
      loaded: false,
      playing: false,
      buffering: false,
      duration: 0,
      elapsed: 0,
      dragging: false,
    };

    let player = null;
    let playerReady = false;
    let pendingLoad = null;   // { id, autoplay }
    let pollTimer = 0;
    let toastTimer = 0;
    let skipTimer = 0;
    let consecFails = 0;
    let usingLocal = false;
    const localAudioEl = h('audio', { preload: 'auto', hidden: true });

    const addrTxt = h('span', { class: 'mu-addr-txt', text: "My Music › PK's Late-Night Desk › All Songs" });
    const findInput = h('input', { class: 'mu-find', type: 'search', placeholder: 'Search songs or artists…', 'aria-label': 'Search songs' });
    const findCount = h('span', { class: 'mu-findcount', text: '' });

    const folderList = h('div', { class: 'mu-pbox-b mu-folders', role: 'tree', 'aria-label': 'Music folders' });
    const detailsBox = h('div', { class: 'mu-pbox-b mu-details' });

    const headName = h('h1', { class: 'mu-name', text: "PK's Late-Night Desk" });
    const headMeta = h('span', { class: 'mu-count', text: '' });
    const listenBtn = h('a', {
      class: 'xp-btn mu-listen mu-yt-link',
      href: 'https://music.youtube.com/',
      target: '_blank',
      rel: 'noopener noreferrer',
      title: 'Open the current track on YouTube Music',
    }, h('span', { html: ICON.ext }), 'Listen on YouTube Music');

    const listEl = h('div', { class: 'mu-listwrap xp-scroll', role: 'listbox', 'aria-label': 'Songs', tabindex: '0' });
    const emptyEl = h('div', { class: 'mu-empty', hidden: true, text: 'No matching tracks in this folder.' });
    const toastEl = h('div', { class: 'mu-toast', role: 'status', hidden: true });

    // Real on-screen YT.Player docked neatly at bottom of the left sidebar (never 1x1/offscreen, which Chrome/YouTube block)
    const playerHostId = 'pk-yt-player-' + Math.random().toString(36).slice(2, 8);
    const errOverlay = h('div', { class: 'mu-err-overlay', hidden: true });
    const audioWrap = h('div', { class: 'mu-pbox mu-player-box' },
      h('div', { class: 'mu-pbox-h', text: 'Player' }),
      h('div', { class: 'mu-pbox-b mu-player-body' },
        h('div', { class: 'mu-audio-engine' },
          h('div', { id: playerHostId }),
          errOverlay)));

    // Live interactive seek bar
    const timeElapsed = h('span', { class: 'mu-tl-time', text: '0:00' });
    const timeTotal = h('span', { class: 'mu-tl-time mu-tl-dur', text: '0:00' });
    const seekInput = h('input', {
      class: 'mu-seek-range',
      type: 'range',
      min: '0',
      max: '100',
      step: '0.1',
      value: '0',
      'aria-label': 'Seek track position',
    });
    const seekRow = h('div', { class: 'mu-seekbar-row' }, timeElapsed, seekInput, timeTotal);

    const nowArt = h('div', { class: 'mu-now-art no-art', html: ICON.music });
    const nowTitle = h('div', { class: 'mu-now-title', text: "PK's Late-Night Desk" });
    const nowArtist = h('div', { class: 'mu-now-artist', text: 'Pick any song to play' });
    const nowTime = h('div', { class: 'mu-time', text: '' });

    const btnPrev = h('button', { class: 'mu-tbtn', type: 'button', title: 'Previous track', 'aria-label': 'Previous', html: ICON.prev, onclick: () => step(-1) });
    const btnPlay = h('button', { class: 'mu-tbtn mu-play', type: 'button', title: 'Play / Pause', 'aria-label': 'Play', html: ICON.play, onclick: () => togglePlay() });
    const btnNext = h('button', { class: 'mu-tbtn', type: 'button', title: 'Next track', 'aria-label': 'Next', html: ICON.next, onclick: () => step(1) });
    const btnShuffle = h('button', { class: 'mu-tbtn', type: 'button', title: 'Shuffle a random song', 'aria-label': 'Shuffle', html: ICON.shuffle, onclick: () => playRandom() });

    const headIcon = h('img', { class: 'mu-sprite', src: spriteURL('music', 2), alt: '', width: 22, height: 22 });

    root.append(
      localAudioEl,
      h('div', { class: 'mu-address' },
        h('span', { class: 'mu-addr-lbl', text: 'Address' }),
        h('div', { class: 'mu-addr-box' },
          h('span', { class: 'mu-addr-ico', html: ICON.music }),
          addrTxt)),
      h('div', { class: 'mu-findbar' },
        h('label', {}, 'Search:', findInput),
        findCount),
      h('div', { class: 'mu-main' },
        h('aside', { class: 'mu-pane xp-scroll' },
          h('div', { class: 'mu-pbox' },
            h('div', { class: 'mu-pbox-h', text: 'Folders' }),
            folderList),
          h('div', { class: 'mu-pbox' },
            h('div', { class: 'mu-pbox-h', text: 'Details' }),
            detailsBox),
          audioWrap),
        h('section', { class: 'mu-content' },
          h('header', { class: 'mu-head mu-head-compact' },
            h('div', { class: 'mu-cover mu-cover-sm no-art' }, headIcon),
            h('div', { class: 'mu-head-txt' },
              headName,
              h('div', { class: 'mu-meta' }, h('span', { class: 'mu-owner', text: 'Pradipta Khan' }), headMeta)),
            listenBtn),
          listEl,
          toastEl,
          h('footer', { class: 'mu-transport' },
            seekRow,
            h('div', { class: 'mu-tp-row' },
              h('div', { class: 'mu-now' },
                nowArt,
                h('div', { class: 'mu-now-txt' }, nowTitle, nowArtist)),
              h('div', { class: 'mu-ctrls' }, btnPrev, btnPlay, btnNext, btnShuffle),
              nowTime)))));

    function showToast(msg, linkUrl, linkLabel) {
      clearTimeout(toastTimer);
      toastEl.textContent = '';
      toastEl.append(h('span', { text: msg }));
      if (linkUrl) {
        toastEl.append(
          document.createTextNode(' '),
          h('a', { href: linkUrl, target: '_blank', rel: 'noopener noreferrer', text: linkLabel || 'Play on YouTube Music ↗' }));
      }
      toastEl.hidden = false;
      toastTimer = setTimeout(() => { toastEl.hidden = true; }, 7000);
    }

    function updateSeekUI(cur, dur) {
      const safeDur = Math.max(0, Number.isFinite(dur) ? dur : 0);
      const safeCur = Math.max(0, Math.min(safeDur || 0, Number.isFinite(cur) ? cur : 0));
      const pct = safeDur > 0 ? (safeCur / safeDur) * 100 : 0;
      seekInput.max = String(safeDur > 0 ? safeDur : 100);
      seekInput.value = String(safeCur);
      seekInput.style.setProperty('--pct', `${pct.toFixed(2)}%`);
      timeElapsed.textContent = fmtSec(safeCur);
      timeTotal.textContent = fmtSec(safeDur);
    }

    function resetTimeline(tr) {
      st.elapsed = 0;
      st.duration = tr && tr.ms ? tr.ms / 1000 : 0;
      updateSeekUI(0, st.duration);
    }

    function startPolling() {
      if (pollTimer) return;
      pollTimer = setInterval(() => {
        if (st.dragging) return;
        try {
          let cur = 0, dur = 0;
          if (usingLocal) {
            cur = localAudioEl.currentTime || 0;
            dur = Number.isFinite(localAudioEl.duration) ? localAudioEl.duration : 0;
          } else if (player && playerReady) {
            cur = player.getCurrentTime ? player.getCurrentTime() : 0;
            dur = player.getDuration ? player.getDuration() : 0;
          } else {
            return;
          }
          if (dur > 0) st.duration = dur;
          st.elapsed = cur || 0;
          updateSeekUI(st.elapsed, st.duration);
        } catch (_) { /* ignore transient API state */ }
      }, 250);
    }

    function stopPolling() {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
    }

    function initPlayer() {
      loadYTApi().then((YT) => {
        if (!alive) return;
        const host = document.getElementById(playerHostId);
        if (!host) return;
        player = new YT.Player(playerHostId, {
          height: '112',
          width: '200',
          host: 'https://www.youtube.com',
          playerVars: {
            autoplay: 0,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady() {
              playerReady = true;
              if (pendingLoad) {
                const { id, autoplay } = pendingLoad;
                pendingLoad = null;
                if (autoplay) player.loadVideoById(id);
                else player.cueVideoById(id);
              }
            },
            onStateChange(ev) {
              if (!alive) return;
              const S = YT.PlayerState;
              if (ev.data === S.PLAYING) {
                st.playing = true;
                st.buffering = false;
                consecFails = 0;
                root.classList.add('is-playing');
                root.classList.remove('is-buffering');
                try {
                  const d = player.getDuration();
                  if (d > 0) st.duration = d;
                } catch (_) { /* ignore */ }
                startPolling();
              } else if (ev.data === S.BUFFERING) {
                st.buffering = true;
                root.classList.add('is-buffering');
              } else if (ev.data === S.PAUSED) {
                st.playing = false;
                st.buffering = false;
                root.classList.remove('is-playing', 'is-buffering');
                stopPolling();
              } else if (ev.data === S.ENDED) {
                st.playing = false;
                st.buffering = false;
                root.classList.remove('is-playing', 'is-buffering');
                stopPolling();
                step(1);
              }
              renderRows();
              renderDetails();
            },
            onError(ev) {
              const code = ev && ev.data;
              if (usingLocal) return;
              clearTimeout(skipTimer);
              const tr = st.tracks[st.curIndex];
              console.error(`[PK XP Music] YT onError code=${code} videoId=${tr ? tr.youtubeId : ''} title="${tr ? tr.title : 'unknown'}"`);
              st.playing = false;
              st.buffering = false;
              root.classList.remove('is-playing', 'is-buffering');
              stopPolling();
              renderRows();
              renderDetails();
              if (tr) {
                const url = tr.url || ytWatchUrl(tr.youtubeId);
                errOverlay.textContent = '';
                errOverlay.append(
                  h('span', { class: 'mu-err-lbl', text: `Embed blocked (${code})` }),
                  h('a', { class: 'mu-err-btn', href: url, target: '_blank', rel: 'noopener noreferrer', text: 'Open in YT Music ↗' }));
                errOverlay.hidden = false;
                const willSkip = st.tracks.length > 1 && consecFails + 1 < st.tracks.length;
                if (willSkip) {
                  consecFails++;
                  showToast(`"${tr.title}" blocked (${code}) — skipping to next playable track…`, url, 'Play on YouTube Music ↗');
                  skipTimer = setTimeout(() => step(1), 2200);
                } else {
                  showToast(`"${tr.title}" is restricted from embedded playback (error ${code}).`, url, 'Play on YouTube Music ↗');
                }
              }
            },
          },
        });
      }).catch(() => {
        showToast('Could not load YouTube player API. Use Listen on YouTube Music.');
      });
    }

    function visibleTracks() {
      const q = st.query.trim().toLowerCase();
      return st.tracks
        .map((t, idx) => ({ t, idx }))
        .filter(({ t }) => matchesFolder(t, st.folder))
        .filter(({ t }) => !q || `${t.title} ${t.artists} ${t.category || ''}`.toLowerCase().includes(q));
    }

    function folderCount(id) {
      return st.tracks.filter((t) => matchesFolder(t, id)).length;
    }

    function renderFolders() {
      folderList.textContent = '';
      const addItem = (id, label, nested = false) => {
        const b = h('button', {
          class: 'mu-plink' + (st.folder === id ? ' on' : '') + (nested ? ' mu-sub' : ''),
          type: 'button',
          role: 'treeitem',
          'aria-selected': String(st.folder === id),
          onclick: () => {
            st.folder = id;
            listEl.scrollTop = 0;
            renderAll();
          },
        }, h('span', { html: id === 'all' ? ICON.music : ICON.folder }), h('span', { text: `${label} (${folderCount(id)})` }));
        folderList.append(b);
      };
      addItem('all', 'All Songs', false);
      addItem('Bengali', 'Bengali', false);
      addItem('Bengali/Rabindra Sangeet', 'Rabindra Sangeet', true);
      addItem('Bengali/Others', 'Others', true);
      addItem('Hindi', 'Hindi', false);
      addItem('English', 'English', false);
    }

    function renderRows() {
      const list = visibleTracks();
      listEl.textContent = '';
      const fLabel = st.folder === 'all' ? 'All Songs' : st.folder.replace('/', ' › ');
      addrTxt.textContent = `My Music › ${st.name} › ${fLabel}`;
      findCount.textContent = st.query.trim() ? `${list.length} found` : `${list.length} songs`;

      if (!list.length) {
        emptyEl.hidden = !st.loaded;
        listEl.append(emptyEl);
        return;
      }

      const ul = h('div', { class: 'mu-songlist' });
      list.forEach(({ t, idx }, pos) => {
        const isCur = idx === st.curIndex;
        const row = h('div', {
          class: 'mu-songrow' + (isCur ? ' cur' : '') + (isCur && st.playing ? ' is-playing' : ''),
          role: 'option',
          'aria-selected': String(isCur),
          title: `Play "${t.title}"`,
          onclick: () => playIndex(idx, true),
        },
        h('span', { class: 'mu-sr-num' },
          h('span', { class: 'n', text: String(pos + 1) }),
          h('span', { class: 'eq', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))),
        makeThumb(t.youtubeId, 'mu-sr-thumb'),
        h('div', { class: 'mu-sr-info' },
          h('div', { class: 'mu-sr-title', text: t.title }),
          h('div', { class: 'mu-sr-sub', text: `${t.artists || ''}${t.category ? ' · ' + t.category : ''}`.replace(/^ · /, '') })),
        h('span', { class: 'mu-sr-dur', text: fmtMs(t.ms) }),
        h('a', {
          class: 'mu-rowlink',
          href: t.url || ytWatchUrl(t.youtubeId),
          target: '_blank',
          rel: 'noopener noreferrer',
          title: 'Open on YouTube Music',
          html: ICON.ext,
          onclick: (ev) => ev.stopPropagation(),
        }));
        ul.append(row);
      });
      listEl.append(ul);
    }

    function renderDetails() {
      const total = st.tracks.reduce((a, t) => a + (t.ms || 0), 0);
      headName.textContent = st.name;
      headMeta.textContent = st.tracks.length ? `${st.tracks.length} songs · ${Math.round(total / 60000)} min` : '';
      nowTime.textContent = st.curIndex >= 0 ? `${st.curIndex + 1} / ${st.tracks.length}` : `${st.tracks.length} songs`;
      btnPlay.innerHTML = st.playing ? ICON.pause : ICON.play;
      btnPlay.classList.toggle('is-buffering', st.buffering);
      btnPlay.title = st.buffering ? 'Loading…' : (st.playing ? 'Pause' : 'Play');
      btnPlay.setAttribute('aria-label', btnPlay.title);
      detailsBox.textContent = '';
      detailsBox.append(
        h('b', { text: st.name }),
        h('div', { text: `Curated by ${st.owner}` }),
        h('div', { text: 'Bengali: 14 · Hindi: 5 · English: 3' }),
        h('div', { text: 'Audio via YouTube Music' }));
    }

    function renderAll() {
      renderFolders();
      renderRows();
      renderDetails();
    }

    function updateNowArt(tr) {
      nowArt.textContent = '';
      if (tr && tr.youtubeId) {
        const img = h('img', { src: ytThumbUrl(tr.youtubeId), alt: '', decoding: 'async', referrerpolicy: 'no-referrer' });
        img.addEventListener('error', () => { nowArt.textContent = ''; nowArt.innerHTML = ICON.music; nowArt.classList.add('no-art'); }, { once: true });
        nowArt.classList.remove('no-art');
        nowArt.append(img);
      } else {
        nowArt.classList.add('no-art');
        nowArt.innerHTML = ICON.music;
      }
    }

    function loadTrackIntoPlayer(videoId, autoplay) {
      if (!videoId) return;
      if (player && playerReady && player.loadVideoById) {
        try {
          if (autoplay) player.loadVideoById(videoId);
          else player.cueVideoById(videoId);
        } catch (_) {
          pendingLoad = { id: videoId, autoplay };
        }
      } else {
        pendingLoad = { id: videoId, autoplay };
      }
    }

    function playIndex(idx, autoplay = true) {
      if (!st.tracks.length) return;
      clearTimeout(skipTimer);
      const n = st.tracks.length;
      st.curIndex = ((idx % n) + n) % n;
      const tr = st.tracks[st.curIndex];
      st.playing = autoplay;
      st.buffering = autoplay;
      nowTitle.textContent = tr.title;
      nowArtist.textContent = `${tr.artists || ''}${tr.category ? ' · ' + tr.category : ''}`.replace(/^ · /, '');
      updateNowArt(tr);
      listenBtn.href = tr.url || ytWatchUrl(tr.youtubeId);
      resetTimeline(tr);
      toastEl.hidden = true;
      errOverlay.hidden = true;
      root.classList.toggle('is-playing', autoplay);
      root.classList.toggle('is-buffering', autoplay);
      if (tr.localAudio) {
        usingLocal = true;
        try { if (player && playerReady && player.stopVideo) player.stopVideo(); } catch (_) { /* ignore */ }
        localAudioEl.src = tr.localAudio;
        if (autoplay) {
          localAudioEl.play().then(() => {
            st.playing = true; st.buffering = false;
            root.classList.add('is-playing'); root.classList.remove('is-buffering');
            startPolling(); renderRows(); renderDetails();
          }).catch((e) => {
            console.error(`[PK XP Music] localAudio error on "${tr.title}" (${tr.localAudio})`, e);
          });
        }
      } else if (tr.youtubeId) {
        usingLocal = false;
        try { localAudioEl.pause(); localAudioEl.src = ''; } catch (_) { /* ignore */ }
        loadTrackIntoPlayer(tr.youtubeId, autoplay);
      }
      renderRows();
      renderDetails();
    }

    function togglePlay() {
      if (st.curIndex < 0) {
        const list = visibleTracks();
        playIndex(list.length ? list[0].idx : 0, true);
        return;
      }
      if (usingLocal) {
        if (st.playing) {
          localAudioEl.pause();
          st.playing = false; st.buffering = false; stopPolling();
        } else {
          localAudioEl.play().catch(() => {});
          st.playing = true; startPolling();
        }
        root.classList.toggle('is-playing', st.playing);
        root.classList.toggle('is-buffering', st.buffering);
        renderRows(); renderDetails();
        return;
      }
      if (!player || !playerReady) {
        playIndex(st.curIndex, true);
        return;
      }
      try {
        if (st.playing) {
          player.pauseVideo();
          st.playing = false;
          st.buffering = false;
          stopPolling();
        } else {
          player.playVideo();
          st.playing = true;
          startPolling();
        }
      } catch (_) {
        playIndex(st.curIndex, true);
      }
      root.classList.toggle('is-playing', st.playing);
      root.classList.toggle('is-buffering', st.buffering);
      renderRows();
      renderDetails();
    }

    function step(delta) {
      const list = visibleTracks();
      if (!list.length) return;
      const curPos = list.findIndex((x) => x.idx === st.curIndex);
      if (curPos === -1) playIndex(list[0].idx, true);
      else playIndex(list[(curPos + delta + list.length) % list.length].idx, true);
    }

    function playRandom() {
      const list = visibleTracks();
      if (!list.length) return;
      const pick = list[Math.floor(Math.random() * list.length)];
      playIndex(pick.idx, true);
    }

    // Interactive seek bar handlers (pause polling while dragging)
    seekInput.addEventListener('pointerdown', () => { st.dragging = true; });
    seekInput.addEventListener('input', () => {
      st.dragging = true;
      const sec = parseFloat(seekInput.value) || 0;
      updateSeekUI(sec, st.duration);
    });
    const commitSeek = () => {
      const sec = parseFloat(seekInput.value) || 0;
      st.dragging = false;
      st.elapsed = sec;
      if (usingLocal) {
        try { localAudioEl.currentTime = sec; } catch (_) { /* ignore */ }
      } else if (player && playerReady && player.seekTo) {
        try { player.seekTo(sec, true); } catch (_) { /* ignore */ }
      }
    };
    seekInput.addEventListener('change', commitSeek);
    seekInput.addEventListener('pointerup', commitSeek);
    seekInput.addEventListener('pointercancel', () => { st.dragging = false; });

    findInput.addEventListener('input', () => { st.query = findInput.value; renderRows(); });
    const onShuffle = () => playRandom();
    addEventListener('kz-music-shuffle', onShuffle);

    localAudioEl.addEventListener('ended', () => { if (alive && usingLocal) step(1); });
    localAudioEl.addEventListener('loadedmetadata', () => {
      if (alive && usingLocal && Number.isFinite(localAudioEl.duration) && localAudioEl.duration > 0) {
        st.duration = localAudioEl.duration;
        updateSeekUI(st.elapsed, st.duration);
      }
    });
    localAudioEl.addEventListener('error', () => {
      if (!alive || !usingLocal) return;
      const tr = st.tracks[st.curIndex];
      console.error(`[PK XP Music] localAudio error on "${tr ? tr.title : 'unknown'}" (${tr ? tr.localAudio : ''})`);
    });

    let alive = true;
    initPlayer();
    fetch(`/data/playlist-snapshot.json?v=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d) return;
        st.name = d.name || "PK's Late-Night Desk";
        st.owner = d.owner || 'Pradipta Khan';
        st.tracks = Array.isArray(d.tracks) ? d.tracks : [];
        st.loaded = true;
        renderAll();
        if (ctx.args && ctx.args.shuffle) playRandom();
        else if (st.tracks.length) playIndex(0, !!(ctx.args && ctx.args.autoplay));
      })
      .catch(() => { st.loaded = true; renderAll(); });

    return {
      unmount() {
        alive = false;
        stopPolling();
        clearTimeout(toastTimer);
        clearTimeout(skipTimer);
        removeEventListener('kz-music-shuffle', onShuffle);
        try { localAudioEl.pause(); localAudioEl.src = ''; } catch (_) { /* ignore */ }
        try { if (player && player.destroy) player.destroy(); } catch (_) { /* ignore */ }
        player = null;
        playerReady = false;
      },
      onArgs(a) {
        if (a && a.shuffle && st.tracks.length) playRandom();
        else if (a && a.autoplay && st.tracks.length) playIndex(st.curIndex >= 0 ? st.curIndex : 0, true);
      },
    };
  },
};
