(() => {
  'use strict';

  const YEAR = 2026;
  const TOTAL = 24;
  const DOOR_ASPECT = 3 / 4; // door photos are portrait

  const doorSrc = (n) => `images/doors/door-${n}.jpg`;
  const heartSrc = (n) => `images/hearts/heart-${n}.jpg`;
  // Bump AUDIO_V when audio files change, so browsers don't play an old cached copy
  const AUDIO_V = 4;
  const audioSrc = (n) => `audio/day-${n}.m4a?v=${AUDIO_V}`;

  // Music of the day. To add a day: put the file at audio/day-N.m4a and add a line here,
  // then bump the ?v= of script.js in index.html and sw.js (and CACHE in sw.js) so
  // installed apps pick up the change.
  // Optional `next`: a second piece that follows directly, with its own audio file and photo.
  // `album: true` opens the album dialog once that piece has ended.
  const MUSIC = {
    1:  { title: "Adeste fideles (Herbei, o ihr Gläub'gen)", composer: 'John Francis Wade', instrument: 'Piano' },
    2:  { title: 'Auld lang syne', composer: 'William Shield', instrument: 'Piano' },
    3:  { title: 'Bajuschki Baju', composer: 'Michail Jurjewitsch Lermontow', instrument: 'Piano' },
    4:  { title: 'Es ist ein Ros entsprungen', composer: 'Michael Praetorius', instrument: 'Piano' },
    5:  { title: 'Es wird scho glei dumpa', composer: 'Anton Reidinger', instrument: 'Piano' },
    6:  { title: 'God rest ye merry gentlemen', composer: 'Christopher Norton', instrument: 'Piano' },
    7:  { title: 'Grünet Felder, grünet Wiesen', composer: 'Traditional (Austria)', instrument: 'Piano' },
    8:  { title: 'Ich steh an deiner Krippen hier', composer: 'J.S. Bach', instrument: 'Harpsichord' },
    9:  { title: 'Kommet, ihr Hirten', composer: 'Traditional (Bohemia)', instrument: 'Piano' },
    10: { title: 'Lobt Gott, ihr Christen, allegleich', composer: 'J.G. Walther', instrument: 'Harpsichord' },
    11: { title: 'O Jesulein süß', composer: 'J.S. Bach', instrument: 'Harpsichord' },
    12: { title: 'Sonatine in G-Dur', composer: 'Ludwig van Beethoven', instrument: 'Harpsichord' },
    13: { title: 'Vom Himmel hoch, da komm ich her', composer: 'F.W. Zachau', instrument: 'Harpsichord' },
    14: { title: 'Bajuschki Baju (Wiegenlied der Mutter Gottes)', composer: 'Fritz Emonts', instrument: 'Piano' },
    15: { title: 'Die Weihnachtsglocken, op. 36 Nr. 1', composer: 'Niels Wilhelm Gade', instrument: 'Piano' },
    16: { title: "Guten Abend, gut' Nacht (Wiegenlied op. 49 Nr. 4)", composer: 'Johannes Brahms', instrument: 'Piano' },
    17: { title: 'Nun komm, der Heiden Heiland', composer: 'Johann Heinrich Buttstett', instrument: 'Harpsichord' },
    18: { title: 'O Jesulein süß', composer: 'Georg Friedrich Kauffmann', instrument: 'Harpsichord' },
    19: { title: 'White Christmas', composer: 'Irving Berlin', instrument: 'Piano' },
    20: { title: 'Rudolph, the red-nosed reindeer', composer: 'Johnny Marks', instrument: 'Harpsichord' },
    21: { title: 'Schneeflöckchen, Weißröckchen', composer: 'Hedwig Haberkern', instrument: 'Harpsichord' },
    22: { title: 'Es ist ein Ros entsprungen (Strophe, Fantasia von Julius Weismann, Strophe)', composer: 'Michael Praetorius', instrument: 'Piano' },
    23: { title: 'Gelobet seist du, Jesu Christ (aus dem Weihnachtsoratorium)', composer: 'J.S. Bach', instrument: 'Harpsichord' },
    24: { title: 'Stille Nacht, heilige Nacht', composer: 'Franz Xaver Gruber', instrument: 'Piano',
      next: { title: 'Ich bin von Kopf bis Fuß auf Liebe eingestellt', composer: 'Friedrich Holländer', instrument: 'Saxophone Quartet',
        audio: '24.2', image: 'images/hearts/heart-24.2.png', alt: 'Album cover: Ginko Live 2026', album: true } },
  };

  // ?reset clears everything this site stored in the browser (opened doors,
  // intro seen) and then removes the parameter from the URL again.
  const params = new URLSearchParams(location.search);
  if (params.has('reset')) {
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith(`advent-${YEAR}-`))
        .forEach((key) => localStorage.removeItem(key));
    } catch { /* storage unavailable */ }
    params.delete('reset');
    const query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? `?${query}` : '') + location.hash);
  }

  const calendar = document.getElementById('calendar');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const toast = document.getElementById('toast');
  const spinner = document.getElementById('spinner');

  // ---------- plant garland frames ----------
  // Every .gframe gets one continuous branch drawn around it as an SVG,
  // with rounded corners. An optional .gf-title child sits in a gap at the top.
  // The garland is redrawn whenever the frame changes size.

  // ---------- visible viewport height ----------
  // Mobile browsers count the area behind their address/tool bars in 100vh.
  // Measure what is really visible so the page and modals fit and center.
  const setAppHeight = () => {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--app-h', `${Math.round(h)}px`);
  };
  setAppHeight();
  (window.visualViewport || window).addEventListener('resize', setAppHeight);
  window.addEventListener('orientationchange', setAppHeight);

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const LEAF_COLORS = ['#1f6b34', '#2e8b45', '#3fa45a', '#6cbf4f', '#1a5a2c'];
  const BERRIES = [['#f7d44c', '#f7d44c'], ['#3d7bd9', '#5b9cff']];

  // Small deterministic random so leaves don't change on every redraw.
  const rand = (i) => {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  function drawGarland(frame, svg) {
    const W = frame.clientWidth;
    const H = frame.clientHeight;
    if (!W || !H) return;
    // --g may be a clamp(); the first grid column has its resolved pixel size
    const g = parseFloat(getComputedStyle(frame).gridTemplateColumns) || 60;

    const s = g * 0.42;            // stem distance from the outer edge
    const r = g * 0.7;             // corner radius
    const L = s, T = s, R = W - s, B = H - s;

    // Gaps in the garland for a title (top edge) and a footer (bottom edge)
    const gapFor = (el) => {
      if (!el || !el.offsetWidth) return null;
      const pad = g * 0.2;
      return [Math.max(L + r, el.offsetLeft - pad), Math.min(R - r, el.offsetLeft + el.offsetWidth + pad)];
    };
    const top = gapFor(frame.querySelector(':scope > .gf-title'));
    const bottom = gapFor(frame.querySelector(':scope > .gf-footer'));
    const arc = (x, y) => `A${r} ${r} 0 0 1 ${x} ${y}`;

    // Clockwise from the top (right of the title gap), jumping over the gaps
    const start = top ? top[1] : L + r;
    let d = `M${start} ${T} H${R - r} ${arc(R, T + r)} V${B - r} ${arc(R - r, B)}`;
    if (bottom) d += ` H${bottom[1]} M${bottom[0]} ${B}`;
    d += ` H${L + r} ${arc(L, B - r)} V${T + r} ${arc(L + r, T)} H${top ? top[0] : start}`;

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';
    const stem = document.createElementNS(SVG_NS, 'path');
    stem.setAttribute('d', d);
    stem.setAttribute('class', 'stem');
    stem.setAttribute('stroke-width', (g * 0.035).toFixed(2));
    svg.appendChild(stem);

    const total = stem.getTotalLength();
    const step = g * 0.2;
    const count = Math.max(1, Math.round(total / step));
    const gap = total / count;
    let leaves = '';
    let berries = '';

    for (let i = 0; i < count; i++) {
      const at = (i + 0.5) * gap;
      const p = stem.getPointAtLength(at);
      const p1 = stem.getPointAtLength(Math.max(0, at - 1));
      const p2 = stem.getPointAtLength(Math.min(total, at + 1));
      const tangent = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
      const side = i % 2 ? 1 : -1;
      const angle = tangent + side * (45 + rand(i) * 20);
      const len = g * (0.34 + rand(i + 100) * 0.14);
      const color = LEAF_COLORS[Math.floor(rand(i + 200) * LEAF_COLORS.length)];
      const t = `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angle.toFixed(0)})`;
      leaves +=
        `<path transform="${t}" d="M0 0 Q${len * .45} ${-len * .32} ${len} 0 Q${len * .45} ${len * .32} 0 0Z" fill="${color}"/>` +
        `<path transform="${t}" d="M1 0 L${len * .85} 0" class="vein"/>`;

      // A pair of berries every few leaves, alternating yellow and blue
      if (i % 7 === 3) {
        const [c1, c2] = BERRIES[Math.floor(i / 7) % 2];
        const br = g * 0.055;
        const n = (tangent + 90) * Math.PI / 180;
        const off = g * 0.1 * (rand(i + 300) > 0.5 ? 1 : -1);
        [[c1, -br * 1.1], [c2, br * 1.1]].forEach(([c, shift]) => {
          const tx = Math.cos(tangent * Math.PI / 180) * shift;
          const ty = Math.sin(tangent * Math.PI / 180) * shift;
          const x = p.x + Math.cos(n) * off + tx;
          const y = p.y + Math.sin(n) * off + ty;
          berries +=
            `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${br.toFixed(1)}" fill="${c}"/>` +
            `<circle cx="${(x - br * .3).toFixed(1)}" cy="${(y - br * .33).toFixed(1)}" r="${(br * .3).toFixed(1)}" fill="rgba(255,255,255,.7)"/>`;
        });
      }
    }
    svg.insertAdjacentHTML('beforeend', leaves + berries);
  }

  const redrawFns = new Map(); // frame → redraw(), for content changes like intro steps
  document.querySelectorAll('.gframe').forEach((frame) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'garland');
    svg.setAttribute('aria-hidden', 'true');
    frame.prepend(svg);

    // Drawing only touches the absolutely positioned SVG, so it can't
    // change the frame's size and re-trigger the observer.
    const redraw = () => drawGarland(frame, svg);
    redrawFns.set(frame, redraw);
    redraw();
    // Images inside the frame (e.g. the heart photo) change its size once loaded
    frame.querySelectorAll('img').forEach((img) => img.addEventListener('load', redraw));
    if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(frame);
    else window.addEventListener('resize', redraw);
    if (document.fonts) document.fonts.ready.then(redraw); // title width changes once the font loads
  });

  // ---------- date logic ----------
  // Testing: append ?day=5 to the URL to simulate December 5th.

  function getToday() {
    const params = new URLSearchParams(location.search);
    const day = parseInt(params.get('day'), 10);
    if (day >= 1 && day <= 31) return new Date(YEAR, 11, day);
    return new Date();
  }

  const today = getToday();
  const simulated = new URLSearchParams(location.search).has('day');
  const inDecember = today.getFullYear() === YEAR && today.getMonth() === 11;

  // Number of doors that may be opened.
  let unlocked;
  if (today.getFullYear() > YEAR) unlocked = TOTAL;
  else if (inDecember) unlocked = Math.min(today.getDate(), TOTAL);
  else unlocked = 0;

  // The door that glows gold (only on Dec 1–24).
  const goldDay = inDecember && today.getDate() <= TOTAL ? today.getDate() : null;

  // ---------- random order (new on every page load) ----------

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // ---------- layout: choose columns × rows that best fit the viewport ----------

  function layout() {
    const w = calendar.clientWidth;
    const h = calendar.clientHeight;
    let best = { cols: 6, rows: 4, score: Infinity };
    for (let cols = 1; cols <= TOTAL; cols++) {
      if (TOTAL % cols) continue; // only layouts without empty cells
      const rows = TOTAL / cols;
      const cellAspect = (w / cols) / (h / rows);
      const score = Math.abs(Math.log(cellAspect / DOOR_ASPECT));
      if (score < best.score) best = { cols, rows, score };
    }
    calendar.style.setProperty('--cols', best.cols);
    calendar.style.setProperty('--rows', best.rows);
  }

  // ---------- revealed doors (remembered per visitor) ----------

  const STORAGE_OPENED = `advent-${YEAR}-opened`;
  let opened;
  try { opened = new Set(JSON.parse(localStorage.getItem(STORAGE_OPENED)) || []); }
  catch { opened = new Set(); }

  // ---------- build ----------

  function createDoor(n) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'door';
    btn.dataset.day = n;

    const isUnlocked = n <= unlocked;
    if (!isUnlocked) btn.classList.add('locked');
    else btn.classList.add('available');
    if (n === goldDay) btn.classList.add('today');

    btn.setAttribute('aria-label', `Door ${n}${isUnlocked ? '' : ' (locked)'}`);

    const revealed = isUnlocked && opened.has(n);
    btn.innerHTML = `<img src="${revealed ? heartSrc(n) : doorSrc(n)}" alt="" decoding="async">`;
    if (revealed) btn.classList.add('open');

    // Preload today's heart so it pops up instantly.
    if (n === goldDay) preloadHeart(n);

    btn.addEventListener('click', () => onDoorClick(btn, n));
    // Start loading the heart as soon as the pointer is on an unlocked door
    if (isUnlocked) btn.addEventListener('pointerenter', () => preloadHeart(n), { once: true });
    return btn;
  }

  function onDoorClick(btn, n) {
    if (n > unlocked) {
      btn.classList.remove('nope');
      void btn.offsetWidth; // restart animation
      btn.classList.add('nope');
      showToast(lockedMessage(n));
      return;
    }

    // Reveal the heart in place of the door and remember it.
    if (!btn.classList.contains('open')) {
      btn.classList.add('open');
      btn.querySelector('img').src = heartSrc(n);
      opened.add(n);
      try { localStorage.setItem(STORAGE_OPENED, JSON.stringify([...opened])); } catch { /* ignore */ }
    }

    startMusic(n); // inside the click, so the browser allows playback
    openLightbox(n);
  }

  function lockedMessage(n) {
    if (today.getFullYear() < YEAR || (today.getFullYear() === YEAR && today.getMonth() < 11)) {
      return `Patience! Door ${n} opens on December ${n}.`;
    }
    const days = n - unlocked;
    return `Door ${n} opens in ${days} day${days === 1 ? '' : 's'}.`;
  }

  // ---------- lightbox ----------

  // Load the new heart first, then swap it in and open the modal, so the
  // previously shown heart never flashes up.
  const heartCache = new Map();
  function preloadHeart(n) {
    if (!heartCache.has(n)) {
      const img = new Image();
      img.src = heartSrc(n);
      const ready = img.decode ? img.decode() : new Promise((res) => { img.onload = res; img.onerror = res; });
      heartCache.set(n, ready.catch(() => {}));
    }
    return heartCache.get(n);
  }

  let lightboxRequest = 0;
  let spinnerTimer;
  const hideSpinner = () => { clearTimeout(spinnerTimer); spinner.classList.remove('show'); };

  function openLightbox(n) {
    const request = ++lightboxRequest;
    const src = heartSrc(n);

    // Only show the spinner if loading takes noticeably long
    clearTimeout(spinnerTimer);
    spinnerTimer = setTimeout(() => spinner.classList.add('show'), 150);

    preloadHeart(n).then(() => {
      if (request !== lightboxRequest) return; // another door was clicked meanwhile
      hideSpinner();
      lightboxImg.src = src;
      lightboxImg.alt = `Heart behind door ${n}`;
      lightboxCaption.textContent = `December ${n}`;
      if (lightbox.hasAttribute('open')) return;
      if (typeof lightbox.showModal === 'function') lightbox.showModal();
      else lightbox.setAttribute('open', '');
    });
  }

  function closeLightbox() {
    lightboxRequest++; // cancel a heart that is still loading
    hideSpinner();
    stopMusic();
    if (typeof lightbox.close === 'function') lightbox.close();
    else lightbox.removeAttribute('open');
  }

  lightbox.addEventListener('click', closeLightbox);
  lightbox.addEventListener('close', stopMusic); // also covers Esc
  spinner.addEventListener('click', closeLightbox); // tap to cancel loading
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.hasAttribute('open')) closeLightbox();
  });

  // ---------- music ----------

  const music = new Audio();
  music.preload = 'auto';
  const track = document.getElementById('track');
  const trackTitle = document.getElementById('track-title');
  const trackMeta = document.getElementById('track-meta');

  let playing = null; // the piece that is playing right now

  function startMusic(n) {
    stopMusic();
    playPiece(MUSIC[n], n);
  }

  function playPiece(piece, audio) {
    playing = piece || null;
    track.hidden = !piece;
    track.parentElement.classList.toggle('has-track', !!piece);
    track.classList.toggle('wrap', !!piece?.image); // the small cover leaves little width for the title
    if (piece) {
      trackTitle.textContent = piece.title;
      trackMeta.textContent = [piece.composer, piece.instrument].filter(Boolean).join(' · ');
      music.src = audioSrc(audio);
      music.play().catch(() => {}); // started inside the door click, so autoplay is allowed
      if (piece.next) new Image().src = piece.next.image; // ready when the song switches
    }
    redrawFns.get(track.parentElement)?.(); // the bottom garland gap follows the text
  }

  // Same audio element for the next piece: browsers only allow playback without
  // a new click on an element that was already started by one.
  music.addEventListener('ended', () => {
    const piece = playing;
    if (!piece) return; // stopped meanwhile
    if (piece.next) {
      playPiece(piece.next, piece.next.audio);
      lightboxImg.src = piece.next.image;
      lightboxImg.alt = piece.next.alt;
    } else if (piece.album) {
      closeLightbox();
      openAlbum();
    }
  });

  function stopMusic() {
    playing = null;
    music.pause();
    if (music.src) music.currentTime = 0;
  }

  // ---------- album dialog (after the last song of door 24) ----------

  const album = document.getElementById('album');

  function openAlbum() {
    if (typeof album.showModal === 'function') album.showModal();
    else album.setAttribute('open', '');
  }

  // Close with the × or by clicking next to the card (Esc works by itself)
  album.addEventListener('click', (e) => {
    if (e.target !== album && !e.target.closest('.lightbox-close')) return;
    if (typeof album.close === 'function') album.close();
    else album.removeAttribute('open');
  });

  // ---------- toast ----------

  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  // ---------- install as app ----------
  // Recommended in the intro, because daily reminders need the installed app.

  const isInstalled = () =>
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  const installBtn = document.getElementById('install-btn');
  const installManual = document.getElementById('install-manual');
  let installPrompt = null;

  // iPhone/iPad have no install prompt, and every browser hides "Add to Home Screen"
  // in a different place. iPadOS pretends to be a Mac, so check for touch as well.
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (isIOS) {
    const share = '<svg class="share-icon" viewBox="0 0 24 24" aria-label="Share"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
    const add = '“Add to Home Screen” (scroll down if needed) and tap “Add”';
    let steps;
    if (/CriOS/.test(ua)) {
      steps = `In <strong>Chrome</strong>: tap the Share button ${share} at the right of the address bar
        (or <strong>⋯</strong> → Share), then choose ${add}.`;
    } else if (/EdgiOS/.test(ua)) {
      steps = `In <strong>Edge</strong>: tap <strong>⋯</strong> → Share ${share}, then choose ${add}.`;
    } else if (/FxiOS/.test(ua)) {
      steps = `In <strong>Firefox</strong>: tap <strong>☰</strong> → Share ${share}, then choose ${add}.`;
    } else if (/Safari/.test(ua) && !/(CriOS|EdgiOS|FxiOS|OPiOS|DuckDuckGo)/.test(ua)) {
      steps = `In <strong>Safari</strong>: tap the Share button ${share} (on newer iPhones under
        <strong>⋯</strong>), then choose ${add}. Keep “Open as Web App” switched on.`;
    } else {
      steps = `Open the browser’s Share menu ${share}, then choose ${add}.`;
    }
    installManual.innerHTML = steps;
    // No iOS browser (Chrome and Edge included) can wake the app in the background
    document.getElementById('install-text').textContent =
      'Install the calendar as an app – then it can show you a reminder when a new door opens.';
    document.getElementById('notify-limited').textContent =
      'On iPhone and iPad, no browser can wake the calendar in the background, so a reminder only arrives while the app is open.';
  }

  // Chrome / Edge / Brave offer a real install prompt
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    installBtn.hidden = false;
    installManual.hidden = true;
  });

  installBtn.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    installPrompt = null;
    installBtn.hidden = true;
    if (outcome === 'accepted') installManual.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    installBtn.hidden = true;
    installManual.hidden = true;
  });

  // ---------- daily "new door" notifications ----------
  // GitHub Pages has no server for push messages, so the reminder uses the
  // browser's Periodic Background Sync (Chrome/Edge, installed app):
  // the service worker wakes up every few hours (the browser decides) and
  // notifies once per new door. As a fallback, an open app/tab notifies
  // right after midnight.

  const canNotify = 'Notification' in window && 'serviceWorker' in navigator;
  // Background wake-ups only exist in Chromium browsers (not iPhone/Firefox)
  const canRemindDaily = canNotify && 'ServiceWorkerRegistration' in window &&
    'periodicSync' in ServiceWorkerRegistration.prototype;

  // Returns true if the browser really allows daily background wake-ups
  async function enableDailyReminder() {
    const reg = await navigator.serviceWorker.ready;
    // Remember today's door as already announced, so the first notification is the next one.
    // Not while simulating a day with ?day=, that would block the real reminders.
    if (!simulated) reg.active?.postMessage({ type: 'seen', day: unlocked });
    if (!('periodicSync' in reg)) return false;
    try {
      const status = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (status.state !== 'granted') return false;
      await reg.periodicSync.register('new-door', { minInterval: 6 * 60 * 60 * 1000 });
      return true;
    } catch {
      return false; // only allowed for installed apps; the open-app fallback still works
    }
  }

  // Keep the background sync registered on every visit once permission exists
  if (canNotify && Notification.permission === 'granted') {
    enableDailyReminder().catch(() => {});
  }

  // Fallback: after the midnight reload, if the page is in the background,
  // let the service worker announce the newly opened door.
  if (canNotify && Notification.permission === 'granted' && document.hidden && goldDay && !simulated) {
    navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({ type: 'check', day: goldDay }));
  }

  // ---------- ?debug: reminder diagnostics ----------
  // Open the app with ?debug (or tap the title 5 times) to see whether background wake-ups happen
  // and to send a test notification.

  async function showDebugPanel() {
    const panel = document.createElement('section');
    panel.className = 'debug-panel';
    panel.innerHTML = '<h2>Reminder diagnostics</h2><dl></dl>' +
      '<div class="debug-actions"><button type="button" data-act="test">Test notification</button>' +
      '<button type="button" data-act="refresh">Refresh</button>' +
      '<button type="button" data-act="close">Close</button></div>';
    document.body.appendChild(panel);
    const list = panel.querySelector('dl');
    const fmt = (iso) => (iso ? new Date(iso).toLocaleString() : 'never');

    async function render() {
      const rows = [
        ['Installed app', isInstalled() ? 'yes' : 'no'],
        ['Notifications', canNotify ? Notification.permission : 'not supported'],
        ['Periodic sync supported', canRemindDaily ? 'yes' : 'no'],
      ];
      let status = {};
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        rows.push(['Service worker', reg?.active ? 'active' : 'not active']);
        if (canRemindDaily) {
          try {
            const perm = await navigator.permissions.query({ name: 'periodic-background-sync' });
            rows.push(['Background sync permission', perm.state]);
          } catch { rows.push(['Background sync permission', 'unknown']); }
        }
        if (reg && 'periodicSync' in reg) {
          const tags = await reg.periodicSync.getTags().catch(() => []);
          rows.push(['Daily sync registered', tags.includes('new-door') ? 'yes' : 'no']);
        }
        if (reg?.active) {
          status = await new Promise((resolve) => {
            const onMsg = (e) => {
              if (e.data?.type !== 'status') return;
              navigator.serviceWorker.removeEventListener('message', onMsg);
              resolve(e.data);
            };
            navigator.serviceWorker.addEventListener('message', onMsg);
            reg.active.postMessage({ type: 'status' });
            setTimeout(() => resolve({}), 2000);
          });
        }
      }
      rows.push(
        ['Last background wake-up', fmt(status.lastSync)],
        ['Last notification shown', fmt(status.lastShown)],
        ['Last announced door', status.lastDay || 'none'],
        ['Cache version', status.cache || '–'],
      );
      list.replaceChildren(...rows.flatMap(([k, v]) => {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        return [dt, dd];
      }));
    }

    panel.addEventListener('click', async (e) => {
      const act = e.target.closest('button')?.dataset.act;
      if (act === 'close') panel.remove();
      if (act === 'refresh') render();
      if (act === 'test') {
        if (!canNotify) return showToast('This browser does not support notifications.');
        if (await Notification.requestPermission() !== 'granted') {
          return showToast('Notifications are blocked – allow them in the site settings.');
        }
        if (Notification.permission === 'granted') enableDailyReminder().catch(() => {});
        (await navigator.serviceWorker.ready).active?.postMessage({ type: 'test' });
        setTimeout(render, 1000);
      }
    });
    render();
  }

  if (new URLSearchParams(location.search).has('debug')) {
    window.addEventListener('load', () => showDebugPanel().catch(() => {}));
  }

  // The installed app has no address bar: tapping the title 5 times also opens it
  let titleTaps = [];
  document.querySelector('.page-title').addEventListener('click', () => {
    const now = Date.now();
    titleTaps = [...titleTaps.filter((t) => now - t < 3000), now];
    if (titleTaps.length >= 5 && !document.querySelector('.debug-panel')) {
      titleTaps = [];
      showDebugPanel().catch(() => {});
    }
  });

  // ---------- intro (initial setup, until it was completed once) ----------
  // 1 credits → 2 "install as app" (skipped inside the installed app)
  //           → 3 "daily reminder?" → close

  const STORAGE_INTRO = `advent-${YEAR}-intro-seen`;
  const intro = document.getElementById('intro');
  const introSteps = [1, 2, 3].map((n) => document.getElementById(`intro-step-${n}`));
  const installed = isInstalled();

  let introSeen = false;
  try { introSeen = localStorage.getItem(STORAGE_INTRO) === '1'; } catch { /* ignore */ }
  // ?intro in the URL always shows the intro (handy for testing).
  if (new URLSearchParams(location.search).has('intro')) introSeen = false;

  const nextStep = installed ? 3 : 2;
  installManual.hidden = installed;
  // Browsers without background wake-ups get an honest note about the limitation
  document.getElementById('notify-limited').hidden = canRemindDaily;
  // Android puts the browser to sleep unless it is excluded from battery optimization
  document.getElementById('notify-android').hidden = !/Android/i.test(navigator.userAgent);

  const showStep = (n) => {
    introSteps.forEach((step, i) => { step.hidden = i !== n - 1; });
    introSteps[n - 1].querySelector('.intro-start').focus();
    redrawFns.get(intro.querySelector('.gframe'))?.(); // the card changed its height
  };

  // Only finishing step 3 completes the setup – Esc must not skip it
  intro.addEventListener('cancel', (event) => event.preventDefault());

  document.getElementById('intro-continue').addEventListener('click', () => showStep(nextStep));
  document.getElementById('install-continue').addEventListener('click', () => showStep(3));

  // "Remind me": ask right inside the click, so the browser shows its prompt
  document.getElementById('notify-yes').addEventListener('click', () => {
    if (!canNotify) {
      // iOS only offers notifications inside the Home Screen app
      showToast(isIOS && !installed
        ? 'Add the calendar to your Home Screen first, then turn on reminders in the app.'
        : 'Sorry – this browser does not support notifications.');
      return;
    }
    if (Notification.permission === 'denied') {
      showToast('Notifications are blocked – allow them in the site settings of your browser.');
      return;
    }
    Notification.requestPermission().then((result) => {
      if (result !== 'granted') return;
      enableDailyReminder().then((daily) => showToast(daily
        ? 'Lovely! You will get a reminder when a new door opens.'
        : isIOS
          ? 'Notifications are on – they arrive while the calendar is open.'
          : 'Notifications are on – install the app in Chrome or Edge for daily reminders.'))
        .catch(() => {});
    }).catch(() => {});
  });

  // Falling snow behind the intro and the heart view.
  function fillSnow(snow) {
    for (let i = 0; i < 45; i++) {
      const f = document.createElement('span');
      f.className = 'flake';
      f.textContent = Math.random() < 0.3 ? '❄' : '•';
      f.style.left = `${Math.random() * 100}%`;
      f.style.setProperty('--s', `${6 + Math.random() * 14}px`);
      f.style.setProperty('--o', (0.4 + Math.random() * 0.6).toFixed(2));
      f.style.setProperty('--d', `${8 + Math.random() * 10}s`);
      f.style.setProperty('--delay', `${-Math.random() * 18}s`);
      f.style.setProperty('--drift', `${-30 + Math.random() * 60}px`);
      snow.appendChild(f);
    }
  }
  fillSnow(lightbox.querySelector('.snow'));
  fillSnow(album.querySelector('.snow'));

  if (!introSeen && typeof intro.showModal === 'function') {
    fillSnow(intro.querySelector('.snow'));
    intro.addEventListener('close', () => {
      try { localStorage.setItem(STORAGE_INTRO, '1'); } catch { /* ignore */ }
    });
    intro.showModal();
  }

  // Shortcut: ?album in the URL opens the album dialog right away (on top of the intro).
  if (params.has('album')) openAlbum();

  // ---------- init ----------

  const fragment = document.createDocumentFragment();
  shuffle(Array.from({ length: TOTAL }, (_, i) => i + 1)).forEach((n) => fragment.appendChild(createDoor(n)));
  calendar.appendChild(fragment);

  layout();
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(calendar);
  else window.addEventListener('resize', layout);

  // Reload at midnight so the next door starts glowing without a manual refresh.
  const midnight = new Date();
  midnight.setHours(24, 0, 5, 0);
  if (!new URLSearchParams(location.search).has('day')) {
    setTimeout(() => location.reload(), midnight - new Date());
  }

  // ---------- installable app (PWA) ----------

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
    });
  }
})();
