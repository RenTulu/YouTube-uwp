// YouTube TV helper: controller + keyboard support, ad blocking, SponsorBlock, hide Shorts,
// Favorites, Watch Later, and an on-screen settings menu (the ReVanced Menu).
(() => {
  'use strict';
  if (window.top !== window) return;          // main page only, not iframes
  if (window.__ytPatched) return;
  window.__ytPatched = true;

  const nativeParse = JSON.parse;

  // ===================== safety net: one broken feature must never take the rest down =====================
  const errLog = [];
  const errCount = {};
  function logErr(name, e) {
    errLog.push(name + ': ' + String((e && e.message) || e).slice(0, 120));
    if (errLog.length > 30) errLog.shift();
  }
  function guard(name, fn, limit) {
    const max = limit || 25;
    return function () {
      if ((errCount[name] || 0) >= max) return undefined;     // switched off after too many errors
      try { return fn.apply(this, arguments); }
      catch (e) {
        errCount[name] = (errCount[name] || 0) + 1;
        logErr(name, e);
        if (errCount[name] === max) { try { toast('The "' + name + '" feature was turned off after repeated errors', 6000); } catch (x) {} }
        return undefined;
      }
    };
  }
  function every(name, ms, fn) { setInterval(guard(name, fn), ms); }

  // ===================== settings =====================
  const DEFAULTS = {
    ads: true, adFallback: true, shorts: true,
    sb: true, sbIntro: false, sbOutro: false, sbPreview: false, sbMusic: false, sbToast: true,
    speed: '1x', loop: false, seekStep: '10s', padSeek: false, sleep: 'Off', padSpeed: 'Normal', stillWatching: false,
    favRoute: 'A',
    menuKey: 'F2', favKey: 'F3', laterKey: 'F10', menuPad: 'View', favPad: 'R3', laterPad: 'Off',
    menuTheme: 'White', menuSize: 'Medium', clock: 'Off',
    shortcuts: 'While watching', titleToast: false, pauseMenu: false, progressBar: false,
    updateCheck: true, hint: true,
  };
  const S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, nativeParse(localStorage.getItem('ytw_settings') || '{}')); } catch (e) {}
  S.sleep = 'Off';                               // the sleep timer only lasts for this session
  function saveSettings() { try { localStorage.setItem('ytw_settings', JSON.stringify(S)); } catch (e) {} }

  // [key, label, options]  ('#Name' = section heading, options = cycle through values, ACTIONS = buttons)
  const ITEMS = [
    ['#Ads and feed'],
    ['ads', 'Block ads (also removes sponsored tiles from the feed)'],
    ['adFallback', 'Backup ad skipper (if an ad still gets through)'],
    ['shorts', 'Hide Shorts'],
    ['#SponsorBlock'],
    ['sb', 'Skip sponsors, self-promo and reminders'],
    ['sbIntro', 'Skip intros'],
    ['sbOutro', 'Skip outros / end cards'],
    ['sbPreview', 'Skip previews and recaps'],
    ['sbMusic', 'Skip non-music parts of music videos'],
    ['sbToast', 'Show a "Skipped" message'],
    ['#Playback'],
    ['speed', 'Default playback speed', ['1x', '1.25x', '1.5x', '1.75x', '2x']],
    ['loop', 'Loop the current video'],
    ['seekStep', 'Seek step (LB / RB)', ['5s', '10s', '15s', '30s']],
    ['padSeek', 'Controller: LB / RB seek back / forward'],
    ['sleep', 'Sleep timer (pauses the video)', ['Off', 'End of video', '15 min', '30 min', '60 min', '90 min', '120 min']],
    ['padSpeed', 'Controller scroll speed', ['Slow', 'Normal', 'Fast']],
    ['shortcuts', 'Keyboard shortcuts (Space J K L M I T 0-9 and < >)', ['While watching', 'Always', 'Off']],
    ['titleToast', 'Show the video title when a video starts'],
    ['pauseMenu', 'Pause the video while a menu is open'],
    ['stillWatching', 'Dismiss "Are you still watching?" (experimental)'],
    ['#Favorites and Watch Later'],
    ['openFavs', 'Open the Favorites menu'],
    ['openLater', 'Open the Watch Later menu'],
    ['favRoute', 'Channel route (experimental: try A, B or C if opening fails)', ['A', 'B', 'C']],
    ['showUrl', 'Show the current address (for debugging)'],
    ['clearData', 'Clear Favorites and Watch Later'],
    ['#Keys and buttons'],
    ['menuKey', 'Keyboard key that opens this menu', ['F2', 'F4', 'F6', 'F8']],
    ['favKey', 'Keyboard key that opens Favorites', ['F3', 'F5', 'F7', 'F9']],
    ['laterKey', 'Keyboard key that opens Watch Later', ['F10', 'F11', 'F12', 'F1']],
    ['menuPad', 'Controller button that opens this menu', ['View', 'Menu', 'L3', 'Off']],
    ['favPad', 'Controller button that opens Favorites', ['R3', 'L3', 'Menu', 'Off']],
    ['laterPad', 'Controller button that opens Watch Later', ['Off', 'R3', 'L3', 'Menu']],
    ['#Look and feel'],
    ['menuTheme', 'Menu highlight color', ['White', 'Red', 'Blue', 'Green']],
    ['menuSize', 'Menu size', ['Small', 'Medium', 'Large']],
    ['clock', 'Show a clock on screen', ['Off', 'Top right', 'Top left', 'Bottom right']],
    ['progressBar', 'Show a thin progress bar at the bottom'],
    ['#Other'],
    ['openSupport', 'Support server (QR code)'],
    ['updateCheck', 'Check for a new version at startup'],
    ['checkNow', 'Check for updates now'],
    ['showErrors', 'Show recent errors (for troubleshooting)'],
    ['hint', 'Show the startup hint'],
    ['reset', 'Reset all settings to defaults'],
  ];
  const isHeader = (i) => ITEMS[i][0].charAt(0) === '#';
  const ACTIONS = ['reset', 'openFavs', 'openLater', 'showUrl', 'clearData', 'checkNow', 'showErrors', 'openSupport'];
  const PAD_KEYS = ['menuPad', 'favPad', 'laterPad'];

  // ===================== ad + shorts removal (strips data before the UI sees it) =====================
  function isShort(it) {
    if (!it || typeof it !== 'object') return false;
    if (it.reelShelfRenderer || it.reelItemRenderer || it.shortsLockupViewModel) return true;
    const t = it.tileRenderer;
    return !!(t && t.contentType === 'TILE_CONTENT_TYPE_SHORTS');
  }
  function isAdItem(it) {
    return !!(it && typeof it === 'object' &&
      (it.adSlotRenderer || it.promotedSponsorRenderer || it.compactPromotedItemRenderer ||
       it.displayAdRenderer || it.promotedVideoRenderer));
  }
  function stripItems(o, depth) {
    if (!o || typeof o !== 'object' || depth > 14) return;
    if (Array.isArray(o)) {
      for (let i = o.length - 1; i >= 0; i--) {
        const it = o[i];
        if ((S.shorts && isShort(it)) || (S.ads && isAdItem(it))) o.splice(i, 1);
        else stripItems(it, depth + 1);
      }
    } else {
      for (const k in o) { const v = o[k]; if (v && typeof v === 'object') stripItems(v, depth + 1); }
    }
  }
  function stripAds(r) {
    if (r.adPlacements) r.adPlacements = [];
    if (r.playerAds) r.playerAds = false;
    if (r.adSlots) r.adSlots = [];
    if (r.paidContentOverlay) r.paidContentOverlay = null;
  }

  // The channel and video being watched (read from the player data), used by Favorites and Watch Later.
  const CH_RE = /^UC[\w-]{22}$/;
  const VID_RE = /^[\w-]{11}$/;
  let lastChannel = null, lastVideo = null;
  function nameFrom(r) {
    const d = r && r.videoDetails;
    const mf = r && r.microformat && r.microformat.playerMicroformatRenderer;
    return String((d && d.author) || (mf && mf.ownerChannelName) || '').slice(0, 60);
  }
  function titleFrom(r) {
    const d = r && r.videoDetails;
    const mf = r && r.microformat && r.microformat.playerMicroformatRenderer;
    const mt = mf && mf.title && (mf.title.simpleText || '');
    return String((d && d.title) || mt || '').slice(0, 100);
  }
  function noteChannel(r) {
    const d = r && r.videoDetails;
    if (!d) return;
    if (typeof d.channelId === 'string' && CH_RE.test(d.channelId)) {
      const n = nameFrom(r);
      if (!lastChannel || lastChannel.id !== d.channelId) lastChannel = { id: d.channelId, name: n };
      else if (n) lastChannel.name = n;
    }
    if (typeof d.videoId === 'string' && VID_RE.test(d.videoId)) {
      lastVideo = { id: d.videoId, title: titleFrom(r), channel: nameFrom(r) };
    }
  }

  // Some data has no channel name in the player details. When a channel has no name yet, look through
  // other responses for a link to that channel (a text run that points at it) and use its text.
  let nameScans = 0;
  function wantedIds() {
    const ids = {};
    let any = false;
    if (lastChannel && !lastChannel.name) { ids[lastChannel.id] = true; any = true; }
    favs.forEach((f) => { if (!f.name) { ids[f.id] = true; any = true; } });
    return any ? ids : null;
  }
  function scanNames(o, want, found, depth, budget) {
    if (!o || typeof o !== 'object' || depth > 14 || budget.n-- <= 0) return;
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) scanNames(o[i], want, found, depth + 1, budget); return; }
    const be = o.navigationEndpoint && o.navigationEndpoint.browseEndpoint;
    if (be && want[be.browseId] && typeof o.text === 'string' && o.text.trim()) found[be.browseId] = o.text.trim().slice(0, 60);
    for (const k in o) { const v = o[k]; if (v && typeof v === 'object') scanNames(v, want, found, depth + 1, budget); }
  }
  function fillNames(r) {
    if (nameScans > 400) return;
    const want = wantedIds();
    if (!want) return;
    nameScans++;
    const found = {};
    scanNames(r, want, found, 0, { n: 30000 });
    let changed = false;
    if (lastChannel && !lastChannel.name && found[lastChannel.id]) lastChannel.name = found[lastChannel.id];
    favs.forEach((f) => { if (!f.name && found[f.id]) { f.name = found[f.id]; changed = true; } });
    if (changed) { saveFavs(); if (favOpen) renderFav(); }
  }
  function showName(f) { return f.name || ('Unnamed channel (' + f.id.slice(2, 8) + ')'); }

  function cleanResponse(r) {
    if (!r || typeof r !== 'object') return r;
    noteChannel(r);
    if (r.playerResponse && typeof r.playerResponse === 'object') noteChannel(r.playerResponse);
    fillNames(r);
    if (S.ads) {
      stripAds(r);
      if (r.playerResponse && typeof r.playerResponse === 'object') stripAds(r.playerResponse);
    }
    if ((S.shorts || S.ads) && (r.contents || r.onResponseReceivedActions || r.continuationContents)) stripItems(r, 0);
    return r;
  }
  JSON.parse = function () {
    const r = nativeParse.apply(this, arguments);
    try { return cleanResponse(r); } catch (e) { logErr('data', e); return r; }
  };

  // ===================== no mouse cursor inside the page =====================
  (function hidePageCursor() {
    const css = 'html, html * { cursor: none !important; }';
    function add() {
      if (document.getElementById('ytw-nocursor')) return true;
      const host = document.head || document.documentElement;
      if (!host) return false;
      const st = document.createElement('style');
      st.id = 'ytw-nocursor';
      st.textContent = css;
      host.appendChild(st);
      return true;
    }
    try { if (!add()) document.addEventListener('DOMContentLoaded', add); } catch (e) {}
  })();

  // ===================== helpers =====================
  const KEYCODES = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ' ': 32, PageUp: 33, PageDown: 34, Home: 36, End: 35 };
  function fire(type, key) {
    const keyCode = KEYCODES[key] || (key && key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);
    const ev = new KeyboardEvent(type, { key, code: key, keyCode, which: keyCode, bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'keyCode', { get: () => keyCode });
    Object.defineProperty(ev, 'which', { get: () => keyCode });
    (document.activeElement || document.body).dispatchEvent(ev);
  }
  function tap(key) { fire('keydown', key); fire('keyup', key); }
  window.__ytBack = () => tap('Escape');       // called from C# for the controller B button
  // Keyboard keys can arrive twice on Xbox: once from the page, and once from the app
  // when the WebView does not have focus. Ignore the app copy if the page already saw it.
  const lastTrustedKey = { key: '', at: 0 };
  let fromAppKeyboard = false;
  window.__ytNavKey = (name, shift) => {
    if (!name) return;
    if (lastTrustedKey.key === name && Date.now() - lastTrustedKey.at < 120) return;
    fromAppKeyboard = true;
    try {
      if (name === 'Tab' && shift) {
        const ev = new KeyboardEvent('keydown', { key: 'Tab', code: 'Tab', keyCode: 9, which: 9, shiftKey: true, bubbles: true, cancelable: true });
        (document.activeElement || document.body).dispatchEvent(ev);
        return;
      }
      tap(name);
    } finally { fromAppKeyboard = false; }
  };

  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const mm = h ? String(m).padStart(2, '0') : String(m);
    return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
  }
  function currentVideoId() {
    const m = /[?&]v=([\w-]{11})/.exec(location.href);
    return m ? m[1] : null;
  }
  function seekStep() { return parseInt(S.seekStep, 10) || 10; }
  // True when the person is typing, for example in the search box, so shortcuts must stay out of the way.
  function isTyping() {
    const el = document.activeElement;
    if (el) {
      const tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
      const role = el.getAttribute && el.getAttribute('role');
      if (role === 'textbox' || role === 'searchbox' || role === 'combobox') return true;
    }
    return /search/i.test(location.hash || '');
  }

  let toastEl, toastTimer;
  function toast(msg, ms) {
    if (!document.body) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.style.cssText = 'position:fixed;left:3%;bottom:6%;max-width:70%;padding:14px 22px;background:rgba(20,20,20,.92);' +
        'color:#fff;font:600 26px Roboto,Arial,sans-serif;border-radius:12px;z-index:2147483647;pointer-events:none;' +
        'transition:opacity .25s;opacity:0;';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; }, ms || 2200);
  }

  // ===================== look and feel (shared by every menu) =====================
  const THEMES = { White: ['#ffffff', '#111111'], Red: ['#ff3b3b', '#ffffff'], Blue: ['#3ea6ff', '#06121f'], Green: ['#2ecc71', '#04170c'] };
  const SIZES = { Small: 0.85, Medium: 1, Large: 1.2 };
  function selCss(on) {
    const t = THEMES[S.menuTheme] || THEMES.White;
    return on ? 'background:' + t[0] + ';color:' + t[1] + ';' : 'background:rgba(255,255,255,.08);';
  }
  function applySize(el) {
    if (!el) return;
    const z = SIZES[S.menuSize] || 1;
    el.style.zoom = String(z);
    el.style.maxHeight = (88 / z) + 'vh';          // zoom scales lengths too, so keep the panel inside the screen
  }
  function makePanel() {
    const el = document.createElement('div');
    // overflow:hidden + transform scrolling: YouTube TV resets every element's scrollTop to 0,
    // so a normal overflow:auto panel cannot stay scrolled.
    el.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(80%,900px);padding:28px 32px;' +
      'background:rgba(24,24,24,.97);color:#fff;font-family:Roboto,Arial,sans-serif;border-radius:18px;z-index:2147483647;' +
      'max-height:90vh;overflow:hidden;box-sizing:border-box;box-shadow:0 10px 60px rgba(0,0,0,.7);';
    el._scroll = 0;
    document.body.appendChild(el);
    return el;
  }
  function panelHost(el) { return (el && el._list) || el; }
  function clearPanel(el, titleText) {
    el._scroll = el._scroll || 0;                  // remember where the list was scrolled to
    while (el.firstChild) el.removeChild(el.firstChild);   // (innerHTML is blocked by YouTube's Trusted Types)
    const title = document.createElement('div');
    title.textContent = titleText;
    title.style.cssText = 'font-size:32px;font-weight:700;margin-bottom:12px;';
    el.appendChild(title);
    const view = document.createElement('div');
    view.style.cssText = 'overflow:hidden;position:relative;';
    const list = document.createElement('div');
    list.style.cssText = 'position:relative;';
    view.appendChild(list);
    el.appendChild(view);
    el._title = title;
    el._view = view;
    el._list = list;
    el._thumb = null;
    applySize(el);
  }
  function maxScroll(el) {
    if (!el || !el._view || !el._list) return 0;
    return Math.max(0, el._list.offsetHeight - el._view.clientHeight);
  }
  function setScroll(el, y) {
    if (!el || !el._view || !el._list) return;
    const max = maxScroll(el);
    el._scroll = Math.max(0, Math.min(max, y || 0));
    el._list.style.transform = 'translateY(' + (-el._scroll) + 'px)';
    if (el._thumb) {
      const viewH = el._view.clientHeight || 1;
      const listH = el._list.offsetHeight || 1;
      if (max <= 0) { el._thumb.style.display = 'none'; return; }
      el._thumb.style.display = 'block';
      const thumbH = Math.max(28, Math.round(viewH * viewH / listH));
      const travel = Math.max(0, viewH - thumbH);
      const top = max ? Math.round((el._scroll / max) * travel) : 0;
      el._thumb.style.height = thumbH + 'px';
      el._thumb.style.transform = 'translateY(' + top + 'px)';
    }
  }
  function fitViewport(el) {
    if (!el || !el._view || !el._list) return;
    applySize(el);
    const z = SIZES[S.menuSize] || 1;
    const maxLayout = (window.innerHeight * 0.88) / z;
    const cs = window.getComputedStyle(el);
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const titleH = el._title ? el._title.offsetHeight + 12 : 0;
    const avail = Math.max(120, Math.round(maxLayout - pad - titleH));
    const listH = el._list.offsetHeight;
    el._view.style.height = Math.min(avail, Math.max(listH, 1)) + 'px';
    if (!el._thumb) {
      const thumb = document.createElement('div');
      thumb.style.cssText = 'position:absolute;top:0;right:2px;width:6px;border-radius:6px;background:rgba(255,255,255,.35);pointer-events:none;';
      el._view.appendChild(thumb);
      el._thumb = thumb;
    }
  }
  // Sizes the clipped viewport, restores the saved offset, and keeps the highlighted row on screen.
  function finishPanel(el, row) {
    fitViewport(el);
    setScroll(el, el._scroll || 0);
    if (!row || !el._view) return;
    const pad = 14, top = row.offsetTop, bottom = top + row.offsetHeight;
    const viewH = el._view.clientHeight;
    if (top < 80) setScroll(el, 0);                                               // near the top: show the title too
    else if (top - pad < el._scroll) setScroll(el, Math.max(0, top - pad));
    else if (bottom + pad > el._scroll + viewH) setScroll(el, bottom + pad - viewH);
  }
  function addRow(el, left, right, on) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;gap:40px;padding:10px 16px;margin:4px 0;border-radius:10px;font-size:24px;' + selCss(on);
    const l = document.createElement('span'); l.textContent = left;
    const r = document.createElement('span'); r.textContent = right; r.style.fontWeight = '700';
    row.appendChild(l); row.appendChild(r);
    panelHost(el).appendChild(row);
    return row;
  }
  function addNote(el, text, size, top) {
    const n = document.createElement('div');
    n.textContent = text;
    n.style.cssText = 'margin-top:' + (top || 12) + 'px;font-size:' + (size || 20) + 'px;opacity:.7;';
    panelHost(el).appendChild(n);
    return n;
  }
  function openPanel() {
    if (menuOpen) return menuEl;
    if (favOpen) return favEl;
    if (laterOpen) return laterEl;
    if (supportOpen) return supportEl;
    return null;
  }
  function scrollOpenPanel(dy) {
    const el = openPanel();
    if (el) setScroll(el, (el._scroll || 0) + dy);
  }

  // ===================== pause while a menu is open (optional) =====================
  let pausedByMenu = false;
  function overlayOpened() {
    if (!S.pauseMenu) return;
    const v = document.querySelector('video');
    if (v && !v.paused && !pausedByMenu) { v.pause(); pausedByMenu = true; }
  }
  function overlayClosed() {
    setTimeout(() => {
      if (menuOpen || favOpen || laterOpen || !pausedByMenu) return;
      pausedByMenu = false;
      const v = document.querySelector('video');
      if (v && v.paused) v.play();
    }, 150);
  }

  // ===================== settings menu =====================
  let menuEl, menuOpen = false, sel = 1;
  function renderMenu() {
    if (!menuEl) return;
    clearPanel(menuEl, 'ReVanced Menu');
    let selRow = null;
    ITEMS.forEach(([key, label, opts], i) => {
      if (key.charAt(0) === '#') {
        const h = document.createElement('div');
        h.textContent = key.slice(1).toUpperCase();
        h.style.cssText = 'margin:14px 0 2px;font-size:18px;font-weight:700;letter-spacing:2px;opacity:.55;';
        panelHost(menuEl).appendChild(h);
        return;
      }
      const value = ACTIONS.indexOf(key) >= 0 ? '' : (opts ? String(S[key]) : (S[key] ? 'ON' : 'OFF'));
      const row = addRow(menuEl, label, value, i === sel);
      if (i === sel) selRow = row;
    });
    addNote(menuEl, 'Up/Down/Tab: choose   Enter/A: toggle   Back/Esc: close');
    finishPanel(menuEl, selRow);
  }
  let clearArmed = 0;
  function toggleItem(i) {
    const key = ITEMS[i][0], opts = ITEMS[i][2];
    if (key.charAt(0) === '#') return;
    if (key === 'openFavs') { closeMenu(); openFav(); return; }
    if (key === 'openLater') { closeMenu(); openLater(); return; }
    if (key === 'openSupport') { closeMenu(); openSupport(); return; }
    if (key === 'showUrl') { closeMenu(); toast(location.hash || location.href, 9000); return; }
    if (key === 'checkNow') {
      closeMenu();
      requestUpdateCheck(true);
      if (hasBridge) toast('Checking for updates...', 2000);
      return;
    }
    if (key === 'showErrors') {
      closeMenu();
      toast(errLog.length ? errLog.length + ' error(s). Last: ' + errLog[errLog.length - 1] : 'No errors so far', 9000);
      return;
    }
    if (key === 'clearData') {
      if (Date.now() - clearArmed < 5000) {
        favs = []; later = []; saveFavs(); saveLater(); clearArmed = 0;
        toast('Cleared Favorites and Watch Later', 2500);
      } else {
        clearArmed = Date.now();
        toast('Press again within 5 seconds to clear Favorites and Watch Later', 5000);
      }
      return;
    }
    if (key === 'reset') {
      Object.assign(S, DEFAULTS);
    } else if (opts) {
      S[key] = opts[(opts.indexOf(S[key]) + 1) % opts.length];
    } else {
      S[key] = !S[key];
    }
    if (PAD_KEYS.indexOf(key) >= 0 && S[key] !== 'Off') {
      // one button cannot open two menus: the one you just changed wins
      PAD_KEYS.forEach((k) => { if (k !== key && S[k] === S[key]) S[k] = 'Off'; });
    }
    if (key === 'speed' || key === 'reset') speedFor = null;     // re-apply the default speed
    if (key === 'sleep' || key === 'reset') setSleep();
    if (key === 'menuSize' || key === 'reset') applySize(menuEl);
    if (key === 'clock' || key === 'reset') tickClock();
    saveSettings();
    renderMenu();
  }
  function openMenu() {
    if (!document.body) return;
    if (!menuEl) menuEl = makePanel();
    if (supportOpen) closeSupport();
    if (favOpen) closeFav();
    if (laterOpen) closeLater();
    menuEl.style.display = 'block';
    menuOpen = true;
    renderMenu();
    overlayOpened();
  }
  function closeMenu() { menuOpen = false; if (menuEl) menuEl.style.display = 'none'; overlayClosed(); }
  let lastMenuToggle = 0;
  function toggleMenu() {
    const now = Date.now();
    if (now - lastMenuToggle < 400) return;       // the app and the page can both report the same key press
    lastMenuToggle = now;
    menuOpen ? closeMenu() : openMenu();
  }
  window.__ytMenu = toggleMenu;
  // Called from C# with a key or button name such as 'F4' or 'View', in case the page did not get it.
  window.__ytKeyName = (name) => {
    if (name === S.menuKey || name === S.menuPad) toggleMenu();
    else if (name === S.favKey || name === S.favPad) toggleFav();
    else if (name === S.laterKey || name === S.laterPad) toggleLater();
  };
  const PAD_BUTTONS = { View: 8, Menu: 9, L3: 10, R3: 11 };
  const padPrev = {};
  function hintText() {
    const f = (a, b) => [a, b].filter((x) => x && x !== 'Off').join(' or ') || 'not set';
    return 'ReVanced menu: ' + f(S.menuPad, S.menuKey) + '.   Favorites: ' + f(S.favPad, S.favKey) +
      '.   Watch Later: ' + f(S.laterPad, S.laterKey);
  }

  // ===================== Favorites menu =====================
  const ROUTES = { A: '#/browse?c={id}', B: '#/browse?browseId={id}', C: '#/channel/{id}' };
  const FAV_SPEEDS = ['Default', '0.75x', '1x', '1.25x', '1.5x', '1.75x', '2x'];
  let favs = [];
  try {
    const raw = nativeParse(localStorage.getItem('ytw_favs') || '[]');
    if (Array.isArray(raw)) {
      favs = raw.filter((f) => f && CH_RE.test(f.id)).map((f) => ({
        id: f.id,
        name: (f.name && f.name !== 'Channel') ? String(f.name).slice(0, 60) : '',
        speed: FAV_SPEEDS.indexOf(f.speed) >= 0 ? f.speed : 'Default',
      }));
    }
  } catch (e) {}
  function saveFavs() { try { localStorage.setItem('ytw_favs', JSON.stringify(favs)); } catch (e) {} }

  let favEl, favOpen = false, favSel = 0, lastFavToggle = 0;
  function favRows() { return [{ add: true }].concat(favs); }
  function renderFav() {
    if (!favEl) return;
    clearPanel(favEl, 'Favorites');
    const rows = favRows();
    if (favSel >= rows.length) favSel = rows.length - 1;
    let selRow = null;
    rows.forEach((f, i) => {
      const left = f.add
        ? (lastChannel ? 'Add: ' + showName(lastChannel) : 'Add the channel you are watching (start a video first)')
        : showName(f);
      const right = f.add ? '+' : (f.speed && f.speed !== 'Default' ? f.speed : '');
      const row = addRow(favEl, left, right, i === favSel);
      if (i === favSel) selRow = row;
    });
    if (!favs.length) addNote(favEl, 'No favorites yet. Play a video, open this menu and choose Add.', 20, 10);
    addNote(favEl, 'Enter/A: open or add   X/Delete: remove   Left/Right: speed for this channel   Back/Esc: close');
    finishPanel(favEl, selRow);
  }
  function openFav() {
    if (!document.body) return;
    if (!favEl) favEl = makePanel();
    if (supportOpen) closeSupport();
    if (menuOpen) closeMenu();
    if (laterOpen) closeLater();
    favEl.style.display = 'block';
    favOpen = true;
    favSel = favs.length ? 1 : 0;
    renderFav();
    overlayOpened();
  }
  function closeFav() { favOpen = false; if (favEl) favEl.style.display = 'none'; overlayClosed(); }
  function toggleFav() {
    const now = Date.now();
    if (now - lastFavToggle < 400) return;
    lastFavToggle = now;
    favOpen ? closeFav() : openFav();
  }
  window.__ytFav = toggleFav;
  function openChannel(f) {
    const tpl = ROUTES[S.favRoute] || ROUTES.A;
    closeFav();
    toast('Opening ' + showName(f) + '...', 2000);
    location.hash = tpl.replace('{id}', encodeURIComponent(f.id));
  }
  function activateFav() {
    const f = favRows()[favSel];
    if (!f) return;
    if (f.add) {
      if (!lastChannel) { toast('Play a video first, then add its channel', 3000); return; }
      if (favs.some((x) => x.id === lastChannel.id)) { toast('Already in your favorites', 2000); return; }
      favs.push({ id: lastChannel.id, name: lastChannel.name || '', speed: 'Default' });
      saveFavs();
      toast('Added ' + showName(lastChannel), 2000);
      renderFav();
    } else {
      openChannel(f);
    }
  }
  function removeFav() {
    const f = favRows()[favSel];
    if (!f || f.add) return;
    favs = favs.filter((x) => x.id !== f.id);
    saveFavs();
    toast('Removed ' + showName(f), 2000);
    renderFav();
  }
  function cycleFavSpeed(dir) {
    const f = favRows()[favSel];
    if (!f || f.add) return;
    const i = FAV_SPEEDS.indexOf(f.speed || 'Default');
    f.speed = FAV_SPEEDS[(i + dir + FAV_SPEEDS.length) % FAV_SPEEDS.length];
    saveFavs();
    speedFor = null;
    renderFav();
  }

  // ===================== Watch Later (videos saved on this console) =====================
  let later = [];
  try {
    const raw = nativeParse(localStorage.getItem('ytw_later') || '[]');
    if (Array.isArray(raw)) {
      later = raw.filter((v) => v && VID_RE.test(v.id)).map((v) => ({
        id: v.id, title: String(v.title || '').slice(0, 100), channel: String(v.channel || '').slice(0, 60), t: Number(v.t) || 0,
      }));
    }
  } catch (e) {}
  function saveLater() { try { localStorage.setItem('ytw_later', JSON.stringify(later)); } catch (e) {} }

  let laterEl, laterOpen = false, laterSel = 0, lastLaterToggle = 0, pendingSeek = null;
  function laterRows() { return [{ add: true }].concat(later); }
  function currentTitle() {
    const id = currentVideoId();
    return (lastVideo && id && lastVideo.id === id) ? lastVideo.title : '';
  }
  function renderLater() {
    if (!laterEl) return;
    clearPanel(laterEl, 'Watch Later');
    const rows = laterRows();
    if (laterSel >= rows.length) laterSel = rows.length - 1;
    const cur = currentVideoId();
    let selRow = null;
    rows.forEach((v, i) => {
      let left, right;
      if (v.add) {
        left = cur ? 'Add: ' + (currentTitle() || 'this video') : 'Add the video you are watching (play a video first)';
        right = '+';
      } else {
        left = v.title || ('Video ' + v.id);
        right = v.t >= 10 ? fmt(v.t) : '';
      }
      const row = addRow(laterEl, left, right, i === laterSel);
      if (i === laterSel) selRow = row;
    });
    if (!later.length) addNote(laterEl, 'Nothing saved yet. Play a video, open this menu and choose Add. Your place in the video is saved too.', 20, 10);
    addNote(laterEl, 'Enter/A: play or add   X/Delete: remove   Back/Esc: close');
    finishPanel(laterEl, selRow);
  }
  function openLater() {
    if (!document.body) return;
    if (!laterEl) laterEl = makePanel();
    if (supportOpen) closeSupport();
    if (menuOpen) closeMenu();
    if (favOpen) closeFav();
    laterEl.style.display = 'block';
    laterOpen = true;
    laterSel = later.length ? 1 : 0;
    renderLater();
    overlayOpened();
  }
  function closeLater() { laterOpen = false; if (laterEl) laterEl.style.display = 'none'; overlayClosed(); }
  function toggleLater() {
    const now = Date.now();
    if (now - lastLaterToggle < 400) return;
    lastLaterToggle = now;
    laterOpen ? closeLater() : openLater();
  }
  window.__ytLater = toggleLater;
  function activateLater() {
    const v = laterRows()[laterSel];
    if (!v) return;
    if (v.add) {
      const id = currentVideoId();
      if (!id) { toast('Play a video first, then add it', 3000); return; }
      if (later.some((x) => x.id === id)) { toast('Already in Watch Later', 2000); return; }
      const vid = document.querySelector('video');
      const info = (lastVideo && lastVideo.id === id) ? lastVideo : { title: '', channel: '' };
      later.push({ id, title: info.title || '', channel: info.channel || '', t: vid ? Math.floor(vid.currentTime) || 0 : 0 });
      if (later.length > 100) later.shift();
      saveLater();
      toast('Saved to Watch Later', 2000);
      renderLater();
    } else {
      closeLater();
      const resume = v.t >= 10 ? v.t : 0;
      if (v.id === currentVideoId()) {
        const vid = document.querySelector('video');
        if (vid && resume) vid.currentTime = resume;
        toast('Already playing', 1500);
        return;
      }
      pendingSeek = resume ? { id: v.id, t: resume, until: Date.now() + 90000 } : null;
      toast('Opening ' + (v.title || 'video') + '...', 2000);
      location.hash = '#/watch?v=' + v.id;
    }
  }
  function removeLater() {
    const v = laterRows()[laterSel];
    if (!v || v.add) return;
    later = later.filter((x) => x.id !== v.id);
    saveLater();
    toast('Removed from Watch Later', 2000);
    renderLater();
  }

  // Jump a page at a time in long lists (PageUp / PageDown / Home / End, and LB / RB on the controller).
  function pageMenu(dir) {
    if (dir === 0) return;
    const target = Math.max(0, Math.min(ITEMS.length - 1, sel + dir));
    const step = dir > 0 ? 1 : -1;
    const ok = (i) => i >= 0 && i < ITEMS.length && !isHeader(i);
    for (let d = 0; d < ITEMS.length; d++) {          // nearest real row to the target, preferring the way we are going
      if (ok(target + step * d)) { sel = target + step * d; break; }
      if (ok(target - step * d)) { sel = target - step * d; break; }
    }
    renderMenu();
  }
  function pageFav(dir) { favSel = Math.max(0, Math.min(favRows().length - 1, favSel + dir)); renderFav(); }
  function pageLater(dir) { laterSel = Math.max(0, Math.min(laterRows().length - 1, laterSel + dir)); renderLater(); }
  function pageOpenList(dir) {
    if (menuOpen) pageMenu(dir); else if (favOpen) pageFav(dir); else if (laterOpen) pageLater(dir);
  }

  // ===================== support server (QR code) =====================
  const SUPPORT_URL = 'https://discord.gg/hcwQQN5zzj';
  const SUPPORT_QR = ["11111110100001110101001111111", "10000010010110010000101000001", "10111010100001000100001011101", "10111010011010011010101011101", "10111010001010011100001011101", "10000010101001101000101000001", "11111110101010101010101111111", "00000000010001000011000000000", "10100011011111011101100100101", "00000101110000001101101100011", "01110110111001101001100001101", "00101000101100111000011001000", "00100111111101100010101100001", "00000000100001100011111100011", "10100010001100010101011000001", "11011100101111000011101000000", "11010011101011011000101000001", "00110001000010001111001100111", "11101010010001101011001011001", "00000000011110111001100010000", "11011111110101100001111111010", "00000000100011100110100011101", "11111110101100010010101010001", "10000010000111000001100010010", "10111010011101011001111111000", "10111010001001001101100011110", "10111010110110001010110010011", "10000010011010011000111001000", "11111110111111101110110011001"];
  let supportEl, supportOpen = false;
