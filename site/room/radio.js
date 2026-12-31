// Independent 3-station nostalgic FM boombox tuner for the 3D room.
// Features:
//  - Single persistent hidden 1x1 YouTube IFrame API (YT.Player) instance
//  - Instant track switching via player.loadVideoById(id)
//  - Instant auto-skip on errors (2, 5, 100, 101, 150) with full-loop guard
//  - 4.5s stall watchdog so UNSTARTED / BUFFERING tracks never leave silence
// Completely separate from My Music inside the PC.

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

export function createRadio({ say }) {
  let data = null;
  let loadP = null;
  let on = false;
  let playing = false;
  let muted = false;
  let stationId = 'bengali';
  let trackIdx = 0;
  let consecFails = 0;

  let player = null;
  let playerReady = false;
  let pendingId = null;
  let stallTimer = 0;
  let duckLevel = 1;
  let audioEl = null;
  let usingLocal = false;

  let bar = null;
  let stationBtns = {};
  let playBtn = null;
  let muteBtn = null;
  let nowTitle = null;
  let nowMeta = null;

  function load() {
    if (data) return Promise.resolve(data);
    loadP = loadP || fetch(`/data/radio-stations.json?v=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j && Array.isArray(j.stations) && j.stations.length) {
          data = j;
          if (!j.stations.some((s) => s.id === stationId)) stationId = j.stations[0].id;
        }
        return data;
      })
      .catch(() => null);
    return loadP;
  }

  function currentStation() {
    if (!data || !data.stations) return null;
    return data.stations.find((s) => s.id === stationId) || data.stations[0] || null;
  }

  function clearStall() {
    if (stallTimer) { clearTimeout(stallTimer); stallTimer = 0; }
  }

  function armStall() {
    clearStall();
    stallTimer = setTimeout(() => {
      if (!on || !playing) return;
      const st = currentStation();
      if (!st || !st.tracks.length) return;
      if (navigator.onLine === false) {
        if (say) say('Radio offline — check your internet connection.');
        stop();
        return;
      }
      // Recoverable buffering timeout: gently advance without triggering a dead-end "lost the signal" state
      if (say) say('Slow buffer — skipping to next track…');
      step(1, true);
    }, 6500);
  }

  function ensureAudioEl() {
    if (audioEl) return audioEl;
    audioEl = document.createElement('audio');
    audioEl.preload = 'auto';
    audioEl.volume = duckLevel;
    audioEl.muted = muted;
    audioEl.addEventListener('playing', () => {
      if (!on || !usingLocal) return;
      clearStall(); consecFails = 0; playing = true; syncUI();
    });
    audioEl.addEventListener('pause', () => {
      if (!on || !usingLocal) return;
      clearStall(); playing = false; syncUI();
    });
    audioEl.addEventListener('ended', () => {
      if (!on || !usingLocal) return;
      clearStall(); consecFails = 0; step(1, true);
    });
    audioEl.addEventListener('error', () => {
      if (!on || !usingLocal) return;
      const st = currentStation();
      const tr = st && st.tracks[trackIdx];
      console.error(`[PK XP Radio] localAudio error on "${tr ? tr.title : 'unknown'}" (${tr ? tr.localAudio : ''})`);
      if (st && ++consecFails < st.tracks.length) step(1, true);
    });
    return audioEl;
  }

  function ensurePlayer() {
    if (player) return;
    loadYTApi().then((YT) => {
      if (player) return;
      let host = document.getElementById('pk-radio-yt-host');
      if (!host) {
        const wrap = document.createElement('div');
        wrap.className = 'pk-radio-engine';
        wrap.setAttribute('aria-hidden', 'true');
        host = document.createElement('div');
        host.id = 'pk-radio-yt-host';
        wrap.append(host);
        document.body.append(wrap);
      }
      player = new YT.Player('pk-radio-yt-host', {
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
            try {
              player.setVolume(Math.round(duckLevel * 100));
              if (muted) player.mute();
            } catch (_) { /* ignore */ }
            if (pendingId && on) {
              const id = pendingId;
              pendingId = null;
              player.loadVideoById(id);
              armStall();
            }
          },
          onStateChange(ev) {
            const S = YT.PlayerState;
            if (!on) return;
            if (ev.data === S.PLAYING) {
              clearStall();
              consecFails = 0;
              playing = true;
              syncUI();
            } else if (ev.data === S.PAUSED) {
              clearStall();
              playing = false;
              syncUI();
            } else if (ev.data === S.BUFFERING || ev.data === S.UNSTARTED) {
              if (playing && !stallTimer) armStall();
            } else if (ev.data === S.ENDED) {
              clearStall();
              consecFails = 0;
              step(1, true);
            }
          },
          onError(ev) {
            const code = ev && ev.data;
            clearStall();
            if (!on || usingLocal) return;
            const st = currentStation();
            const tr = st && st.tracks[trackIdx];
            console.error(`[PK XP Radio] YT onError code=${code} videoId=${tr ? tr.youtubeId : ''} title="${tr ? tr.title : 'unknown'}"`);
            if (!st || !st.tracks.length) return;
            if (navigator.onLine === false) {
              if (say) say('You appear to be offline.');
              stop();
              return;
            }
            if (++consecFails >= st.tracks.length) {
              if (say) say('No embeddable tracks played on this station right now.');
              stop();
              return;
            }
            // Instant auto-skip on error 2 / 5 / 100 / 101 / 150
            step(1, true);
          },
        },
      });
    }).catch(() => {});
  }

  function ensureUI() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'pk-radio-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Boombox FM Radio');

    const dot = document.createElement('span');
    dot.className = 'pk-r-dot';
    dot.setAttribute('aria-hidden', 'true');

    const stationsWrap = document.createElement('div');
    stationsWrap.className = 'pk-r-stations';
    stationsWrap.setAttribute('role', 'tablist');
    stationsWrap.setAttribute('aria-label', 'Radio stations');

    for (const [id, label] of [['bengali', 'Bengali'], ['hindi', 'Hindi'], ['english', 'English']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pk-r-st';
      b.textContent = label;
      b.setAttribute('role', 'tab');
      b.addEventListener('click', (e) => { e.stopPropagation(); switchStation(id); });
      stationBtns[id] = b;
      stationsWrap.append(b);
    }

    const now = document.createElement('div');
    now.className = 'pk-r-now';
    nowTitle = document.createElement('div');
    nowTitle.className = 'pk-r-title';
    nowTitle.textContent = 'Tuning FM…';
    nowMeta = document.createElement('div');
    nowMeta.className = 'pk-r-meta';
    nowMeta.textContent = 'PK XP Boombox';
    now.append(nowTitle, nowMeta);

    const ctrls = document.createElement('div');
    ctrls.className = 'pk-r-ctrls';

    const mkBtn = (label, title, fn, cls = 'pk-r-btn') => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = label;
      b.title = title;
      b.setAttribute('aria-label', title);
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      return b;
    };

    const prevBtn = mkBtn('⏮', 'Previous track', () => { consecFails = 0; step(-1); });
    playBtn = mkBtn('❚❚', 'Pause', () => togglePlay());
    const nextBtn = mkBtn('⏭', 'Next track', () => { consecFails = 0; step(1); });
    muteBtn = mkBtn('🔊', 'Mute', () => toggleMute());
    const offBtn = mkBtn('✕', 'Turn the radio off', () => { stop(); if (say) say('Radio off.'); }, 'pk-r-btn pk-r-off');

    ctrls.append(prevBtn, playBtn, nextBtn, muteBtn, offBtn);
    bar.append(dot, stationsWrap, now, ctrls);
    document.body.append(bar);
  }

  function syncUI() {
    if (!bar) return;
    bar.classList.toggle('on', on);
    bar.classList.toggle('paused', !playing);
    const wrap = document.querySelector('.pk-radio-engine');
    if (wrap) wrap.classList.toggle('on', on);
    for (const [id, b] of Object.entries(stationBtns)) {
      const active = id === stationId;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    }
    if (playBtn) {
      playBtn.textContent = playing ? '❚❚' : '▶';
      playBtn.title = playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-label', playBtn.title);
    }
    if (muteBtn) {
      muteBtn.textContent = muted ? '🔇' : '🔊';
      muteBtn.title = muted ? 'Unmute' : 'Mute';
      muteBtn.setAttribute('aria-label', muteBtn.title);
      muteBtn.classList.toggle('active', muted);
    }
    const st = currentStation();
    const tr = st && st.tracks && st.tracks[trackIdx];
    if (nowTitle && nowMeta) {
      if (tr) {
        nowTitle.textContent = tr.title;
        nowMeta.textContent = `${tr.artist || ''} · ${st.label} FM`.replace(/^ · /, '');
      } else {
        nowTitle.textContent = 'No signal';
        nowMeta.textContent = st ? st.subtitle : 'PK XP Boombox';
      }
    }
  }

  function playCurrent(quiet = false) {
    const st = currentStation();
    if (!st || !st.tracks || !st.tracks.length) { syncUI(); return; }
    trackIdx = ((trackIdx % st.tracks.length) + st.tracks.length) % st.tracks.length;
    const tr = st.tracks[trackIdx];
    playing = true;
    syncUI();
    if (tr.localAudio) {
      usingLocal = true;
      pendingId = null;
      try { if (player && playerReady && player.stopVideo) player.stopVideo(); } catch (_) { /* ignore */ }
      const ae = ensureAudioEl();
      ae.src = tr.localAudio;
      ae.volume = duckLevel;
      ae.muted = muted;
      const pr = ae.play();
      if (pr && pr.catch) pr.catch((e) => console.error(`[PK XP Radio] localAudio play failed: ${tr.localAudio}`, e));
    } else if (tr.youtubeId) {
      usingLocal = false;
      if (audioEl) { try { audioEl.pause(); audioEl.src = ''; } catch (_) { /* ignore */ } }
      if (player && playerReady && player.loadVideoById) {
        try {
          player.loadVideoById(tr.youtubeId);
          armStall();
        } catch (_) {
          pendingId = tr.youtubeId;
        }
      } else {
        pendingId = tr.youtubeId;
      }
    }
    if (!quiet && say) say(`${st.label} FM: ${tr.title}${tr.artist ? ' — ' + tr.artist : ''}`);
  }

  function switchStation(id) {
    consecFails = 0;
    if (!data) {
      load().then(() => { if (on) switchStation(id); });
      return;
    }
    stationId = id;
    trackIdx = 0;
    if (on) playCurrent();
    else syncUI();
  }

  function step(delta, quiet = false) {
    const st = currentStation();
    if (!st || !st.tracks || !st.tracks.length) return;
    trackIdx = (trackIdx + delta + st.tracks.length) % st.tracks.length;
    if (on) playCurrent(quiet);
  }

  function togglePlay() {
    if (!on) return;
    if (usingLocal && audioEl) {
      if (playing) { playing = false; audioEl.pause(); }
      else { playing = true; audioEl.play().catch(() => {}); }
      syncUI();
      return;
    }
    if (playing) {
      playing = false;
      clearStall();
      try { if (player && playerReady) player.pauseVideo(); } catch (_) { /* ignore */ }
    } else {
      playing = true;
      consecFails = 0;
      try {
        if (player && playerReady) { player.playVideo(); armStall(); }
        else playCurrent(true);
      } catch (_) { playCurrent(true); }
    }
    syncUI();
  }

  function toggleMute() {
    muted = !muted;
    if (audioEl) audioEl.muted = muted;
    try {
      if (player && playerReady) {
        if (muted) player.mute(); else player.unMute();
      }
    } catch (_) { /* ignore */ }
    syncUI();
  }

  function start() {
    ensureUI();
    ensurePlayer();
    on = true;
    consecFails = 0;
    syncUI();
    load().then((d) => {
      if (!on) return;
      if (!d) { if (say) say('Could not load radio stations.'); stop(); return; }
      playCurrent();
    });
    return true;
  }

  function stop() {
    on = false;
    playing = false;
    usingLocal = false;
    pendingId = null;
    clearStall();
    if (audioEl) { try { audioEl.pause(); audioEl.src = ''; } catch (_) { /* ignore */ } }
    try { if (player && playerReady && player.stopVideo) player.stopVideo(); } catch (_) { /* ignore */ }
    syncUI();
  }

  return {
    get on() { return on; },
    toggle() { if (on) { stop(); return false; } return start(); },
    playStation(id) {
      if (!id) return start();
      stationId = id;
      trackIdx = 0;
      consecFails = 0;
      if (!on) return start();
      switchStation(id);
      return true;
    },
    stop,
    duck(k) {
      duckLevel = Math.max(0, Math.min(1, k));
      if (audioEl) audioEl.volume = duckLevel;
      try { if (player && playerReady && player.setVolume) player.setVolume(Math.round(duckLevel * 100)); } catch (_) { /* ignore */ }
    },
    warm() { load().catch(() => {}); },
    get state() {
      const st = currentStation();
      return { on, playing, muted, station: stationId, trackIdx, stations: data ? data.stations.length : 0, count: st ? st.tracks.length : 0 };
    },
  };
}
