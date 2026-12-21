/* __espilPlaceSpace v1 - building (place) spaces (Han 2026-11-16,
   DESIGN-v3 as amended). TAGLESS module source: lazyload.js loads
   it ONLY in a place-space window (the address boot shell's
   espil_store_space_v1 mark in sessionStorage) - it never arms on
   the street, and it disarms itself without the mark.

   What it does:
   - Builds the building's LOBBY in the monolith's dedicated
     store scene, in a local coordinate domain centred on (0,0),
     from code primitives: a rectangular hall at the building's
     own footprint (each side clamped 24..48 m), walls 4 m, a
     ceiling, the exit door in the south wall, and one bay per
     store along the north / east / west walls. It is not attached
     to the map scene and does not use a far map slot.
   - Summons the player into the lobby through the monolith's
     place entry hook (__espilPlaceEnterSpace), which sets the
     interior-form entry record - the visit is true first-person
     on the existing interior machinery (eye 1.6 m, avatar hidden,
     A/D turn, attack inputs inert) with no new camera code.
   - Asks the API for the building's stores at entry and for a
     store's goods when its mini home opens. NOTHING about stores or
     goods is hardcoded here: before the answer the lobby stands
     with bare walls and a status board, the exit always works,
     and a failed answer leaves a retry board, never fake data.
     (The building's own geometry - centre and footprint - is read
     from the game's baked data by slug, or from the API answer;
     store lists and goods come from the API alone.)
   - The lobby's store list is a button-style panel in the
     landing city-list form (Han 2026-11-18): one row per bay in
     a text container, rows in normal flow so they can never
     overlap, a long name ellipsised inside its own row (the full
     name rides the row's title attribute and the mini home's
     heading). It replaces the wall-fixed projected DOM label per
     bay, whose constant-pixel signs piled onto each other under
     perspective - side-wall anchors converge toward the
     vanishing point while the text keeps its size, and a long
     name overflowed its bay outright. A store is selected by
     clicking its row or by aiming (the FPV crosshair) at its
     bay and pressing the Use key - both paths run the one
     select function, and the aim highlight lights the row.
     (Han 2026-12-19: the list is now the CENTRED REEL form of
     the landing city list - screen-centred, snap-scrolled, the
     centred store enlarged in the warm city-name treatment,
     with a Visit button under the reel; a row click centres the
     row first, a click on the centred row - or Visit - opens
     the store.)
   - The store MINI HOME (Han 2026-12-19, replacing the
     storybook, which he discarded - "there's nothing in
     there"): a Cyworld-style mini homepage for the one store,
     drawn in the loading screen's earth / city-div style (deep
     space backdrop with an earth-glow horizon, the .city-info
     dark-glass card, the warm glowing name), carrying the
     store's real information - name, type, building and
     address, opening hours, and its Website / Facebook /
     Instagram / YouTube links from the baked extras sidecar
     (assets/osm/<city>_places_extras.json, keyed
     recIdx:storeIdx) - plus its goods as cards and the player's
     Leo balance. A purchase completes inside the mini home
     through the existing pipeline - Leo debit, stock decrement
     (espil_shop_stock_v1, keyed by item name as always), the
     espil-guide 'bought' event the bag grant listens to, and
     the purchase bridge emit in the popup's exact two-channel
     shape - so the parent window's story module advances Q2
     unchanged. A store with no registered goods opens the mini
     home in its empty state; goods, hours and links are never
     invented for a real store name - a slot the data does not
     carry simply does not render.
   - Exit: the door closes this window and the parent resumes
     under the store-page-link contract; with no opener (a direct
     address visit) the door returns the player to the street in
     this same window.
   - Store entry video (Han 2026-11-17, store-video-ads DESIGN):
     selecting a store first asks the API whether that store has
     a registered entry video. If it does - and this visit has
     not shown it yet - a DOM video panel plays the store's own
     promo BEFORE the mini home: a platform-attached 광고 badge and
     store name stay on for the whole playback, the skip control
     exists only from 3.0 s, an X close (from 0 s) returns to the
     lobby without opening the mini home, and the end or a skip hands
     over to the mini home. Playback beacons count aggregate plays /
     completions / skips to the Worker (one word per transition,
     no identity of any kind). A store with no registered video -
     and any video lookup failure - opens the mini home directly,
     exactly as before: no placeholder, no other store's video,
     no network ad, ever. Frequency is once per store per visit
     (a sessionStorage seen-set; nothing reaches localStorage). */