// Byte-mode QR, ECC M, versions 1-10. Returns an array of '0'/'1' strings.
function qrMatrix(text) {
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;

  // version: [total codewords, ec codewords per block, group1 blocks, group1 data, group2 blocks, group2 data]
  const VER = {
    1: [26, 10, 1, 16, 0, 0],
    2: [44, 16, 1, 28, 0, 0],
    3: [70, 26, 1, 44, 0, 0],
    4: [100, 18, 2, 32, 0, 0],
    5: [134, 24, 2, 43, 0, 0],
    6: [172, 16, 4, 27, 0, 0],
    7: [196, 18, 4, 31, 0, 0],
    8: [242, 22, 2, 38, 2, 39],
    9: [292, 22, 3, 36, 2, 37],
    10: [346, 26, 4, 43, 1, 44],
  };
  const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };

  const bytes = [];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 128) bytes.push(c);
    else if (c < 2048) bytes.push(192 | (c >> 6), 128 | (c & 63));
    else bytes.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
  }

  let ver = 0, dataCw = 0;
  for (let v = 1; v <= 10; v++) {
    const spec = VER[v];
    const cap = spec[2] * spec[3] + spec[4] * spec[5];
    const lenBits = v < 10 ? 8 : 16;
    if (4 + lenBits + bytes.length * 8 <= cap * 8) { ver = v; dataCw = cap; break; }
  }
  if (!ver) return null;

  const bits = [];
  const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(4, 4);
  push(bytes.length, ver < 10 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  const capBits = dataCw * 8;
  for (let i = 0; i < 4 && bits.length < capBits; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    data.push(b);
  }
  const pads = [0xec, 0x11];
  for (let p = 0; data.length < dataCw; p++) data.push(pads[p % 2]);

  const spec = VER[ver];
  const ecLen = spec[1];
  const blocks = [];
  let offset = 0;
  const addBlocks = (count, len) => {
    for (let i = 0; i < count; i++) { blocks.push(data.slice(offset, offset + len)); offset += len; }
  };
  addBlocks(spec[2], spec[3]);
  addBlocks(spec[4], spec[5]);

  const rsGen = (n) => {
    let g = [1];
    for (let i = 0; i < n; i++) {
      const next = new Array(g.length + 1).fill(0);
      for (let j = 0; j < g.length; j++) {
        next[j] ^= g[j];
        next[j + 1] ^= mul(g[j], EXP[i]);
      }
      g = next;
    }
    return g;
  };
  const gen = rsGen(ecLen);
  const ecBlocks = blocks.map((block) => {
    const res = block.concat(new Array(ecLen).fill(0));
    for (let i = 0; i < block.length; i++) {
      const factor = res[i];
      if (!factor) continue;
      for (let j = 0; j < gen.length; j++) res[i + j] ^= mul(gen[j], factor);
    }
    return res.slice(block.length);
  });

  const interleaved = [];
  const maxData = Math.max(spec[3], spec[5] || 0);
  for (let i = 0; i < maxData; i++) blocks.forEach((b) => { if (i < b.length) interleaved.push(b[i]); });
  for (let i = 0; i < ecLen; i++) ecBlocks.forEach((b) => interleaved.push(b[i]));

  const size = 21 + (ver - 1) * 4;
  const mod = Array.from({ length: size }, () => new Array(size).fill(null));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r, c, v, res) => { if (r >= 0 && c >= 0 && r < size && c < size) { mod[r][c] = v ? 1 : 0; if (res) reserved[r][c] = true; } };

  const finder = (r, c) => {
    for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) {
      const rr = r + y, cc = c + x;
      if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
      const on = x >= 0 && x <= 6 && y >= 0 && y <= 6 && (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4));
      set(rr, cc, on, true);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0, true); set(i, 6, i % 2 === 0, true); }
  const aligns = ALIGN[ver];
  for (const r of aligns) for (const c of aligns) {
    if ((r < 9 && c < 9) || (r < 9 && c > size - 10) || (r > size - 10 && c < 9)) continue;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
      const on = Math.max(Math.abs(x), Math.abs(y)) !== 1;
      set(r + y, c + x, on, true);
    }
  }
  set(size - 8, 8, 1, true); // dark module
  // reserve format areas
  for (let i = 0; i < 9; i++) { reserved[8][i] = true; reserved[i][8] = true; }
  for (let i = 0; i < 8; i++) { reserved[8][size - 1 - i] = true; reserved[size - 1 - i][8] = true; }
  if (ver >= 7) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { reserved[i][size - 11 + j] = true; reserved[size - 11 + j][i] = true; }
  }

  const dataBits = [];
  interleaved.forEach((b) => { for (let i = 7; i >= 0; i--) dataBits.push((b >> i) & 1); });
  let bit = 0, dir = -1, row = size - 1;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (;;) {
      for (let k = 0; k < 2; k++) {
        const c = col - k;
        if (!reserved[row][c]) mod[row][c] = bit < dataBits.length ? dataBits[bit++] : 0;
      }
      row += dir;
      if (row < 0 || row >= size) { row -= dir; dir = -dir; break; }
    }
  }

  const maskFn = (m, r, c) => {
    switch (m) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };
  const formatBits = (mask) => {
    let data = (0 << 3) | mask; // ECC M = 00
    let d = data << 10;
    for (let i = 14; i >= 10; i--) if ((d >> i) & 1) d ^= 0x537 << (i - 10);
    return ((data << 10) | d) ^ 0x5412;
  };
  const penalty = (g) => {
    let score = 0;
    const n = g.length;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (g[r][c] === g[r][c - 1]) { run++; if (run === 5) score += 3; else if (run > 5) score++; }
        else run = 1;
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (g[r][c] === g[r - 1][c]) { run++; if (run === 5) score += 3; else if (run > 5) score++; }
        else run = 1;
      }
    }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
      const v = g[r][c];
      if (v === g[r][c + 1] && v === g[r + 1][c] && v === g[r + 1][c + 1]) score += 3;
    }
    const pattern = [1, 0, 1, 1, 1, 0, 1];
    const has = (arr, i) => pattern.every((p, k) => arr[i + k] === p) && (
      (i >= 4 && arr.slice(i - 4, i).every((x) => x === 0)) ||
      (i + 11 <= arr.length && arr.slice(i + 7, i + 11).every((x) => x === 0))
    );
    for (let r = 0; r < n; r++) for (let c = 0; c <= n - 7; c++) if (has(g[r], c)) score += 40;
    for (let c = 0; c < n; c++) {
      const col = g.map((row) => row[c]);
      for (let r = 0; r <= n - 7; r++) if (has(col, r)) score += 40;
    }
    let dark = 0;
    g.forEach((row) => row.forEach((v) => { if (v) dark++; }));
    score += Math.floor(Math.abs(dark * 100 / (n * n) - 50) / 5) * 10;
    return score;
  };

  let best = null, bestScore = Infinity, bestMask = 0;
  for (let mask = 0; mask < 8; mask++) {
    const g = mod.map((row) => row.slice());
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (!reserved[r][c] && maskFn(mask, r, c)) g[r][c] ^= 1;
    }
    const fmt = formatBits(mask);
    const bitsF = [];
    for (let i = 14; i >= 0; i--) bitsF.push((fmt >> i) & 1);
    const place = (r, c, v) => { g[r][c] = v; };
    // format info, matching the QR spec positions
    const coordsA = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    const coordsB = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
    for (let i = 0; i < 15; i++) { place(coordsA[i][0], coordsA[i][1], bitsF[i]); place(coordsB[i][0], coordsB[i][1], bitsF[i]); }
    const score = penalty(g);
    if (score < bestScore) { bestScore = score; best = g; bestMask = mask; }
  }
  return best.map((row) => row.map((v) => v ? '1' : '0').join(''));
}


  function drawQrUrl(canvas, text) {
    const matrix = qrMatrix(text);
    if (!matrix) { canvas.style.display = "none"; return; }
    const n = matrix.length, q = 4, cell = 5, px = (n + 2 * q) * cell;
    canvas.width = px; canvas.height = px;
    canvas.style.cssText = "display:block;margin:12px auto;border-radius:12px;";
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = "#000000";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (matrix[r].charAt(c) === "1") ctx.fillRect((c + q) * cell, (r + q) * cell, cell, cell);
  }
  function drawQr(canvas) {
    const n = SUPPORT_QR.length, q = 4, cell = 8, px = (n + 2 * q) * cell;
    canvas.width = px; canvas.height = px;
    canvas.style.cssText = 'display:block;margin:12px auto;border-radius:12px;';
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, px, px);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) if (SUPPORT_QR[r].charAt(c) === '1') ctx.fillRect((c + q) * cell, (r + q) * cell, cell, cell);
    }
  }
  function openSupport() {
    if (!document.body) return;
    if (!supportEl) supportEl = makePanel();
    if (menuOpen) closeMenu();
    if (favOpen) closeFav();
    if (laterOpen) closeLater();
    clearPanel(supportEl, 'Support server');
    supportEl.style.width = 'min(70%,620px)';
    supportEl.style.textAlign = 'center';
    supportEl.style.display = 'block';
    const host = panelHost(supportEl);
    const cv = document.createElement('canvas');
    host.appendChild(cv);
    drawQr(cv);
    const link = document.createElement('div');
    link.textContent = SUPPORT_URL;
    link.style.cssText = 'font-size:26px;font-weight:700;margin-top:4px;';
    host.appendChild(link);
    addNote(supportEl, 'Scan the code with your phone camera, or type the link in a browser.');
    addNote(supportEl, 'Back / Esc / Enter: close', 20, 8);
    finishPanel(supportEl, null);
    supportOpen = true;
  }
  function closeSupport() { supportOpen = false; if (supportEl) supportEl.style.display = 'none'; }

  // ===================== key routing (runs first so the open menu can swallow keys) =====================
  window.addEventListener('keydown', guard('keys', (e) => {
    if (e.isTrusted) {
      lastTrustedKey.key = e.key;
      lastTrustedKey.at = Date.now();
      if (e.key === S.menuKey || (e.key === '`' && !isTyping())) { toggleMenu(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.key === S.favKey) { toggleFav(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.key === S.laterKey) { toggleLater(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    }
    if (supportOpen) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'Enter' || e.key === ' ') {
        closeSupport();
        updateQrOpen = false;
      }
      return;
    }
    if (updateOpen) {
      e.preventDefault(); e.stopImmediatePropagation();
      switch (e.key) {
        case 'ArrowLeft': case 'ArrowRight': case 'Tab':
          updateSel = updateSel ? 0 : 1;
          renderUpdateBanner();
          break;
        case 'Enter': case ' ': activateUpdate(); break;
        case 'Escape': case 'Backspace': dismissUpdate(); break;
      }
      return;
    }
    if (favOpen) {
      e.preventDefault(); e.stopImmediatePropagation();
      const n = favRows().length;
      switch (e.key) {
        case 'ArrowUp': favSel = (favSel + n - 1) % n; renderFav(); break;
        case 'ArrowDown': favSel = (favSel + 1) % n; renderFav(); break;
        case 'Tab': favSel = e.shiftKey ? (favSel + n - 1) % n : (favSel + 1) % n; renderFav(); break;
        case 'PageUp': pageFav(-8); break;
        case 'PageDown': pageFav(8); break;
        case 'Home': pageFav(-999); break;
        case 'End': pageFav(999); break;
        case 'ArrowLeft': cycleFavSpeed(-1); break;
        case 'ArrowRight': cycleFavSpeed(1); break;
        case 'Enter': case ' ': activateFav(); break;
        case 'Delete': case 'x': case 'X': removeFav(); break;
        case 'Escape': case 'Backspace': closeFav(); break;
      }
      return;
    }
    if (laterOpen) {
      e.preventDefault(); e.stopImmediatePropagation();
      const n = laterRows().length;
      switch (e.key) {
        case 'ArrowUp': laterSel = (laterSel + n - 1) % n; renderLater(); break;
        case 'ArrowDown': laterSel = (laterSel + 1) % n; renderLater(); break;
        case 'Tab': laterSel = e.shiftKey ? (laterSel + n - 1) % n : (laterSel + 1) % n; renderLater(); break;
        case 'PageUp': pageLater(-8); break;
        case 'PageDown': pageLater(8); break;
        case 'Home': pageLater(-999); break;
        case 'End': pageLater(999); break;
        case 'Enter': case ' ': activateLater(); break;
        case 'Delete': case 'x': case 'X': removeLater(); break;
        case 'Escape': case 'Backspace': closeLater(); break;
      }
      return;
    }
    if (!menuOpen) return;
    e.preventDefault(); e.stopImmediatePropagation();
    switch (e.key) {
      case 'ArrowUp': do { sel = (sel + ITEMS.length - 1) % ITEMS.length; } while (isHeader(sel)); renderMenu(); break;
      case 'ArrowDown': do { sel = (sel + 1) % ITEMS.length; } while (isHeader(sel)); renderMenu(); break;
      case 'Tab':
        do { sel = e.shiftKey ? (sel + ITEMS.length - 1) % ITEMS.length : (sel + 1) % ITEMS.length; } while (isHeader(sel));
        renderMenu();
        break;
      case 'PageUp': pageMenu(-8); break;
      case 'PageDown': pageMenu(8); break;
      case 'Home': pageMenu(-999); break;
      case 'End': pageMenu(999); break;
      case 'Enter': case ' ': toggleItem(sel); break;
      case 'Escape': case 'Backspace': closeMenu(); break;
    }
  }, 500), true);
  window.addEventListener('keyup', guard('keys-up', (e) => {
    if (menuOpen || favOpen || laterOpen || supportOpen || updateOpen) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, 500), true);

  // ===================== gamepad -> keys =====================
  const BUTTON_KEYS = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 0: 'Enter' };
  const REPEATS = { Slow: [500, 200], Normal: [400, 120], Fast: [300, 70] };
  const held = {};
  let prevLB = false, prevRB = false, prevX = false;

  function pollInner(now) {
    const want = new Set();
    const padDown = {};
    let xNow = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      gp.buttons.forEach((b, i) => { if (b.pressed && BUTTON_KEYS[i]) want.add(BUTTON_KEYS[i]); });
      for (const nm in PAD_BUTTONS) { const b = gp.buttons[PAD_BUTTONS[nm]]; if (b && b.pressed) padDown[nm] = true; }
      if (gp.buttons[2] && gp.buttons[2].pressed) xNow = true;      // X
      const x = gp.axes[0] || 0, y = gp.axes[1] || 0;
      if (x < -0.6) want.add('ArrowLeft');
      if (x > 0.6) want.add('ArrowRight');
      if (y < -0.6) want.add('ArrowUp');
      if (y > 0.6) want.add('ArrowDown');
      const ry = gp.axes[3] || 0;                                   // right stick scrolls an open menu
      if (ry < -0.45) want.add('StickScrollUp');
      if (ry > 0.45) want.add('StickScrollDown');
      if (gp.buttons[6] && (gp.buttons[6].pressed || gp.buttons[6].value > 0.6)) want.add('TriggerL');
      if (gp.buttons[7] && (gp.buttons[7].pressed || gp.buttons[7].value > 0.6)) want.add('TriggerR');
    }
    for (const nm in PAD_BUTTONS) {
      if (padDown[nm] && !padPrev[nm]) {
        if (S.menuPad === nm) toggleMenu();
        else if (S.favPad === nm) toggleFav();
        else if (S.laterPad === nm) toggleLater();
      }
      padPrev[nm] = !!padDown[nm];
    }
    if (xNow && !prevX) { if (favOpen) removeFav(); else if (laterOpen) removeLater(); }
    prevX = xNow;

    let lb = false, rb = false;                                      // LB = back / page up, RB = forward / page down
    for (const gp of pads) {
      if (!gp) continue;
      if (gp.buttons[4] && gp.buttons[4].pressed) lb = true;
      if (gp.buttons[5] && gp.buttons[5].pressed) rb = true;
    }
    const listOpen = menuOpen || favOpen || laterOpen;
    if (listOpen) {
      if (lb && !prevLB) pageOpenList(-8);
      if (rb && !prevRB) pageOpenList(8);
    } else if (S.padSeek && !supportOpen) {
      const v = document.querySelector('video');
      if (v && lb && !prevLB) { v.currentTime = Math.max(0, v.currentTime - seekStep()); toast('-' + seekStep() + 's', 900); }
      if (v && rb && !prevRB) { v.currentTime += seekStep(); toast('+' + seekStep() + 's', 900); }
    }
    prevLB = lb; prevRB = rb;

    const rep = (menuOpen || favOpen || laterOpen) ? [350, 70] : (REPEATS[S.padSpeed] || REPEATS.Normal);
    for (const key of want) {
      const h = held[key];
      if (key === 'StickScrollUp' || key === 'StickScrollDown') {
        if (!listOpen) continue;
        const dy = key === 'StickScrollUp' ? -28 : 28;
        if (!h) { held[key] = { start: now, last: now }; scrollOpenPanel(dy); }
        else if (now - h.last > 16) { h.last = now; scrollOpenPanel(dy); }
        continue;
      }
      if (key === 'TriggerL' || key === 'TriggerR') {
        if (!listOpen) continue;
        if (!h) { held[key] = { start: now, last: now }; pageOpenList(key === 'TriggerL' ? -8 : 8); }
        continue;
      }
      if (!h) {
        held[key] = { start: now, last: now };
        if (key === 'Enter') fire('keydown', key); else tap(key);
      } else if (key !== 'Enter' && now - h.start > rep[0] && now - h.last > rep[1]) {
        h.last = now;
        tap(key);
      }
    }
    for (const key of Object.keys(held)) {
      if (!want.has(key)) {
        if (key === 'Enter') fire('keyup', key);
        delete held[key];
      }
    }
  }
  const pollSafe = guard('controller', pollInner, 1000);
  function poll(now) { requestAnimationFrame(poll); pollSafe(now); }   // always schedule the next frame first
  requestAnimationFrame(poll);

  // ===================== keyboard extras =====================
  function infoToast(v) {
    const id = currentVideoId();
    const info = (lastVideo && id && lastVideo.id === id) ? lastVideo : null;
    const parts = [];
    if (info && info.title) parts.push(info.title);
    if (info && info.channel) parts.push(info.channel);
    if (v) parts.push(v.playbackRate + 'x  ' + fmt(v.currentTime) + ' / ' + fmt(v.duration));
    toast(parts.length ? parts.join('  |  ') : 'No video playing', 6000);
  }
  function timeToast(v) {
    const clock = new Date();
    const now = clock.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (v && v.duration > 0 && isFinite(v.duration)) {
      const left = (v.duration - v.currentTime) / (v.playbackRate || 1);
      const ends = new Date(Date.now() + left * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      toast('Time left ' + fmt(left) + '   |   ends at ' + ends + '   |   now ' + now, 6000);
    } else {
      toast('Now ' + now, 4000);
    }
  }
  function watchingVideo() {
    return !!(currentVideoId() && document.querySelector('video'));
  }
  // Leave keys alone for text fields and other controls that use arrows or typing themselves.
  function focusedControlWantsKey(e) {
    if (isTyping()) return true;
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) return false;
    const role = el.getAttribute && el.getAttribute('role');
    if (role === 'slider' || role === 'spinbutton' || role === 'listbox' || role === 'menu' || role === 'tab' || role === 'textbox') return true;
    if (el.tagName === 'SELECT') return true;
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Enter') &&
        (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return true;
    return false;
  }
  function seekBy(v, delta) {
    if (!v) return;
    const next = Math.max(0, (v.currentTime || 0) + delta);
    v.currentTime = v.duration > 0 ? Math.min(v.duration, next) : next;
    toast((delta < 0 ? '' : '+') + delta + 's', 900);
  }
  function changeVolume(v, delta) {
    if (!v) return;
    const next = Math.max(0, Math.min(1, (v.muted ? 0 : v.volume) + delta));
    v.muted = next === 0;
    v.volume = next;
    toast('Volume ' + Math.round(next * 100) + '%', 900);
  }
  function toggleCaptions(v) {
    let changed = false;
    if (v && v.textTracks) {
      for (let i = 0; i < v.textTracks.length; i++) {
        const track = v.textTracks[i];
        if (track.kind === 'subtitles' || track.kind === 'captions' || !track.kind) {
          track.mode = track.mode === 'showing' ? 'hidden' : 'showing';
          changed = true;
        }
      }
    }
    if (!changed) {
      const btn = Array.from(document.querySelectorAll('button, [role="button"]')).find((b) =>
        /caption|subtitle|cc\b/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.textContent || '')));
      if (btn) { btn.click(); changed = true; }
    }
    toast(changed ? 'Captions toggled' : 'Captions are not available for this video', 1400);
  }
  function toggleFullscreen(v) {
    const doc = document;
    const active = doc.fullscreenElement || doc.webkitFullscreenElement;
    const root = doc.documentElement;
    try {
      if (active) {
        if (doc.exitFullscreen) doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
        toast('Fullscreen off', 900);
        return;
      }
      const target = (v && (v.requestFullscreen || v.webkitRequestFullscreen)) ? v : root;
      if (target.requestFullscreen) target.requestFullscreen();
      else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
      else { toast('Fullscreen is not available here', 1400); return; }
      toast('Fullscreen on', 900);
    } catch (err) {
      toast('Fullscreen is not available here', 1400);
    }
  }
  document.addEventListener('keydown', guard('shortcuts', (e) => {
    if (!e.isTrusted && !fromAppKeyboard) return;  // controller-generated arrows stay with YouTube
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (menuOpen || favOpen || laterOpen || supportOpen) return;
    if (focusedControlWantsKey(e)) return;        // never steal keys from search or similar controls
    if (e.key === 'Backspace') {
      tap('Escape');                              // Backspace leaves the player the same way Escape does
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (S.shortcuts === 'Off') return;
    if (S.shortcuts !== 'Always' && !watchingVideo()) return;   // playback keys only while a video is open
    const v = document.querySelector('video');
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    switch (key) {
      case ' ':
      case 'k':
        if (v) { v.paused ? v.play() : v.pause(); e.preventDefault(); e.stopPropagation(); }
        break;
      case 'ArrowLeft': if (v) { seekBy(v, -5); e.preventDefault(); e.stopPropagation(); } break;
      case 'ArrowRight': if (v) { seekBy(v, 5); e.preventDefault(); e.stopPropagation(); } break;
      case 'j': if (v) { seekBy(v, -10); e.preventDefault(); e.stopPropagation(); } break;
      case 'l': if (v) { seekBy(v, 10); e.preventDefault(); e.stopPropagation(); } break;
      case 'ArrowUp': if (v) { changeVolume(v, 0.05); e.preventDefault(); e.stopPropagation(); } break;
      case 'ArrowDown': if (v) { changeVolume(v, -0.05); e.preventDefault(); e.stopPropagation(); } break;
      case 'm': if (v) { v.muted = !v.muted; toast(v.muted ? 'Muted' : 'Unmuted', 900); e.preventDefault(); e.stopPropagation(); } break;
      case 'f': toggleFullscreen(v); e.preventDefault(); e.stopPropagation(); break;
      case 'c': toggleCaptions(v); e.preventDefault(); e.stopPropagation(); break;
      case '<': if (v) { v.playbackRate = Math.max(0.25, v.playbackRate - 0.25); toast('Speed ' + v.playbackRate + 'x', 1200); } break;
      case '>': if (v) { v.playbackRate = Math.min(4, v.playbackRate + 0.25); toast('Speed ' + v.playbackRate + 'x', 1200); } break;
      case 'i': infoToast(v); break;
      case 't': timeToast(v); break;
      case '0': case '1': case '2': case '3': case '4':
      case '5': case '6': case '7': case '8': case '9':
        if (v && v.duration > 0) { v.currentTime = v.duration * (Number(key) / 10); toast('Jumped to ' + key + '0%', 900); }
        break;
    }
  }), true);

  // ===================== SponsorBlock (segments are fetched by the app, then sent here) =====================
  let sbKey = '', sbId = null, sbSegs = [], lastSkip = -1;
  const hasBridge = !!(window.chrome && window.chrome.webview);

  function sbCats() {
    const c = ['sponsor', 'selfpromo', 'interaction'];
    if (S.sbIntro) c.push('intro');
    if (S.sbOutro) c.push('outro');
    if (S.sbPreview) c.push('preview');
    if (S.sbMusic) c.push('music_offtopic');
    return c.join(',');
  }
  if (hasBridge) {
    window.chrome.webview.addEventListener('message', guard('messages', (e) => {
      const m = e.data;
      if (m && m.t === 'upd') { handleUpdate(m); return; }
      if (!m || m.t !== 'sb' || m.id !== sbId) return;
      const out = [];
      (Array.isArray(m.data) ? m.data : []).forEach((item) => {
        if (item && item.videoID === m.id) {
          (item.segments || []).forEach((s) => {
            if (s.segment && s.segment.length === 2) out.push({ start: s.segment[0], end: s.segment[1], cat: s.category });
          });
        }
      });
      sbSegs = out;
    }));
  }
  every('sponsorblock', 250, () => {
    const id = currentVideoId();
    const key = (S.sb && id) ? id + '|' + sbCats() : '';
    if (key !== sbKey) {
      sbKey = key; sbId = id; sbSegs = []; lastSkip = -1;
      if (key && hasBridge) window.chrome.webview.postMessage({ t: 'sb', id, cats: sbCats() });
    }
    if (!S.sb || !sbSegs.length) return;
    const v = document.querySelector('video');
    if (!v) return;
    const t = v.currentTime;
    for (const seg of sbSegs) {
      if (t >= seg.start && t < seg.end - 0.3 && seg.start !== lastSkip) {
        lastSkip = seg.start;
        v.currentTime = seg.end;
        if (S.sbToast) toast('Skipped: ' + seg.cat);
        break;
      }
    }
    if (lastSkip >= 0 && t < lastSkip - 1) lastSkip = -1;
  });

  // ===================== update notice (the app looks up the newest GitHub release) =====================
  let updManual = false, updShown = false;
  let updateOpen = false, updateSel = 0, updateInfo = null, updatePanelEl = null, updateQrOpen = false;
  function dismissedUpdate(tag) {
    try { return localStorage.getItem('ytw_update_dismissed') === tag; } catch (e) { return false; }
  }
  function rememberDismissed(tag) {
    try { localStorage.setItem('ytw_update_dismissed', tag); } catch (e) {}
  }
  function requestUpdateCheck(manual) {
    if (!hasBridge) { if (manual) toast('Update check is not available here', 3000); return; }
    updManual = !!manual;
    window.chrome.webview.postMessage({ t: 'upd' });
  }
  function hideUpdateBanner() {
    updateOpen = false;
    if (updatePanelEl) updatePanelEl.style.display = 'none';
  }
  function dismissUpdate() {
    if (updateInfo && updateInfo.tag) rememberDismissed(updateInfo.tag);
    updateQrOpen = false;
    hideUpdateBanner();
  }
  function renderUpdateBanner() {
    if (!document.body || !updateInfo) return;
    if (!updatePanelEl) {
      updatePanelEl = document.createElement('div');
      document.body.appendChild(updatePanelEl);
    }
    while (updatePanelEl.firstChild) updatePanelEl.removeChild(updatePanelEl.firstChild);
    updatePanelEl.style.cssText = 'position:fixed;left:50%;bottom:5%;transform:translateX(-50%);min-width:640px;max-width:86%;' +
      'padding:18px 22px;background:rgba(20,20,20,.96);color:#fff;border-radius:14px;z-index:2147483647;' +
      'font:600 24px Roboto,Arial,sans-serif;box-shadow:0 8px 40px rgba(0,0,0,.65);display:block;';
    const title = document.createElement('div');
    title.textContent = 'Update available: ' + updateInfo.tag;
    title.style.cssText = 'margin-bottom:12px;';
    updatePanelEl.appendChild(title);
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:12px;';
    ['Get update', 'Dismiss'].forEach((label, i) => {
      const btn = document.createElement('div');
      btn.textContent = label;
      btn.style.cssText = 'padding:10px 18px;border-radius:10px;' + selCss(i === updateSel);
      row.appendChild(btn);
    });
    updatePanelEl.appendChild(row);
    const hint = document.createElement('div');
    hint.textContent = 'Left/Right: choose    A/Enter: select    B/Esc: dismiss';
    hint.style.cssText = 'margin-top:10px;font-size:18px;opacity:.7;';
    updatePanelEl.appendChild(hint);
    updateOpen = true;
  }
  function showUpdateQr() {
    if (!updateInfo || !document.body) return;
    if (!supportEl) supportEl = makePanel();
    hideUpdateBanner();
    clearPanel(supportEl, 'Update ' + updateInfo.tag);
    supportEl.style.width = 'min(70%,640px)';
    supportEl.style.textAlign = 'center';
    supportEl.style.display = 'block';
    const host = panelHost(supportEl);
    const page = updateInfo.page || ('https://github.com/RenTulu/YouTube-uwp/releases/tag/' + updateInfo.tag);
    const cv = document.createElement('canvas');
    host.appendChild(cv);
    drawQrUrl(cv, page);
    const link = document.createElement('div');
    link.textContent = page;
    link.style.cssText = 'font-size:18px;font-weight:700;margin-top:4px;word-break:break-all;';
    host.appendChild(link);
    addNote(supportEl, 'Scan the code or open the release page. Download the zip, then sideload it from Device Portal.', 18, 8);
    addNote(supportEl, 'Back / Esc: close', 18, 6);
    finishPanel(supportEl, null);
    updateQrOpen = true;
    supportOpen = true;
  }
  function activateUpdate() {
    if (updateSel === 0) showUpdateQr();
    else dismissUpdate();
  }
  function handleUpdate(m) {
    const manual = updManual;
    updManual = false;
    if (m.error) {
      if (manual) toast(m.reason === 'rate' ? 'GitHub asked the app to wait before checking again' : 'Could not check for updates right now', 4000);
      return;
    }
    if (m.newer) {
      if (!manual && dismissedUpdate(m.tag)) return;
      if (manual || !updShown || (updateInfo && updateInfo.tag !== m.tag)) {
        updShown = true;
        updateInfo = m;
        updateSel = 0;
        if (menuOpen) closeMenu();
        if (favOpen) closeFav();
        if (laterOpen) closeLater();
        renderUpdateBanner();
      }
    } else if (manual) {
      toast('You are up to date (' + m.cur + ')', 4000);
    }
  }

  // ===================== fallback ad skipper (in case an ad still gets through) =====================
  let savedMuted = null, savedRate = null;
  every('backup-ad-skipper', 250, () => {
    if (!S.ads || !S.adFallback) return;
    const video = document.querySelector('video');
    if (!video) return;
    if (document.querySelector('.ad-showing')) {
      if (savedRate === null) { savedMuted = video.muted; savedRate = video.playbackRate; }
      video.muted = true;
      video.playbackRate = 16;
      document.querySelectorAll('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .videoAdUiSkipButton')
        .forEach((b) => b.click());
    } else if (savedRate !== null) {
      video.muted = !!savedMuted;
      video.playbackRate = savedRate || 1;
      savedRate = savedMuted = null;
    }
  });

  // ===================== sleep timer =====================
  let sleepEnd = 0;
  function setSleep() {
    if (S.sleep === 'End of video') { sleepEnd = 0; toast('Sleep timer: pauses at the end of this video', 2500); return; }
    const m = parseInt(S.sleep, 10);
    sleepEnd = m ? Date.now() + m * 60000 : 0;
    if (m) toast('Sleep timer: ' + m + ' min', 1800);
  }
  every('sleep-timer', 1000, () => {
    if (S.sleep === 'End of video') {
      const v = document.querySelector('video');
      if (v && v.duration > 0 && isFinite(v.duration) && v.duration - v.currentTime < 1.5 && !document.querySelector('.ad-showing')) {
        v.pause();
        S.sleep = 'Off';
        saveSettings();
        toast('Sleep timer finished: video paused', 8000);
      }
      return;
    }
    if (!sleepEnd || Date.now() < sleepEnd) return;
    sleepEnd = 0;
    S.sleep = 'Off';
    saveSettings();
    const v = document.querySelector('video');
    if (v) v.pause();
    toast('Sleep timer finished: video paused', 8000);
  });

  // ===================== player tweaks: default speed, loop and resuming a saved place =====================
  let speedFor = null, loopOn = false, titleFor = null, barEl = null;
  function wantedRate() {
    const ch = lastChannel && favs.find((f) => f.id === lastChannel.id);
    const forced = !!(ch && ch.speed && ch.speed !== 'Default');
    return { rate: parseFloat(forced ? ch.speed : S.speed) || 1, forced };
  }
  every('player-tweaks', 500, () => {
    tickBar();
    const v = document.querySelector('video');
    if (!v) return;
    if (S.loop) { v.loop = true; loopOn = true; } else if (loopOn) { v.loop = false; loopOn = false; }
    const id = currentVideoId();
    const ad = !!document.querySelector('.ad-showing');
    if (pendingSeek) {
      if (Date.now() > pendingSeek.until) pendingSeek = null;
      else if (id === pendingSeek.id && v.readyState >= 1 && !ad) {
        v.currentTime = pendingSeek.t;
        toast('Resumed at ' + fmt(pendingSeek.t), 2500);
        pendingSeek = null;
      }
    }
    if (S.titleToast && id && id !== titleFor && lastVideo && lastVideo.id === id && lastVideo.title && !ad) {
      titleFor = id;
      toast(lastVideo.title + (lastVideo.channel ? '  |  ' + lastVideo.channel : ''), 4500);
    }
    if (id && id !== speedFor && v.readyState >= 1 && !ad) {
      speedFor = id;
      const w = wantedRate();
      if (w.rate !== 1 || w.forced) v.playbackRate = w.rate;
    }
  });

  // ===================== thin progress bar =====================
  function tickBar() {
    if (!document.body) return;
    const v = document.querySelector('video');
    const show = S.progressBar && v && v.duration > 0 && isFinite(v.duration);
    if (!show) { if (barEl) barEl.style.display = 'none'; return; }
    if (!barEl) {
      barEl = document.createElement('div');
      document.body.appendChild(barEl);
    }
    const t = THEMES[S.menuTheme] || THEMES.White;
    const color = S.menuTheme === 'White' ? '#ff3b3b' : t[0];
    barEl.style.cssText = 'position:fixed;left:0;bottom:0;height:5px;width:' + Math.min(100, (v.currentTime / v.duration) * 100).toFixed(2) +
      '%;background:' + color + ';z-index:2147483646;pointer-events:none;display:block;';
  }

  // ===================== clock =====================
  let clockEl;
  function tickClock() {
    if (!document.body) return;
    if (S.clock === 'Off') { if (clockEl) clockEl.style.display = 'none'; return; }
    if (!clockEl) {
      clockEl = document.createElement('div');
      document.body.appendChild(clockEl);
    }
    const pos = S.clock === 'Top left' ? 'top:3%;left:3%;' : S.clock === 'Bottom right' ? 'bottom:6%;right:3%;' : 'top:3%;right:3%;';
    clockEl.style.cssText = 'position:fixed;' + pos + 'padding:8px 16px;background:rgba(20,20,20,.7);color:#fff;' +
      'font:600 24px Roboto,Arial,sans-serif;border-radius:10px;z-index:2147483646;pointer-events:none;display:block;';
    clockEl.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  every('clock', 5000, tickClock);

  // ===================== dismiss "Are you still watching?" (experimental, off by default) =====================
  let lastStill = 0;
  every('still-watching', 4000, () => {
    if (!S.stillWatching || !document.body) return;
    if (Date.now() - lastStill < 15000) return;
    const text = document.body.innerText || '';
    if (!/are you still watching/i.test(text)) return;
    lastStill = Date.now();
    const btn = Array.from(document.querySelectorAll('button, [role="button"]'))
      .find((b) => /^\s*(yes|continue|continue watching)\s*$/i.test(b.textContent || ''));
    if (btn) btn.click(); else tap('Enter');
    toast('Dismissed "Are you still watching?"', 2500);
  });

  // ===================== startup hint =====================
  window.addEventListener('load', guard('startup', () => {
    try {
      if (S.hint && !sessionStorage.getItem('ytw_hint')) {
        sessionStorage.setItem('ytw_hint', '1');
        toast(hintText(), 7000);
      }
      tickClock();
      if (S.updateCheck && hasBridge) {
        setTimeout(() => requestUpdateCheck(false), 5000);
        setInterval(() => { if (S.updateCheck) requestUpdateCheck(false); }, 6 * 60 * 60 * 1000);
      }
    } catch (e) {}
  }));
})();