(function () {
  'use strict';
  if (window.__espilPlaceSpace) return;
  var mark = null;
  try { mark = JSON.parse(sessionStorage.getItem('espil_store_space_v1') || 'null'); } catch (e) {}
  if (!mark || !mark.city || !mark.slug) return;

  /* ===== CHILD MUSIC SILENCE (Han 2026-11-18) =====
     No song plays in a building window. The child loads the same
     game page as the street, and that page's landing-auth module
     starts its BGM set (the one <audio id="bgm"> element) on the
     first pointer/key gesture in the window - which, in here, is
     the visitor's first click on a sign or Use press. This module
     runs ONLY in a place-space child (the mark check above), so
     the guard is child-only by construction and the street page
     is never touched:
       1. pause the element NOW - if the entry handoff's gestures
          already started the set before this module armed, it
          stops here;
       2. block play() on THIS ELEMENT INSTANCE for the life of
          the window - landing-auth's unlock, its track rotation
          and the music toggle can never restart it in here.
     Music only: the block sits on the single #bgm element.
     Every sound-effect path is a different object - the UI
     pop/tick WebAudio synths, the movement SFX elements, the
     water bus - and none of them is touched. */
  (function silenceBgm() {
    var a = document.getElementById('bgm');
    if (!a) return;
    try { a.pause(); } catch (e) {}
    if (!a.__espilChildSilenced) {
      a.__espilChildSilenced = true;
      a.play = function () { return Promise.resolve(); };
    }
  })();
  /* ===== end CHILD MUSIC SILENCE ===== */

  var API_BASE = (typeof window.__espilPlacesApiBase === 'string' && window.__espilPlacesApiBase) || 'https://api.espil.online';
  var CITY = String(mark.city), SLUG = String(mark.slug);
  var STOCK_KEY = 'espil_shop_stock_v1';
  var PURCHASE_KEY = 'espil_store_purchase_v1';
  var VIDEO_SEEN_KEY = 'espil_place_video_seen_v1';
  var VIDEO_SKIP_AT = 3.0;      /* the skip control exists from 3.0 s (Profit 확정, 고정) */
  var VIDEO_LOAD_MS = 8000;     /* draft: abandon to the mini home if playback has not begun (the place API timeout's constant) */

  /* ---------------- helpers (the pair's own idioms) ---------------- */
  function toast(m) { if (window.__espilToast) window.__espilToast(m); }
  function lang() { try { return window.__espilLang ? window.__espilLang() : 'en'; } catch (e) { return 'en'; } }
  function leoBalance() { var v = parseInt(localStorage.getItem('espil_leo_balance'), 10); return isNaN(v) ? 1000 : v; }
  function leoSet(v) { try { localStorage.setItem('espil_leo_balance', String(v)); } catch (e) {} }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /* The slug rule, the Worker's twin (design section 2) - used
     only to find this building's geometry in the game's own baked
     data. Store lists and goods never come from anywhere but the
     API. */
  function slugOf(addr) {
    if (typeof addr !== 'string') return null;
    var s = addr.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || null;
  }
  /* PLACE EXPANSION REMAINDER (2026-11-18): canonical bake lookup.
     The visit's SLUG is the building's CANONICAL slug (the
     Worker's placeCanonicalSlugs, Han 2026-11-18): an address
     slug claimed bare by its first record and suffixed for the
     records it shadows, a name slug for an addressless building,
     a "place-<index>" token for a building with neither string.
     The bake holds raw records, so this building's geometry is
     the record whose canonical slug equals SLUG - an address
     match alone would hand a shadowed building the FIRST
     record's geometry, and a suffixed or stringless building no
     geometry at all (it would then read as "unknown" and bail
     whenever the API is unreachable, breaking the known-building
     guarantee below). Identical algorithm, identical file. */
  function canonicalSlugsOf(recs) {
    var assigned = {};
    var out = new Array(recs.length);
    for (var i = 0; i < recs.length; i++) out[i] = null;
    for (var pass = 0; pass < 3; pass++) {
      for (var j = 0; j < recs.length; j++) {
        if (out[j] !== null) continue;
        var rec = recs[j];
        var base = null;
        if (pass === 0) base = slugOf(rec && rec[5]);
        else if (pass === 1) base = slugOf(rec && rec[4]);
        else base = 'place-' + j;
        if (!base) continue;
        var slug = base, n = 1;
        while (assigned[slug]) { n += 1; slug = base + '-' + n; }
        assigned[slug] = true;
        out[j] = slug;
      }
    }
    return out;
  }
  /* end PLACE EXPANSION REMAINDER canonical bake lookup */
  function dedicatedScene() {
    try { return window.__espilStoreSpaceScene ? window.__espilStoreSpaceScene() : null; }
    catch (e) { return null; }
  }
  function fetchJson(url) {
    return new Promise(function (resolve, reject) {
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var to = setTimeout(function () { if (ctrl) ctrl.abort(); reject(new Error('timeout')); }, 8000);
      fetch(url, ctrl ? { signal: ctrl.signal } : {}).then(function (r) {
        if (!r.ok) { clearTimeout(to); reject(new Error('http ' + r.status)); return null; }
        return r.json();
      }).then(function (d) { clearTimeout(to); if (d) resolve(d); }, function (e) { clearTimeout(to); reject(e); });
    });
  }

  /* ---------------- state ---------------- */
  var anchor = { x: 0, z: 0 }; /* local store-space origin */
  var state = {
    phase: 'boot',           /* boot -> in -> closing / exited */
    entered: false,
    geom: null,              /* {cx, cz, w, d, name, addr} */
    place: null,             /* the API place record */
    stores: [],
    api: 'idle',             /* idle | loading | ok | error */
    overflow: 0,
    aimed: null,
    home: { open: false, store: null, data: null, failed: false },
    reelIdx: -1,
    video: { open: false, store: null, info: null, started: false, settled: false, skipShown: false, fetchSeq: 0, loadTimer: null }
  };
  var lobby = null;          /* {group, W, D} */
  var bays = [];             /* {store, ax, ay, az, el} */
  var itemsCache = {};       /* store id -> items answer (this visit only) */
  var videoCache = {};       /* store id -> video answer (this visit only; failures are not cached) */
  var itemsPending = {};     /* store id -> [done callbacks] while a fetch is in flight */
  var videoPending = {};
  var recIdx = -1;           /* this building's record index in the baked places file */
  var extrasMap = null;      /* "recIdx:storeIdx" -> {h, w, s} from the extras sidecar */
  var extrasState = 'idle';  /* idle | loading | ok | error */
  var lastReelTouch = 0;     /* last pointer/wheel touch on the reel (aim-centring yields to it) */
  var reelProgUntil = 0;     /* programmatic reel centring window (the scroll handler yields to it) */
  var preSummon = null;

  /* ---------------- styling ---------------- */
  var css = document.createElement('style');
  css.textContent =
    '#ps-layer{position:fixed;inset:0;z-index:11000;pointer-events:none;overflow:hidden;}' +
    /* the lobby store list (Han 2026-12-19): the landing city
       list's centred reel form - screen-centred dark-glass card
       in the .city-info treatment, a snap-scrolled reel of store
       names with the centred one enlarged in the warm city-name
       glow, and a Visit button in the .city-info-enter ring
       treatment under the reel. */
    '#ps-list{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(330px,86vw);' +
      'display:none;flex-direction:column;pointer-events:auto;overflow:hidden;' +
      'background:linear-gradient(180deg,rgba(1,9,13,.92),rgba(1,5,8,.88));' +
      'border:1px solid rgba(134,238,228,.26);border-radius:18px;' +
      'box-shadow:0 0 0 1px rgba(134,238,228,.10),0 24px 60px rgba(0,0,0,.55),0 0 44px rgba(134,238,228,.10);' +
      'font-family:Manrope,"Avenir Next","Segoe UI",sans-serif;color:#EAF6F3;}' +
    '#ps-list.show{display:flex;}' +
    '.ps-list-head{padding:14px 16px 2px;font-size:15px;font-weight:800;letter-spacing:.04em;text-align:center;' +
      'color:#fff8e1;text-shadow:0 0 18px rgba(232,197,132,.35);' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.ps-list-sub{padding:0 16px 6px;font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;' +
      'text-align:center;color:rgba(159,216,208,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '#ps-reel{position:relative;overflow-y:auto;overflow-x:hidden;height:230px;padding:92px 0;' +
      'scroll-snap-type:y mandatory;scrollbar-width:none;' +
      'mask-image:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent);' +
      '-webkit-mask-image:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent);}' +
    '#ps-reel::-webkit-scrollbar{display:none;}' +
    '.ps-row{display:flex;align-items:center;justify-content:center;width:100%;height:46px;scroll-snap-align:center;' +
      'padding:0 14px;cursor:pointer;background:transparent;border:0;color:rgba(207,227,239,.62);' +
      'font:600 14.5px Manrope,"Avenir Next","Segoe UI",sans-serif;text-align:center;}' +
    '.ps-row-name{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.ps-row.sel{color:#fff8e1;font-size:16.5px;font-weight:800;text-shadow:0 0 18px rgba(232,197,132,.45);}' +
    '.ps-row.aimed .ps-row-name{box-shadow:inset 0 -2px 0 #f2b63c;}' +
    '#ps-visit{margin:10px 16px 16px;cursor:pointer;letter-spacing:.18em;text-transform:uppercase;' +
      'font:700 13px Manrope,"Avenir Next","Segoe UI",sans-serif;color:#EAF6F3;' +
      'background:rgba(134,238,228,.08);border:1px solid rgba(134,238,228,.45);border-radius:999px;padding:10px 18px;}' +
    '#ps-visit:hover{background:rgba(134,238,228,.18);}' +
    '@media (max-width:680px){ #ps-list{width:min(320px,92vw);} #ps-reel{height:200px;padding:77px 0;} }' +
    '#ps-board{position:absolute;transform:translate(-50%,-50%);pointer-events:none;text-align:center;' +
      'font:600 15px "Avenir Next","Segoe UI",Manrope,sans-serif;color:#eaf6ff;white-space:pre-line;' +
      'background:rgba(9,16,22,.85);border:1px solid rgba(142,247,232,.4);border-radius:10px;padding:10px 16px;max-width:70vw;}' +
    '#ps-board .ps-retry{pointer-events:auto;margin-top:8px;cursor:pointer;font:600 13px inherit;color:#0b1116;' +
      'background:#8ef7e8;border:0;border-radius:999px;padding:6px 16px;}' +
    '#ps-cross{position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;' +
      'background:rgba(234,246,255,.9);box-shadow:0 0 4px rgba(0,0,0,.8);z-index:11001;pointer-events:none;}' +
    /* the store mini home (Han 2026-12-19): the loading
       screen's earth / city-div language - deep-space backdrop
       with an earth-glow horizon, the .city-info dark-glass
       card, the store name in the warm glowing city-name
       treatment, link pills in the .city-info-brands form. */
    '#ps-home{position:fixed;inset:0;z-index:12000;display:none;align-items:center;justify-content:center;' +
      'background:radial-gradient(130% 95% at 50% 112%,rgba(47,143,110,.30),rgba(1,3,6,0) 55%),' +
      'radial-gradient(90% 70% at 50% 36%,rgba(13,42,54,.55),rgba(1,3,6,.90) 72%),#010306;' +
      'font-family:Manrope,"Avenir Next","Segoe UI",sans-serif;}' +
    '#ps-home.open{display:flex;}' +
    '.ps-home-card{position:relative;width:min(400px,calc(100vw - 40px));max-height:calc(100vh - 44px);overflow-y:auto;' +
      'scrollbar-width:thin;border-radius:18px;border:1px solid rgba(134,238,228,.26);text-align:center;color:#EAF6F3;' +
      'background:linear-gradient(180deg,rgba(1,9,13,.94),rgba(1,5,8,.90));' +
      'box-shadow:0 0 0 1px rgba(134,238,228,.10),0 24px 60px rgba(0,0,0,.55),0 0 44px rgba(134,238,228,.10);' +
      'padding:24px 22px 18px;}' +
    '.ps-home-x{position:absolute;top:8px;right:10px;z-index:3;width:36px;height:36px;border-radius:50%;border:0;cursor:pointer;' +
      'background:rgba(234,246,255,.10);color:#EAF6F3;font-size:20px;line-height:1;}' +
    '.ps-type{font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#9FD8D0;}' +
    '.ps-home-name{margin:6px 0 2px;font-size:24px;font-weight:800;letter-spacing:.01em;line-height:1.25;' +
      'color:#fff8e1;text-shadow:0 0 22px rgba(232,197,132,.40);}' +
    '.ps-home-where{font-size:12.5px;line-height:1.5;color:rgba(207,227,239,.75);}' +
    '.ps-home-hours{display:inline-block;margin-top:9px;font-size:12px;font-weight:600;color:#cfe3ef;' +
      'border:1px solid rgba(134,238,228,.30);border-radius:999px;padding:4px 12px;background:rgba(134,238,228,.07);}' +
    '.ps-home-links{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:12px;}' +
    '.ps-home-links a{font-size:12px;font-weight:700;letter-spacing:.08em;color:#EAF6F3;text-decoration:none;' +
      'border:1px solid rgba(234,246,255,.28);border-radius:999px;padding:6px 13px;background:rgba(234,246,255,.06);}' +
    '.ps-home-links a:hover{background:rgba(134,238,228,.16);}' +
    '.ps-home-sec{margin:18px 0 10px;font-size:11px;font-weight:700;letter-spacing:.22em;' +
      'text-transform:uppercase;color:#9FD8D0;}' +
    '.ps-bal{margin-top:16px;font-size:14px;font-weight:700;color:#EAF6F3;}' +
    '.ps-bal span{color:#f2b63c;}' +
    '.ps-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;align-content:start;}' +
    '.ps-card{border:1px solid rgba(134,238,228,.22);border-radius:10px;padding:9px 6px;text-align:center;background:rgba(255,255,255,.05);}' +
    '.ps-tile{height:36px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:21px;}' +
    '.ps-cname{margin-top:6px;font-size:13px;font-weight:600;color:#EAF6F3;}' +
    '.ps-cmeta{font-size:11.5px;color:#9FB8B2;margin-top:2px;}' +
    '.ps-buy{margin-top:7px;cursor:pointer;font:600 12.5px inherit;color:#06231f;background:#8ef7e8;border:0;' +
      'border-radius:999px;padding:6px 14px;}' +
    '.ps-buy:disabled{background:#5c6f6a;color:#cfe3ef;cursor:default;}' +
    '.ps-refuse{font-size:11.5px;color:#ff9d7a;min-height:14px;margin-top:4px;font-weight:600;}' +
    '.ps-empty{text-align:center;font-size:14px;line-height:1.7;color:rgba(207,227,239,.8);padding:6px 4px;}' +
    '.ps-home-foot{margin-top:12px;font-size:10.5px;font-weight:700;letter-spacing:.2em;' +
      'text-transform:uppercase;color:rgba(159,216,208,.55);}' +
    '@media (max-width:680px){ .ps-home-card{width:calc(100vw - 28px);padding:20px 16px 14px;} ' +
      '.ps-grid{grid-template-columns:repeat(2,1fr);} }' +
    '#ps-video{position:fixed;inset:0;z-index:11500;display:none;align-items:center;justify-content:center;' +
      'background:rgba(4,8,11,.55);font-family:"Avenir Next","Segoe UI",Manrope,sans-serif;}' +
    '#ps-video.open{display:flex;}' +
    '.psv-frame{position:relative;width:min(88vw,860px);background:#0b1116;border-radius:10px;' +
      'box-shadow:0 24px 70px rgba(0,0,0,.65);overflow:hidden;color:#eaf6ff;}' +
    '.psv-frame video{display:block;width:100%;height:auto;max-height:68vh;background:#000;}' +
    '.psv-badge{position:absolute;top:10px;left:10px;z-index:3;display:flex;align-items:center;gap:8px;pointer-events:none;}' +
    '.psv-badge .psv-ad{background:#f2b63c;color:#0b1116;font-weight:800;font-size:13px;letter-spacing:.06em;' +
      'border-radius:6px;padding:4px 9px;}' +
    '.psv-badge .psv-store{font-weight:700;font-size:13.5px;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.9);}' +
    '.psv-loading{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:2;' +
      'font-size:14px;font-weight:600;color:#cfe3ef;background:rgba(0,0,0,.35);}' +
    '.psv-loading.on{display:flex;}' +
    '.psv-x{position:absolute;top:8px;right:10px;z-index:3;width:36px;height:36px;border-radius:50%;border:0;cursor:pointer;' +
      'background:rgba(9,16,22,.65);color:#eaf6ff;font-size:20px;line-height:1;}' +
    '.psv-bar{display:flex;align-items:center;gap:10px;padding:10px 14px;}' +
    '.psv-caption{flex:1 1 auto;font-size:13px;font-weight:600;color:#cfe3ef;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.psv-btn{cursor:pointer;font:600 12.5px inherit;color:#0b1116;background:#8ef7e8;border:0;border-radius:999px;padding:6px 14px;}' +
    '.psv-btn.ghost{background:rgba(234,246,255,.14);color:#eaf6ff;}' +
    '@media (max-width:680px){ .psv-frame{width:94vw;} .psv-bar{flex-wrap:wrap;} }';
  document.head.appendChild(css);

  /* ---------------- DOM scaffolding ---------------- */
  var layer = document.createElement('div');
  layer.id = 'ps-layer'; layer.style.display = 'none';
  document.body.appendChild(layer);
  var boardEl = document.createElement('div');
  boardEl.id = 'ps-board'; boardEl.style.display = 'none';
  layer.appendChild(boardEl);
  /* the lobby store list (Han 2026-11-18; centred reel form
     Han 2026-12-19): a city-list-form reel inside the layer - it
     hides with the layer while the mini home is open and returns
     with it, like the signs did. */
  var listEl = document.createElement('div');
  listEl.id = 'ps-list';
  var listHead = document.createElement('div');
  listHead.className = 'ps-list-head';
  listEl.appendChild(listHead);
  var listSub = document.createElement('div');
  listSub.className = 'ps-list-sub';
  listEl.appendChild(listSub);
  var reelEl = document.createElement('div');
  reelEl.id = 'ps-reel';
  listEl.appendChild(reelEl);
  var visitBtn = document.createElement('button');
  visitBtn.type = 'button'; visitBtn.id = 'ps-visit'; visitBtn.textContent = 'Visit';
  listEl.appendChild(visitBtn);
  layer.appendChild(listEl);
  var cross = document.createElement('div');
  cross.id = 'ps-cross'; cross.style.display = 'none';
  document.body.appendChild(cross);
  var homeEl = document.createElement('div');
  homeEl.id = 'ps-home'; homeEl.setAttribute('aria-hidden', 'true');
  homeEl.innerHTML =
    '<div class="ps-home-card">' +
      '<button type="button" class="ps-home-x" aria-label="Close">&times;</button>' +
      '<div class="ps-home-body"></div>' +
    '</div>';
  document.body.appendChild(homeEl);
  var homeBody = homeEl.querySelector('.ps-home-body');
  homeEl.querySelector('.ps-home-x').addEventListener('click', closeHome);
  visitBtn.addEventListener('click', function () {
    var b = bays[state.reelIdx];
    if (b) selectStore(b.store);
  });
  reelEl.addEventListener('scroll', onReelScroll, { passive: true });
  ['wheel', 'pointerdown', 'touchstart'].forEach(function (ev) {
    reelEl.addEventListener(ev, function () { lastReelTouch = Date.now(); reelProgUntil = 0; }, { passive: true });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (state.video.open) { e.preventDefault(); e.stopPropagation(); closeVideoToLobby(); return; }
    if (state.home.open) { e.preventDefault(); e.stopPropagation(); closeHome(); }
  }, true);

  /* ---------------- the entry-video panel scaffolding ------------ */
  var videoEl = document.createElement('div');
  videoEl.id = 'ps-video'; videoEl.setAttribute('aria-hidden', 'true');
  videoEl.innerHTML =
    '<div class="psv-frame">' +
      '<video muted playsinline preload="metadata"></video>' +
      '<div class="psv-badge"><span class="psv-ad">&#44305;&#44256;</span><span class="psv-store"></span></div>' +
      '<div class="psv-loading"></div>' +
      '<button type="button" class="psv-x" aria-label="Close">&times;</button>' +
      '<div class="psv-bar">' +
        '<div class="psv-caption"></div>' +
        '<button type="button" class="psv-btn ghost psv-sound"></button>' +
        '<button type="button" class="psv-btn ghost psv-pause"></button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(videoEl);
  var vidEl = videoEl.querySelector('video');
  var vidStoreEl = videoEl.querySelector('.psv-store');
  var vidCaptionEl = videoEl.querySelector('.psv-caption');
  var vidLoadingEl = videoEl.querySelector('.psv-loading');
  var vidSoundBtn = videoEl.querySelector('.psv-sound');
  var vidPauseBtn = videoEl.querySelector('.psv-pause');
  var vidBarEl = videoEl.querySelector('.psv-bar');
  /* The skip control is created DETACHED: before 3.0 s it is not
     in the DOM at all (the design's honest wait), and it is
     appended the first time playback passes the mark. */
  var vidSkipBtn = document.createElement('button');
  vidSkipBtn.type = 'button'; vidSkipBtn.className = 'psv-btn psv-skip';
  videoEl.querySelector('.psv-x').addEventListener('click', function () { closeVideoToLobby(); });
  vidSkipBtn.addEventListener('click', function () { settleVideoToHome('skip'); });
  vidSoundBtn.addEventListener('click', function () {
    vidEl.muted = !vidEl.muted;
    paintVideoControls();
  });
  vidPauseBtn.addEventListener('click', function () {
    if (vidEl.paused) { var p = vidEl.play(); if (p && p.catch) p.catch(function () {}); }
    else vidEl.pause();
    paintVideoControls();
  });
  vidEl.addEventListener('playing', function () {
    if (!state.video.open || state.video.started) return;
    state.video.started = true;
    if (state.video.loadTimer) { clearTimeout(state.video.loadTimer); state.video.loadTimer = null; }
    vidLoadingEl.classList.remove('on');
    videoBeacon(state.video.store, 'start');
  });
  vidEl.addEventListener('timeupdate', function () {
    if (!state.video.open || state.video.skipShown) return;
    if (vidEl.currentTime >= VIDEO_SKIP_AT) {
      state.video.skipShown = true;
      vidBarEl.appendChild(vidSkipBtn);
    }
  });
  vidEl.addEventListener('ended', function () { settleVideoToHome('complete'); });
  vidEl.addEventListener('error', function () {
    /* A failed source never holds the mini home hostage: before
       playback it is the load-abandon path (no counter moves);
       mid-playback it settles silently to the mini home the same way. */
    if (!state.video.open || state.video.settled) return;
    state.video.settled = true;
    var store = state.video.store;
    closeVideoPanel();
    if (store) openHome(store);
  }, true);

  /* ---------------- geometry (the building's own record) -------- */
  /* PLACE EXPANSION (Han 2026-11-17): the address catch-all means
     a well-formed but unknown slug also lands in this module. If
     NEITHER the game's baked data nor the API knows the slug,
     there is no building to summon anyone into: clear the mark
     and return to the city page as a plain street visit, instead
     of stranding the visitor in a spaceless child session (the
     mark would otherwise hold the window in the place-child
     allowlist with no space and no door). A KNOWN building whose
     API is merely unreachable never bails: its geometry resolves
     from the bake and the retry board shows, exactly as before.
     A known building missing from a stale bake still enters on
     the API's geometry. */
  var bakeChecked = false;
  var bailedOut = false;
  var apiSettled = false;
  var geomWaitStarted = Date.now();
  var CITY_ROUTES = { vancouver: '/Vancouver', auckland: '/Auckland', tokyo: '/Tokyo',
                      newyork: '/NewYork', paris: '/Paris', london: '/London' };
  function failClosedUnknown(message) {
    if (bailedOut || state.entered) return;
    bailedOut = true;
    state.phase = 'refused';
    closeHome();
    if (state.video.open) { state.video.settled = true; closeVideoPanel(); }
    layer.style.display = 'none'; cross.style.display = 'none';
    listEl.classList.remove('show');
    boardEl.style.display = 'none';
    try { sessionStorage.removeItem('espil_store_space_v1'); } catch (e) {}
    toast(message || 'This building space is not available.');
    notifyParent('espil-store-close');
    if (window.opener && !window.opener.closed) {
      setTimeout(function () { try { window.close(); } catch (e) {} }, 350);
      setTimeout(function () {
        if (!window.closed) location.replace(CITY_ROUTES[CITY] || '/Vancouver');
      }, 1200);
    } else {
      setTimeout(function () { location.replace(CITY_ROUTES[CITY] || '/Vancouver'); }, 900);
    }
  }
  function maybeBailUnknown() {
    if (bailedOut || state.entered || state.geom) return;
    /* Known geometry enters even if the API fails. Unknown geometry
       fails closed once both sources have settled, or after a
       bounded wait so an API-known/geometry-absent answer cannot
       strand the child at street arrival. No list/home/purchase
       surface is shown before entry. */
    if (bakeChecked && apiSettled) {
      failClosedUnknown('This building space is not available.');
      return;
    }
    if (Date.now() - geomWaitStarted > 12000) {
      failClosedUnknown('This building space could not be loaded.');
    }
  }
  function resolveGeomFromBake() {
    fetch('assets/osm/' + CITY + '_places.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (doc) {
      bakeChecked = true;
      if (!doc || !Array.isArray(doc.b)) { maybeBailUnknown(); return; }
      var canon = canonicalSlugsOf(doc.b);
      for (var i = 0; i < doc.b.length; i++) {
        var rec = doc.b[i];
        if (rec && canon[i] === SLUG) {
          /* recIdx is set on the match even when the API answer
             already supplied the geometry: the extras sidecar
             join keys off it, and which source wins the geometry
             race must not decide whether the mini home gets the
             store's links. */
          recIdx = i;
          if (!state.geom) {
            state.geom = { cx: rec[0], cz: rec[1], w: rec[2], d: rec[3], name: rec[4] || null, addr: rec[5] || null };
            maybeEnter();
          }
          return;
        }
      }
      maybeBailUnknown();
    }).catch(function () { bakeChecked = true; maybeBailUnknown(); });
  }

  /* ---------------- the extras sidecar (store info) ------------- */
  /* The mini home's store information (Han 2026-12-19): opening
     hours, website and social links, baked by the map room into
     assets/osm/<city>_places_extras.json and keyed
     "recIdx:storeIdx" - the record index of this building in the
     shipped places file, and the store's index in that record's
     tenant list (the API answers stores in the same order; the
     join was spot-verified by store id at the reference
     building). Loaded lazily in the background - it never gates
     entry or a store press; when it lands while a mini home is
     open, the home re-renders with its links. A city or store
     with no sidecar entry simply renders no link slots: nothing
     is invented. */
  function loadExtras() {
    if (extrasState === 'loading' || extrasState === 'ok') return;
    extrasState = 'loading';
    fetch('assets/osm/' + CITY + '_places_extras.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (doc) {
      if (doc && doc.entries && typeof doc.entries === 'object') { extrasMap = doc.entries; extrasState = 'ok'; }
      else extrasState = 'error';
      if (state.home.open) renderHome();
    }).catch(function () { extrasState = 'error'; });
  }
  function extrasFor(store) {
    if (!extrasMap || recIdx < 0) return null;
    var idx = state.stores.indexOf(store);
    if (idx < 0) return null;
    return extrasMap[recIdx + ':' + idx] || null;
  }
  function httpUrl(v) {
    var s = String(v || '').trim();
    return /^https?:\/\//i.test(s) ? s : null;
  }
  function igUrl(v) {
    var s = String(v || '').trim();
    if (!s) return null;
    if (/^https?:\/\//i.test(s)) return s;
    s = s.replace(/^@+/, '').replace(/^instagram\.com\//i, '').replace(/\/+$/, '');
    return s ? 'https://www.instagram.com/' + s : null;
  }

  /* ---------------- the API (the only store/goods source) -------- */
  function loadPlace() {
    state.api = 'loading'; paintBoard();
    fetchJson(API_BASE + '/places/' + encodeURIComponent(CITY) + '/' + encodeURIComponent(SLUG)).then(function (d) {
      apiSettled = true;
      state.place = d.place || null;
      state.stores = Array.isArray(d.stores) ? d.stores : [];
      state.api = 'ok';
      if (!state.geom && d.place && d.place.center && d.place.size) {
        state.geom = { cx: d.place.center.x, cz: d.place.center.z, w: d.place.size.w, d: d.place.size.d, name: d.place.name, addr: d.place.address };
        maybeEnter();
      }
      if (state.place && window.__espilInside && window.__espilInside.placeSpace && state.place.name) {
        window.__espilInside.name = state.place.name;
      }
      buildBays(); paintBoard(); maybeBailUnknown();
    }, function () {
      apiSettled = true;
      state.api = 'error'; paintBoard();
      maybeBailUnknown();
    });
  }
  function loadItems(store, done) {
    if (itemsCache[store.id]) { done(itemsCache[store.id]); return; }
    if (itemsPending[store.id]) { itemsPending[store.id].push(done); return; }
    itemsPending[store.id] = [done];
    fetchJson(API_BASE + '/places/' + encodeURIComponent(CITY) + '/' + encodeURIComponent(SLUG) +
      '/stores/' + encodeURIComponent(store.id) + '/items').then(function (d) {
      itemsCache[store.id] = d;
      var q = itemsPending[store.id] || []; delete itemsPending[store.id];
      q.forEach(function (f) { f(d); });
    }, function () {
      var q = itemsPending[store.id] || []; delete itemsPending[store.id];
      q.forEach(function (f) { f(null); });
    });
  }
  /* Warm a store's answers before the press (Han 2026-12-19,
     the delay fix): the items and video answers are fetched in
     PARALLEL the moment intent shows - a bay aimed at, a row
     hovered or centred in the reel - so by the time the store
     is actually pressed both answers are already here and the
     press itself carries no serial network wait. Both loaders
     cache per store for the visit, so a prefetch costs at most
     one round trip per store, and the press path reuses the
     exact same functions - no second code path. */
  function prefetchStore(store) {
    if (!store) return;
    loadItems(store, function () {});
    loadVideo(store, function () {});
    loadExtras();
  }

  /* ---------------- the lobby ---------------- */
  function buildLobby() {
    if (lobby || !state.geom || typeof THREE === 'undefined') return false;
    var scene = dedicatedScene(); if (!scene) return false;
    var W = clamp(state.geom.w, 24, 48), D = clamp(state.geom.d, 24, 48);
    var g = new THREE.Group(); g.position.set(anchor.x, 0, anchor.z);
    function M(geo, mat, x, y, z, ry) {
      var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
      if (ry) m.rotation.y = ry; m.frustumCulled = false; g.add(m); return m;
    }
    function LM(c) { return new THREE.MeshLambertMaterial({ color: c }); }
    var fl = M(new THREE.PlaneGeometry(W, D), LM(0x59534a), 0, 0.01, 0); fl.rotation.x = -Math.PI / 2;
    var ce = M(new THREE.PlaneGeometry(W, D), LM(0xcfc9bb), 0, 4, 0); ce.rotation.x = Math.PI / 2;
    var wallMat = LM(0xbdb4a2);
    M(new THREE.BoxGeometry(W, 4, 0.4), wallMat, 0, 2, -D / 2);              /* north */
    var segW = (W - 2.4) / 2;                                                /* south, with the door gap */
    M(new THREE.BoxGeometry(segW, 4, 0.4), wallMat, -(1.2 + segW / 2), 2, D / 2);
    M(new THREE.BoxGeometry(segW, 4, 0.4), wallMat, (1.2 + segW / 2), 2, D / 2);
    M(new THREE.BoxGeometry(2.4, 1.0, 0.4), wallMat, 0, 3.5, D / 2);         /* lintel */
    M(new THREE.BoxGeometry(0.4, 4, D), wallMat, -W / 2, 2, 0);              /* west */
    M(new THREE.BoxGeometry(0.4, 4, D), wallMat, W / 2, 2, 0);               /* east */
    /* the door frame + EXIT sign, in the arena exit grammar */
    var postMat = LM(0x6d5a41);
    M(new THREE.BoxGeometry(0.3, 3.0, 0.3), postMat, -1.2, 1.5, D / 2 - 0.1);
    M(new THREE.BoxGeometry(0.3, 3.0, 0.3), postMat, 1.2, 1.5, D / 2 - 0.1);
    var exitCvs = document.createElement('canvas'); exitCvs.width = 256; exitCvs.height = 96;
    var ectx = exitCvs.getContext('2d');
    ectx.fillStyle = '#20242c'; ectx.fillRect(0, 0, 256, 96);
    ectx.fillStyle = '#f2b63c'; ectx.font = '700 56px "Avenir Next","Segoe UI",sans-serif';
    ectx.textAlign = 'center'; ectx.textBaseline = 'middle'; ectx.fillText('EXIT', 128, 50);
    var ex = M(new THREE.PlaneGeometry(1.5, 0.56), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(exitCvs) }), 0, 2.6, D / 2 - 0.25);
    ex.rotation.y = Math.PI;
    var rug = M(new THREE.PlaneGeometry(4.4, 3), LM(0x74353a), 0, 0.03, D / 2 - 2.4); rug.rotation.x = -Math.PI / 2;
    scene.add(g);
    lobby = { group: g, W: W, D: D };
    window.__espilPlaceSpaceRect = { x0: anchor.x - W / 2, z0: anchor.z - D / 2, x1: anchor.x + W / 2, z1: anchor.z + D / 2 };
    return true;
  }

  /* Bays: the API's stores, in answer order, along the north, east
     and west walls. A bay is a counter + frame on the wall; its
     entry in the lobby store list is one .ps-row (same order).
     Stores that cannot fit the wall perimeter are cut in order
     and counted on the board. */
  function buildBays() {
    if (!lobby || state.api !== 'ok' || bays.length) return;
    var W = lobby.W, D = lobby.D;
    var runs = [
      { wall: 'N', len: W - 2 }, { wall: 'E', len: D - 2 }, { wall: 'W', len: D - 2 }
    ];
    var caps = runs.map(function (r) { return Math.floor(r.len / 3.5); });
    var totalCap = caps[0] + caps[1] + caps[2];
    var placedStores = state.stores.slice(0, totalCap);
    state.overflow = state.stores.length - placedStores.length;
    var perRun = [[], [], []];
    var idx = 0;
    for (var ri = 0; ri < 3; ri++) {
      while (perRun[ri].length < caps[ri] && idx < placedStores.length) perRun[ri].push(placedStores[idx++]);
    }
    function LM(c) { return new THREE.MeshLambertMaterial({ color: c }); }
    var frameMat = LM(0x6d5a41), counterMat = LM(0x74563a), topMat = LM(0xe8e2d2), boardMat = LM(0x2c313a);
    perRun.forEach(function (list, r) {
      if (!list.length) return;
      var run = runs[r], bw = run.len / list.length;
      list.forEach(function (store, i) {
        var off = -run.len / 2 + bw * (i + 0.5);
        var bg = new THREE.Group();
        var cw = Math.min(bw * 0.82, 6);
        function M(geo, mat, x, y, z) {
          var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.frustumCulled = false; bg.add(m); return m;
        }
        M(new THREE.BoxGeometry(cw, 1.05, 1.0), counterMat, 0, 0.53, 0.9);
        M(new THREE.BoxGeometry(cw, 0.08, 1.2), topMat, 0, 1.09, 0.9);
        M(new THREE.BoxGeometry(0.18, 2.9, 0.18), frameMat, -cw / 2, 1.45, 0.1);
        M(new THREE.BoxGeometry(0.18, 2.9, 0.18), frameMat, cw / 2, 1.45, 0.1);
        M(new THREE.BoxGeometry(cw + 0.3, 0.16, 0.18), frameMat, 0, 2.95, 0.1);
        M(new THREE.PlaneGeometry(Math.max(cw - 0.4, 1), 0.62), boardMat, 0, 2.55, 0.12);
        var ax, az;
        if (run.wall === 'N') { bg.position.set(off, 0, -D / 2 + 0.25); ax = anchor.x + off; az = anchor.z - D / 2 + 0.22; }
        else if (run.wall === 'E') { bg.rotation.y = -Math.PI / 2; bg.position.set(W / 2 - 0.25, 0, off); ax = anchor.x + W / 2 - 0.22; az = anchor.z + off; }
        else { bg.rotation.y = Math.PI / 2; bg.position.set(-W / 2 + 0.25, 0, off); ax = anchor.x - W / 2 + 0.22; az = anchor.z + off; }
        lobby.group.add(bg);
        var el = document.createElement('button');
        el.type = 'button'; el.className = 'ps-row';
        el.setAttribute('data-store-id', store.id);
        el.setAttribute('data-store-name', store.name);
        var nm = document.createElement('span');
        nm.className = 'ps-row-name'; nm.textContent = store.name;
        nm.setAttribute('title', store.name);
        el.appendChild(nm);
        var bay = { store: store, ax: ax, ay: 2.55, az: az, el: el };
        bays.push(bay);
        var bayIdx = bays.length - 1;
        /* the reel's click grammar (the city list's): a click
           centres the row first; a click on the already-centred
           row opens the store. Hover / focus is intent - it
           warms the store's answers (see prefetchStore). */
        el.addEventListener('click', function () {
          if (state.reelIdx === bayIdx) selectStore(store);
          else { centreRow(bayIdx, true); setReelSel(bayIdx); }
        });
        el.addEventListener('pointerenter', function () { prefetchStore(store); });
        el.addEventListener('focus', function () { prefetchStore(store); });
        reelEl.appendChild(el);
      });
    });
    if (bays.length) {
      listEl.classList.add('show');
      reelEl.scrollTop = 0;
      setReelSel(0);
      loadExtras();
    }
    paintBoard();
  }

  /* ---------------- the centred reel ----------------------------- */
  /* Row height is fixed by the stylesheet (46 px); with the
     reel's symmetric padding, row i sits centred exactly at
     scrollTop = i * 46. The centred row carries .sel (the warm
     enlarged treatment) and is the Visit button's store. */
  var ROW_H = 46;
  function setReelSel(idx) {
    if (idx === state.reelIdx) return;
    state.reelIdx = idx;
    bays.forEach(function (b, i) { b.el.classList.toggle('sel', i === idx); });
    var b = bays[idx];
    if (b) prefetchStore(b.store);
  }
  function centreRow(idx, smooth) {
    if (!bays[idx]) return;
    /* While a programmatic centre animation runs, the reel's
       own scroll events report the positions it passes through;
       the scroll handler must not read them as a new selection
       (it would snap the selection back to wherever the
       animation started). A hand on the reel ends the window
       at once (see the touch listeners). */
    if (smooth) reelProgUntil = Date.now() + 450;
    try { reelEl.scrollTo({ top: idx * ROW_H, behavior: smooth ? 'smooth' : 'auto' }); }
    catch (e) { reelEl.scrollTop = idx * ROW_H; }
  }
  function onReelScroll() {
    if (!bays.length) return;
    if (Date.now() < reelProgUntil) return;
    var idx = Math.max(0, Math.min(bays.length - 1, Math.round(reelEl.scrollTop / ROW_H)));
    setReelSel(idx);
  }

  /* ---------------- the status board (signage wall) -------------- */
  function paintBoard() {
    if (!lobby) { boardEl.style.display = 'none'; return; }
    boardEl.style.display = '';
    boardEl.setAttribute('data-ax', anchor.x);
    boardEl.setAttribute('data-az', anchor.z - lobby.D / 2 + 0.22);
    if (state.api === 'loading' || state.api === 'idle') {
      boardEl.textContent = 'Loading the building\u2019s stores\u2026';
    } else if (state.api === 'error') {
      boardEl.textContent = 'The store list could not be loaded.\nThe exit door still works.';
      var rb = document.createElement('button');
      rb.type = 'button'; rb.className = 'ps-retry'; rb.textContent = 'Retry';
      rb.addEventListener('click', function () { loadPlace(); });
      boardEl.appendChild(document.createElement('br'));
      boardEl.appendChild(rb);
    } else {
      var title = (state.place && (state.place.name || state.place.address)) ||
                  (state.geom && (state.geom.name || state.geom.addr)) || 'Building';
      listHead.textContent = title;
      listHead.setAttribute('title', title);
      var sub = state.stores.length + (state.stores.length === 1 ? ' store' : ' stores');
      if (state.overflow > 0) sub += ' \u00B7 +' + state.overflow + ' more';
      listSub.textContent = sub;
      var line = title + '\n' + sub;
      boardEl.textContent = line;
    }
  }

  /* ---------------- board projection + aim ---------------------- */
  var _v = null;
  function project(el, ax, ay, az, cam) {
    if (!_v) _v = new THREE.Vector3();
    _v.set(ax, ay, az).project(cam);
    if (_v.z > 1 || _v.z < -1) { el.style.display = 'none'; return false; }
    el.style.display = '';
    el.style.left = ((_v.x * 0.5 + 0.5) * window.innerWidth) + 'px';
    el.style.top = ((-_v.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    return true;
  }
  function labelTick() {
    if (state.phase !== 'in') return;
    requestAnimationFrame(labelTick);
    if (state.home.open) return;
    var cam = window.__espilMapCameraObj ? window.__espilMapCameraObj() : null;
    if (!cam || typeof THREE === 'undefined') return;
    if (lobby) project(boardEl, anchor.x, 3.1, anchor.z - lobby.D / 2 + 0.22, cam);
    /* aim: the bay closest to the view centre line; its list
       row carries the highlight (the .aimed toggle below). */
    var fpv = window.__espilKbFpvState ? window.__espilKbFpvState() : null;
    var pose = window.__espilPlayerPose ? window.__espilPlayerPose() : null;
    var best = null, bestAng = 0.22;
    if (fpv && pose) {
      var dx = -Math.sin(fpv.yaw), dz = -Math.cos(fpv.yaw);
      for (var j = 0; j < bays.length; j++) {
        var tx = bays[j].ax - pose.x, tz = bays[j].az - pose.z;
        var dist = Math.sqrt(tx * tx + tz * tz);
        if (dist < 0.01 || dist > 60) continue;
        var cos = (tx * dx + tz * dz) / dist;
        var ang = Math.acos(Math.max(-1, Math.min(1, cos)));
        if (ang < bestAng) { bestAng = ang; best = bays[j].store; }
      }
    }
    if (best !== state.aimed) {
      state.aimed = best;
      bays.forEach(function (b) { b.el.classList.toggle('aimed', !!best && b.store === best); });
      if (best) {
        /* aiming is intent: warm the store's answers, and -
           unless the player is working the reel by hand right
           now - bring the aimed store to the reel's centre, so
           the list and the crosshair always agree. */
        prefetchStore(best);
        if (Date.now() - lastReelTouch > 1500) {
          for (var k = 0; k < bays.length; k++) {
            if (bays[k].store === best) { centreRow(k, true); setReelSel(k); break; }
          }
        }
      }
    }
  }

  /* ---------------- the entry video ------------------------------- */
  /* Frequency: once per store per visit. The seen-set lives in
     sessionStorage - it dies with this child window, which IS the
     visit - and never reaches localStorage, so no stale record
     follows the player into the next visit. */
  function videoSeenSet() {
    try {
      var a = JSON.parse(sessionStorage.getItem(VIDEO_SEEN_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function videoSeen(id) { return videoSeenSet().indexOf(id) >= 0; }
  function videoMarkSeen(id) {
    try {
      var a = videoSeenSet();
      if (a.indexOf(id) < 0) { a.push(id); sessionStorage.setItem(VIDEO_SEEN_KEY, JSON.stringify(a)); }
    } catch (e) {}
  }
  /* The counting beacon (DESIGN §8): the body is exactly one word,
     {event}. It carries the store's identity in the path (city /
     slug / store id - the same public identifiers the read routes
     use) and NOTHING about the player: no user id, no session id,
     no guest identifier, no coordinates, no timestamp (the server
     files it under its own receive month). Sent as a text/plain
     blob so the beacon stays a simple request; fire-and-forget -
     a failed count never touches playback or purchase. */
  function videoBeacon(store, event) {
    if (!store) return;
    try {
      var url = API_BASE + '/places/' + encodeURIComponent(CITY) + '/' + encodeURIComponent(SLUG) +
        '/stores/' + encodeURIComponent(store.id) + '/video-events';
      var body = JSON.stringify({ event: event });
      var sent = false;
      if (navigator.sendBeacon) {
        try { sent = navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=UTF-8' })); } catch (e) {}
      }
      if (!sent) {
        fetch(url, { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, keepalive: true })
          .catch(function () {});
      }
    } catch (e) {}
  }
  /* BGM ducking while the panel is open, through the landing
     audio machine the water build already uses (EspilAudio.
     setMuffle: a lowpass settle, or a volume duck where the
     graph is unavailable). The panel's minutes belong to the
     store; closing the panel - by any path - restores. Guarded:
     no audio machine, no duck, no error. */
  function videoDuck(on) {
    try { if (window.EspilAudio && window.EspilAudio.setMuffle) window.EspilAudio.setMuffle(!!on); } catch (e) {}
  }
  function videoStrings() {
    return (lang() === 'ko')
      ? { captionSuffix: ' \uD64D\uBCF4 \uC601\uC0C1', loading: '\uC601\uC0C1\uC744 \uBD88\uB7EC\uC624\uB294 \uC911\u2026',
          skip: '\uAC74\uB108\uB6F0\uAE30', soundOn: '\uC18C\uB9AC \uCF1C\uAE30', soundOff: '\uC18C\uB9AC \uB044\uAE30',
          pause: '\uC77C\uC2DC\uC815\uC9C0', play: '\uC7AC\uC0DD' }
      : { captionSuffix: ' promotional video', loading: 'Loading the video\u2026',
          skip: 'Skip', soundOn: 'Sound on', soundOff: 'Sound off', pause: 'Pause', play: 'Play' };
  }
  function paintVideoControls() {
    var s = videoStrings();
    vidSoundBtn.textContent = vidEl.muted ? s.soundOn : s.soundOff;
    vidPauseBtn.textContent = vidEl.paused ? s.play : s.pause;
    vidSkipBtn.textContent = s.skip;
  }
  function loadVideo(store, done) {
    if (videoCache[store.id]) { done(videoCache[store.id]); return; }
    if (videoPending[store.id]) { videoPending[store.id].push(done); return; }
    videoPending[store.id] = [done];
    fetchJson(API_BASE + '/places/' + encodeURIComponent(CITY) + '/' + encodeURIComponent(SLUG) +
      '/stores/' + encodeURIComponent(store.id) + '/video').then(function (d) {
      videoCache[store.id] = d;
      var q = videoPending[store.id] || []; delete videoPending[store.id];
      q.forEach(function (f) { f(d); });
    }, function () {
      var q = videoPending[store.id] || []; delete videoPending[store.id];
      q.forEach(function (f) { f(null); });
    });
  }
  function openVideoPanel(store, video) {
    state.video.open = true; state.video.store = store; state.video.info = video;
    state.video.started = false; state.video.settled = false; state.video.skipShown = false;
    videoMarkSeen(store.id);
    var s = videoStrings();
    vidStoreEl.textContent = store.name;
    vidCaptionEl.textContent = store.name + s.captionSuffix;
    vidLoadingEl.textContent = s.loading;
    vidLoadingEl.classList.add('on');
    if (vidSkipBtn.parentNode) vidSkipBtn.parentNode.removeChild(vidSkipBtn);
    vidEl.muted = true;
    if (video.posterUrl) vidEl.setAttribute('poster', video.posterUrl); else vidEl.removeAttribute('poster');
    vidEl.src = video.url;
    paintVideoControls();
    layer.style.display = 'none'; cross.style.display = 'none';
    videoEl.classList.add('open'); videoEl.setAttribute('aria-hidden', 'false');
    videoDuck(true);
    /* If playback has not begun within the draft window, the
       video is abandoned and the mini home opens - a slow or missing
       file never holds the purchase hostage. Nothing is counted:
       'start' fires only on the 'playing' event. */
    state.video.loadTimer = setTimeout(function () {
      if (!state.video.open || state.video.started || state.video.settled) return;
      state.video.settled = true;
      closeVideoPanel();
      openHome(store);
    }, VIDEO_LOAD_MS);
    var p = vidEl.play();
    if (p && p.catch) p.catch(function () {});
  }
  function closeVideoPanel() {
    if (state.video.loadTimer) { clearTimeout(state.video.loadTimer); state.video.loadTimer = null; }
    state.video.open = false; state.video.store = null; state.video.info = null;
    try { vidEl.pause(); vidEl.removeAttribute('src'); vidEl.load(); } catch (e) {}
    videoEl.classList.remove('open'); videoEl.setAttribute('aria-hidden', 'true');
    videoDuck(false);
  }
  /* X close (and Esc): the panel closes to the LOBBY - the mini
     home does NOT follow - and the instance counts as neither a
     completion nor a skip (mid-play abandonment). */
  function closeVideoToLobby() {
    if (!state.video.open) return;
    state.video.settled = true;
    closeVideoPanel();
    if (state.phase === 'in') { layer.style.display = ''; cross.style.display = ''; }
  }
  /* The end of the video, or the skip control: exactly one of
     complete / skip is beaconed (and only if playback actually
     started), then the mini home opens. */
  function settleVideoToHome(kind) {
    if (!state.video.open || state.video.settled) return;
    state.video.settled = true;
    var store = state.video.store;
    if (state.video.started && (kind === 'complete' || kind === 'skip')) videoBeacon(store, kind);
    closeVideoPanel();
    if (store) openHome(store);
  }

  /* ---------------- the store mini home ------------------------- */
  function typeLabel(t) {
    var map = {
      convenience_store: 'Convenience store', restaurant: 'Restaurant',
      fast_food_restaurant: 'Fast food restaurant', sporting_goods_store: 'Sporting goods store',
      cafe: 'Caf\u00E9', bakery: 'Bakery', grocery_or_supermarket: 'Grocery store',
      clothing_store: 'Clothing store', book_store: 'Book store', pharmacy: 'Pharmacy',
      bar: 'Bar', meal_takeaway: 'Takeaway', store: 'Store', point_of_interest: 'Place'
    };
    if (map[t]) return map[t];
    var s = String(t || 'store').replace(/_/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function stockMap() {
    var parsed = null;
    try { parsed = JSON.parse(localStorage.getItem(STOCK_KEY) || 'null'); } catch (e) {}
    /* The shared key's current shape is the per-item map, keyed by
       item name - read exactly as modules/store.js reads it. (The
       pre-catalogue bare-number shape is deliberately NOT read
       here: naming its one item would put a goods-name literal in
       this module, which the design forbids; that shape has been
       migrated on read by store.js since the catalogue landed, and
       an unmigrated remnant simply reads as defaults here.) */
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      var m = {};
      Object.keys(parsed).forEach(function (k) { if (typeof parsed[k] === 'number') m[k] = Math.max(0, Math.floor(parsed[k])); });
      return m;
    }
    return {};
  }
  function stockSet(m) { try { localStorage.setItem(STOCK_KEY, JSON.stringify(m)); } catch (e) {} }
  function stockOf(item) {
    var s = stockMap();
    return (typeof s[item.name] === 'number') ? s[item.name] : item.initialStock;
  }

  function openHome(store) {
    state.home.open = true; state.home.store = store; state.home.data = null;
    state.home.failed = false;
    homeEl.classList.add('open'); homeEl.setAttribute('aria-hidden', 'false');
    layer.style.display = 'none'; cross.style.display = 'none';
    loadExtras();
    renderHome();
    loadItems(store, function (d) {
      if (!state.home.open || state.home.store !== store) return;
      if (!d) { state.home.failed = true; renderHome(); return; }
      state.home.data = d; renderHome();
    });
  }
  /* Selecting a store asks about its entry video first (DESIGN
     §1-3): a registered video this visit has not shown plays in
     the panel, and the mini home follows its end or skip. No video -
     or a failed video lookup, which is treated as no video so
     the lookup never gates the purchase path - and a store this
     visit already showed go straight to the mini home, exactly the
     pre-video behaviour. The items answer is requested in
     PARALLEL with the video lookup (Han 2026-12-19, the delay
     fix): it used to start only after the surface opened, so
     every first press paid two serial round trips; now the
     second is already running - and usually already answered,
     from the aim/hover prefetch - while the first resolves. */
  function selectStore(store) {
    if (state.phase !== 'in' || state.home.open || state.video.open) return;
    loadItems(store, function () {});
    if (videoSeen(store.id)) { openHome(store); return; }
    var seq = ++state.video.fetchSeq;
    loadVideo(store, function (d) {
      if (seq !== state.video.fetchSeq) return;
      if (state.phase !== 'in' || state.home.open || state.video.open) return;
      if (d && d.videoState === 'registered' && d.video && d.video.url) openVideoPanel(store, d.video);
      else openHome(store);
    });
  }
  function closeHome() {
    if (!state.home.open) return;
    state.home.open = false; state.home.store = null; state.home.data = null;
    homeEl.classList.remove('open'); homeEl.setAttribute('aria-hidden', 'true');
    if (state.phase === 'in') { layer.style.display = ''; cross.style.display = ''; }
  }
  function renderHome() {
    var store = state.home.store; if (!store) return;
    var d = state.home.data;
    homeBody.innerHTML = '';
    /* the store itself: type, name, where it lives - all from
       the building's real records, nothing composed. */
    var ty = document.createElement('div'); ty.className = 'ps-type'; ty.textContent = typeLabel(store.type);
    var h = document.createElement('div'); h.className = 'ps-home-name'; h.textContent = store.name;
    var where = document.createElement('div'); where.className = 'ps-home-where';
    var placeName = (state.place && state.place.name) || (state.geom && state.geom.name) || '';
    var placeAddr = (state.place && state.place.address) || (state.geom && state.geom.addr) || '';
    where.textContent = [placeName, placeAddr].filter(Boolean).join(' \u00B7 ');
    homeBody.appendChild(ty); homeBody.appendChild(h); homeBody.appendChild(where);
    /* the store's own information, from the extras sidecar:
       hours chip and link pills - only the slots the data
       actually carries. The store's About lives on its own
       pages; the pills lead there. */
    var ex = extrasFor(store);
    if (ex) {
      if (ex.h) {
        var hours = document.createElement('span'); hours.className = 'ps-home-hours';
        hours.textContent = ex.h;
        var hw = document.createElement('div'); hw.appendChild(hours);
        homeBody.appendChild(hw);
      }
      var links = [
        ['Website', httpUrl(ex.w)],
        ['Facebook', httpUrl(ex.s && ex.s.fb)],
        ['Instagram', igUrl(ex.s && ex.s.ig)],
        ['YouTube', httpUrl(ex.s && ex.s.yt)]
      ].filter(function (p) { return !!p[1]; });
      if (links.length) {
        var lr = document.createElement('div'); lr.className = 'ps-home-links';
        links.forEach(function (p) {
          var a = document.createElement('a');
          a.href = p[1]; a.target = '_blank'; a.rel = 'noopener noreferrer';
          a.textContent = p[0];
          lr.appendChild(a);
        });
        homeBody.appendChild(lr);
      }
    }
    /* what they sell: the goods surface, the empty state, or
       the failure state - the same answers the book carried before it. */
    var sec = document.createElement('div'); sec.className = 'ps-home-sec'; sec.textContent = 'What they sell';
    homeBody.appendChild(sec);
    if (state.home.failed) {
      var f = document.createElement('div'); f.className = 'ps-empty';
      f.textContent = 'The goods could not be loaded.';
      var rb = document.createElement('button');
      rb.type = 'button'; rb.className = 'ps-buy'; rb.textContent = 'Retry'; rb.disabled = false;
      rb.addEventListener('click', function () {
        state.home.failed = false; renderHome();
        loadItems(store, function (dd) {
          if (!state.home.open || state.home.store !== store) return;
          if (!dd) { state.home.failed = true; renderHome(); return; }
          state.home.data = dd; renderHome();
        });
      });
      f.appendChild(document.createElement('br')); f.appendChild(rb);
      homeBody.appendChild(f);
    } else if (!d) {
      var e2 = document.createElement('div'); e2.className = 'ps-empty'; e2.textContent = 'Opening the mini home\u2026';
      homeBody.appendChild(e2);
    } else if (d.goodsState !== 'registered' || !d.items.length) {
      var e = document.createElement('div'); e.className = 'ps-empty';
      e.textContent = (lang() === 'ko')
        ? '\uC544\uC9C1 \uBB3C\uAC74\uC774 \uB4F1\uB85D\uB418\uC9C0 \uC54A\uC740 \uAC00\uAC8C\uC785\uB2C8\uB2E4'
        : 'This store has no goods registered yet.';
      homeBody.appendChild(e);
    } else {
      var grid = document.createElement('div'); grid.className = 'ps-grid';
      d.items.forEach(function (item) { grid.appendChild(itemCard(store, item)); });
      homeBody.appendChild(grid);
    }
    var bal = document.createElement('div'); bal.className = 'ps-bal';
    bal.innerHTML = 'Your Leo \u00B7 <span></span>';
    bal.querySelector('span').textContent = 'Leo ' + leoBalance().toLocaleString('en-US');
    homeBody.appendChild(bal);
    var foot = document.createElement('div'); foot.className = 'ps-home-foot';
    foot.textContent = 'Espil Online \u00B7 Mini Home';
    homeBody.appendChild(foot);
  }
  function itemCard(store, item) {
    var n = stockOf(item);
    var card = document.createElement('div'); card.className = 'ps-card';
    var tile = document.createElement('div'); tile.className = 'ps-tile';
    tile.style.background = item.color || '#e8e2d2'; tile.textContent = item.glyph || '';
    var nm = document.createElement('div'); nm.className = 'ps-cname'; nm.textContent = item.name;
    var meta = document.createElement('div'); meta.className = 'ps-cmeta';
    meta.textContent = 'Leo ' + item.priceLeo + ' \u00B7 Stock ' + n;
    var buy = document.createElement('button');
    buy.type = 'button'; buy.className = 'ps-buy';
    buy.textContent = n > 0 ? 'Buy' : 'Sold out'; buy.disabled = n <= 0;
    var refuse = document.createElement('div'); refuse.className = 'ps-refuse';
    buy.addEventListener('click', function () { doBuy(store, item, meta, buy, refuse); });
    card.appendChild(tile); card.appendChild(nm); card.appendChild(meta); card.appendChild(buy); card.appendChild(refuse);
    return card;
  }
  function refuseLine(el, msg) {
    el.textContent = msg;
    setTimeout(function () { if (el.textContent === msg) el.textContent = ''; }, 2600);
  }
  /* One purchase, inside the mini home, through the existing pipeline:
     Leo debit -> stock decrement -> the espil-guide 'bought' event
     (the bag grant in panels.js listens for it) -> the purchase
     bridge emit. On a refusal NOTHING moves. */
  function doBuy(store, item, metaEl, buyEl, refuseEl) {
    var s = stockMap();
    var cur = (typeof s[item.name] === 'number') ? s[item.name] : item.initialStock;
    if (cur <= 0) { refuseLine(refuseEl, 'Sold out'); return; }
    var bal = leoBalance();
    if (bal < item.priceLeo) { refuseLine(refuseEl, 'Not enough Leo'); return; }
    leoSet(bal - item.priceLeo);
    s[item.name] = cur - 1; stockSet(s);
    try { window.dispatchEvent(new CustomEvent('espil-guide', { detail: { type: 'bought', item: item.name } })); } catch (e) {}
    bridgeEmit(store, item);
    metaEl.textContent = 'Leo ' + item.priceLeo + ' \u00B7 Stock ' + (cur - 1);
    if (cur - 1 <= 0) { buyEl.textContent = 'Sold out'; buyEl.disabled = true; }
    var balEl = homeBody.querySelector('.ps-bal span');
    if (balEl) balEl.textContent = 'Leo ' + leoBalance().toLocaleString('en-US');
    toast('Bought ' + item.name + ' for Leo ' + item.priceLeo);
  }
  /* The purchase bridge, in the popup's exact two-channel shape
     (design 9-4): the opener message with targetOrigin pinned to
     this origin, and the append-only shared record. The store
     field carries the store NAME - the parent's step gate judges
     by item name, and in a multi-store building the name is what
     identifies the store. */
  function bridgeEmit(store, item) {
    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(
          { type: 'espil-store-purchase', store: store.name, item: item.name, qty: 1, price: item.priceLeo },
          location.origin);
      }
    } catch (e) {}
    try {
      var a = JSON.parse(localStorage.getItem(PURCHASE_KEY) || '[]');
      if (!Array.isArray(a)) a = [];
      a.push({ item: item.name, qty: 1, price: item.priceLeo, store: store.name, at: Date.now() });
      if (a.length > 20) a = a.slice(a.length - 20);
      localStorage.setItem(PURCHASE_KEY, JSON.stringify(a));
    } catch (e) {}
  }

  /* ---------------- entry / exit --------------------------------- */
  function notifyParent(type) {
    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: type, store: SLUG }, location.origin);
      }
    } catch (e) {}
  }
  function maybeEnter() {
    if (state.entered || bailedOut || !state.geom) return;
    if (!window.__espilPlaceSpaceReady) return;
    if (!document.body.classList.contains('in-map')) return;
    var pose = window.__espilPlayerPose ? window.__espilPlayerPose() : null;
    if (!pose) return;
    if (!buildLobby()) return;
    preSummon = { x: pose.x, z: pose.z };
    var street = { x: state.geom.cx, z: state.geom.cz };
    var entered = window.__espilPlaceEnterSpace ? window.__espilPlaceEnterSpace({
      city: CITY, slug: SLUG,
      name: state.geom.name || null, address: state.geom.addr || null,
      anchor: anchor, street: street,
      door: { x: anchor.x, z: anchor.z + lobby.D / 2 },
      spawn: { x: anchor.x, z: anchor.z + lobby.D / 2 - 2.4 },
      yaw: 0
    }) : null;
    if (!entered) {
      /* Refused direct entry: no list, board, home or purchase
         surface opens over the map arrival. */
      state.entered = false; state.phase = 'refused';
      closeHome();
      layer.style.display = 'none'; cross.style.display = 'none';
      listEl.classList.remove('show');
      boardEl.style.display = 'none';
      if (lobby && lobby.group && lobby.group.parent) lobby.group.parent.remove(lobby.group);
      lobby = null; bays = [];
      window.__espilPlaceSpaceRect = null;
      failClosedUnknown('This building is outside the village and cannot be entered. Create an account to roam the whole city.');
      return;
    }
    state.entered = true; state.phase = 'in';
    layer.style.display = ''; cross.style.display = '';
    notifyParent('espil-store-open');
    paintBoard(); buildBays();
    requestAnimationFrame(labelTick);
  }
  function exitToStreet() {
    state.phase = 'exited';
    if (state.video.open) { state.video.settled = true; closeVideoPanel(); }
    closeHome();
    layer.style.display = 'none'; cross.style.display = 'none';
    if (lobby && lobby.group && lobby.group.parent) lobby.group.parent.remove(lobby.group);
    try { sessionStorage.removeItem('espil_store_space_v1'); } catch (e) {}
    if (window.__espilPlaceExitSpace) window.__espilPlaceExitSpace();
  }
  function exitSpace() {
    if (state.phase !== 'in') return;
    if (window.opener && !window.opener.closed) {
      state.phase = 'closing';
      notifyParent('espil-store-close');
      window.close();
      /* a refused close falls back to the same-window street return */
      setTimeout(function () { if (state.phase === 'closing') exitToStreet(); }, 700);
      return;
    }
    exitToStreet();
  }
  window.addEventListener('beforeunload', function () {
    if (state.phase === 'in') notifyParent('espil-store-close');
  });

  /* hooks the monolith's interact path calls (door + Use key) */
  window.__espilPlaceSpaceExit = exitSpace;
  window.__espilPlaceSpaceUse = function () {
    if (state.phase !== 'in' || state.home.open || state.video.open) return;
    if (state.aimed) selectStore(state.aimed);
    else toast('Look at a store, then press Space - or find its name in the store list.');
  };
  window.__espilPlaceSpace = {
    state: function () {
      return {
        armed: true, phase: state.phase, city: CITY, slug: SLUG,
        anchor: { x: anchor.x, z: anchor.z },
        localCoordinates: anchor.x === 0 && anchor.z === 0,
        dedicatedScene: !!(window.__espilStoreSpaceState && window.__espilStoreSpaceState().dedicatedScene),
        separateFromMapScene: !!(window.__espilStoreSpaceState && window.__espilStoreSpaceState().separateFromMapScene),
        storeSpace: window.__espilStoreSpaceState ? window.__espilStoreSpaceState() : null,
        rect: window.__espilPlaceSpaceRect || null,
        api: state.api,
        stores: state.stores.map(function (s) { return s.name; }),
        bays: bays.length, overflow: state.overflow,
        homeOpen: state.home.open,
        homeStore: state.home.store ? state.home.store.name : null,
        /* legacy aliases: the surface was the storybook before
           Han 2026-12-19; probes written against it keep reading
           the same truth under the old names. */
        bookOpen: state.home.open,
        bookStore: state.home.store ? state.home.store.name : null,
        reelIdx: state.reelIdx,
        reelStore: (bays[state.reelIdx] && bays[state.reelIdx].store) ? bays[state.reelIdx].store.name : null,
        recIdx: recIdx,
        extras: extrasState,
        videoOpen: state.video.open,
        videoStore: state.video.store ? state.video.store.name : null,
        videoStarted: state.video.started,
        videoSeen: state.stores.filter(function (s) { return videoSeen(s.id); }).map(function (s) { return s.name; }),
        aimed: state.aimed ? state.aimed.name : null,
        inside: !!(window.__espilInside && window.__espilInside.placeSpace),
        fpv: window.__espilKbFpvState ? window.__espilKbFpvState() : null
      };
    },
    select: function (name) {
      var s = state.stores.filter(function (x) { return x.name === name; })[0];
      if (s) selectStore(s);
    },
    closeHome: closeHome,
    closeBook: closeHome,
    exit: exitSpace
  };

  /* ---------------- boot ------------------------------------------ */
  resolveGeomFromBake();
  loadPlace();
  setInterval(function () { maybeEnter(); maybeBailUnknown(); }, 250);
  maybeEnter();
})();
