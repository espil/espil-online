
/* __espilEntryFlow v1 - Han's entry order (2026-10-28): Dive, then
   sign in / sign up, then gender, then the LOCATION pick, then the
   glass loading sequence. This module owns two pieces:
   (1) the sign-in modal's account zone, rebuilt as tabs - Sign up
       (ID first, then name, email, password) and Sign in (ID,
       password) - on the same on-device account store the social
       module uses (espil_accounts_v1, salted SHA-256), so accounts
       made in either form keep working; server accounts remain
       Han's pending D1 + Google OAuth step. Guests are numbered in
       entry order: the Worker assigns "Guest N" at join and this
       module adopts that name from the roster (with a client-side
       count as fallback until the Worker update deploys).
   (2) window.__espilEntryLocationGate - the arrival decision
       the character gate detours through. Batch D3 (Han
       2026-11-03) stopped the asking: the gate handed
       espilEntryStart a fixed first spawn in front of the Art
       Gallery as window.__espilSpawnPick; other cities entered
       directly. Location summon (Han 2026-11-18) restores the
       question in this chain - see the LOCATION SUMMON block at
       the gate: an unset device preference asks (fresh and
       returning users alike), 'always' receives silently,
       'never' is exactly the D3 judgement, which survives
       verbatim below as espilGateUsual. The Batch D3 spot
       picker implementation stays dormant. */
(function () {
  'use strict';
  if (window.__espilEntryFlow) return;
  window.__espilEntryFlow = true;

  var T = {
    signUp: {en:'Sign up'},
    signIn: {en:'Sign in'},
    idPh: {en:'ID (shown above your character)'},
    namePh: {en:'Name'},
    emailPh: {en:'Email'},
    pwPh: {en:'Password'},
    create: {en:'Create account and enter'},
    enter: {en:'Sign in and enter'},
    idRule: {en:'ID: 3-16 letters, numbers or underscore.'},
    nameRule: {en:'Please enter your name.'},
    emailRule: {en:'Please enter a valid email.'},
    pwRule: {en:'Password: 6 characters or more.'},
    taken: {en:'That ID is already taken. Sign in instead.'},
    created: {en:'Account created. Welcome, {id}.'},
    noAcct: {en:'No account with that ID yet. Sign up first.'},
    wrongPw: {en:'Wrong password.'},
    welcomeBack: {en:'Welcome back, {id}.'},
    locTitle: {en:'Where will you arrive?'},
    locSub: {en:'Pick your arrival spot in {city}.'},
    curLoc: {en:'My current location'},
    gallery: {en:'Vancouver Art Gallery'},
    robsonSq: {en:'Robson Square'},
    holt: {en:'Holt Renfrew'},
    waterfront: {en:'Waterfront'},
    stanley: {en:'Stanley Park'},
    englishBay: {en:'English Bay'},
    locating: {en:'Finding your location...'},
    outside: {en:'That is outside the playable area - arriving at the Art Gallery instead.'},
    noGeo: {en:'Location is unavailable - pick a place instead.'},
    geoAskTitle: {en:'Start where you really are?'},
    geoAskSub: {en:'Your location is checked on this device only, so you arrive at the matching place in the world. It is never sent to the server and never stored.'},
    geoMine: {en:'Start at my location'},
    geoUsual: {en:'Start at the usual place'},
    geoCentre: {en:'Start at the city centre'},
    geoLast: {en:'Start at my last place'},
    geoDontAsk: {en:"Don't ask again"},
    geoBack: {en:'Back'},
    geoFail: {en:'Your location could not be confirmed - starting at the usual place.'},
    geoInaccurate: {en:'That fix was too rough to trust - starting at the usual place.'},
    geoClamped: {en:'That is just outside the playable area - arriving at its nearest edge.'},
    geoOtherCity: {en:'You are in {city} - this dive still enters {here}. Starting at the usual place.'},
    geoFar: {en:'That is far from {here} - starting at the usual place.'},
    geoDeniedNote: {en:'Location permission is off in this browser - enter at the usual place, or allow location and pick the first row.'},
    locStepTitle: {en:'Your location'},
    locStepSub: {en:'Espil uses your location to place you in your city when you arrive.'},
    locStepUse: {en:'Use my location'},
    locStepSkip: {en:'Continue without location'},
    locStepSkipNote: {en:'Starting at the city centre.'},
    guestOnly: {en:'Accounts live on our server now. Sign in with Google, or register with your email and password - your character and progress save to your account.'}
  };
  function lang() { try { return window.__espilLang() || 'en'; } catch (e) { return 'en'; } }
  function t(k, vars) {
    var s = (T[k] && (T[k][lang()] || T[k].en)) || k;
    if (vars) for (var key in vars) s = s.split('{' + key + '}').join(vars[key]);
    return s;
  }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var css = document.createElement('style');
  css.textContent =
    '.eauth-tabs{display:flex;gap:8px;margin:0 0 12px}' +
    '.eauth-tab{flex:1;padding:9px 0;border-radius:10px;border:2px solid #cfa96f;background:linear-gradient(180deg,#fffdf6,#ffeecd);color:#8a6a3b;font:700 .8rem/1 "Manrope",sans-serif;letter-spacing:.06em;cursor:pointer}' +
    '.eauth-tab.on{background:linear-gradient(180deg,#ffe9b8,#ffd98c);color:#6b4a1f;border-color:#b57708}' +
    '.eauth-label{display:block;font:700 .66rem/1.4 "Manrope",sans-serif;letter-spacing:.14em;color:#8a6a3b;margin:8px 0 5px}' +
    '.eauth-pane input{display:block;width:100%;box-sizing:border-box;background:#fffdf6;border:1.5px solid #d9b380;border-radius:9px;padding:10px 11px;font-size:14px;color:#5a4020;outline:none}' +
    '.eauth-pane .espil-auth-btn{display:block;width:100%;appearance:none;border:2px solid #d97f10;border-radius:12px;padding:12px;margin-top:12px;background:linear-gradient(180deg,#ffb84d,#f08c1a);color:#fff;text-shadow:0 1px 2px rgba(120,60,0,.5);box-shadow:0 4px 12px rgba(190,110,10,.4);font:800 .78rem/1 "Manrope",sans-serif;letter-spacing:.08em;cursor:pointer}' +
    '#auth-msg{min-height:1.2em;margin:9px 0 0;font-size:.76rem;line-height:1.5;color:#c2571b}' +
    '#auth-session{margin:4px 0 0;font-size:.76rem;line-height:1.5;color:#8a6a3b}' +
    '#espil-locpick{position:fixed;inset:0;z-index:61;display:none;align-items:center;justify-content:center;background:rgba(4,12,14,.8);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
    '#espil-locpick[aria-hidden="false"]{display:flex}' +
    '.locpick-card{width:min(430px,92vw);border-radius:18px;padding:22px 22px 16px;background:linear-gradient(180deg,#fffbf0,#fff3dc);border:2px solid #d9b380;box-shadow:0 24px 60px rgba(90,60,20,.35);color:#5a4020;font-family:"Manrope",sans-serif}' +
    '.locpick-card h3{margin:0 0 4px;font-size:1.05rem;letter-spacing:.02em}' +
    '.locpick-card p{margin:0 0 14px;font-size:.8rem;opacity:.75}' +
    '.locpick-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}' +
    '.locpick-btn{padding:13px 10px;border-radius:12px;border:2px solid #cfa96f;background:linear-gradient(180deg,#fffdf6,#ffeecd);color:#6b4a1f;font:700 .82rem/1.25 "Manrope",sans-serif;cursor:pointer;text-align:center;box-shadow:inset 0 -3px 0 rgba(207,169,111,.35)}' +
    '.locpick-btn:hover,.locpick-btn:focus-visible{border-color:#b57708;background:linear-gradient(180deg,#ffe9b8,#ffd98c);outline:none}' +
    '.locpick-btn.wide{grid-column:1/-1;background:linear-gradient(180deg,#ffb84d,#f08c1a);border-color:#d97f10;color:#fff;text-shadow:0 1px 2px rgba(120,60,0,.5)}' +
    '.locpick-msg{min-height:18px;margin:10px 0 0;font-size:.78rem;color:#c2571b;text-align:center}' +
    '#espil-locsummon{position:fixed;inset:0;z-index:62;display:none;align-items:center;justify-content:center;background:rgba(4,12,14,.8);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
    '#espil-locsummon[aria-hidden="false"]{display:flex}' +
    '.locsummon-card{width:min(430px,92vw);border-radius:18px;padding:22px 22px 16px;background:linear-gradient(180deg,#fffbf0,#fff3dc);border:2px solid #d9b380;box-shadow:0 24px 60px rgba(90,60,20,.35);color:#5a4020;font-family:"Manrope",sans-serif}' +
    '.locsummon-card h3{margin:0 0 4px;font-size:1.05rem;letter-spacing:.02em}' +
    '.locsummon-card p{margin:0 0 14px;font-size:.8rem;opacity:.75}' +
    '.locsummon-list{display:flex;flex-direction:column;gap:9px}' +
    '.locsummon-row{padding:13px 10px;border-radius:12px;border:2px solid #cfa96f;background:linear-gradient(180deg,#fffdf6,#ffeecd);color:#6b4a1f;font:700 .82rem/1.25 "Manrope",sans-serif;cursor:pointer;text-align:center;box-shadow:inset 0 -3px 0 rgba(207,169,111,.35)}' +
    '.locsummon-row:hover,.locsummon-row:focus-visible{border-color:#b57708;background:linear-gradient(180deg,#ffe9b8,#ffd98c);outline:none}' +
    '.locsummon-row.primary{background:linear-gradient(180deg,#ffb84d,#f08c1a);border-color:#d97f10;color:#fff;text-shadow:0 1px 2px rgba(120,60,0,.5)}' +
    '.locsummon-row.dim{opacity:.55}' +
    '.locsummon-toggle{display:flex;align-items:center;gap:8px;padding:4px 2px;font:600 .8rem/1.3 "Manrope",sans-serif;color:#6b4a1f;cursor:pointer}' +
    '.locsummon-msg{min-height:18px;margin:10px 0 0;font-size:.78rem;color:#c2571b;text-align:center}' +
    '#espil-locstep{position:fixed;inset:0;z-index:62;display:none;align-items:center;justify-content:center;background:rgba(4,12,14,.8);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
    '#espil-locstep[aria-hidden="false"]{display:flex}' +
    '.locstep-card{width:min(430px,92vw);border-radius:18px;padding:22px 22px 16px;background:linear-gradient(180deg,#fffbf0,#fff3dc);border:2px solid #d9b380;box-shadow:0 24px 60px rgba(90,60,20,.35);color:#5a4020;font-family:"Manrope",sans-serif}' +
    '.locstep-card h3{margin:0 0 4px;font-size:1.05rem;letter-spacing:.02em}' +
    '.locstep-card p{margin:0 0 14px;font-size:.8rem;opacity:.75}' +
    '.locstep-list{display:flex;flex-direction:column;gap:9px}' +
    '.locstep-row{padding:13px 10px;border-radius:12px;border:2px solid #cfa96f;background:linear-gradient(180deg,#fffdf6,#ffeecd);color:#6b4a1f;font:700 .82rem/1.25 "Manrope",sans-serif;cursor:pointer;text-align:center;box-shadow:inset 0 -3px 0 rgba(207,169,111,.35)}' +
    '.locstep-row:hover,.locstep-row:focus-visible{border-color:#b57708;background:linear-gradient(180deg,#ffe9b8,#ffd98c);outline:none}' +
    '.locstep-row.primary{background:linear-gradient(180deg,#ffb84d,#f08c1a);border-color:#d97f10;color:#fff;text-shadow:0 1px 2px rgba(120,60,0,.5)}' +
    '.locstep-row[disabled]{opacity:.55;cursor:default}' +
    '.locstep-msg{min-height:18px;margin:10px 0 0;font-size:.78rem;color:#c2571b;text-align:center}';
  document.head.appendChild(css);

  /* ---------------- accounts (same store as the social module) --- */
  var LS_ACCOUNTS = 'espil_accounts_v1', LS_SESSION = 'espil_session_v1', LS_SESSION_PARK = 'espil_session_park_v1';
  function accounts() { try { var o = JSON.parse(localStorage.getItem(LS_ACCOUNTS) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } }
  function saveAccounts(o) { try { localStorage.setItem(LS_ACCOUNTS, JSON.stringify(o)); } catch (_) {} }
  function session() { try { var s = JSON.parse(localStorage.getItem(LS_SESSION) || 'null'); return s && s.id ? s : null; } catch (_) { return null; } }
  function isLoggedIn() {
    var ses = session();
    /* S0 activation (flip step 1): the basis is the SERVER
       session - espil_session_v1 as written from the Worker's
       /auth/session response (server:true). espil_accounts_v1
       is retired as an authority: records stay in place, never
       deleted, never read for auth. This is the swap PLAN.md S0
       names - the restore branch above goes live on it with no
       further spawn changes. */
    return !!(ses && ses.server === true && ses.id);
  }
  /* S0 activation (flip step 1): refresh the local session record
     from the Worker's server session at boot, so a Google return
     (the session arrives as a cookie) becomes the espil_session_v1
     record this module's gate reads. social.js runs the same sync
     for its surfaces. NOTE for rig verification: the sync fires at
     init, ahead of any entry interaction; the gate reads the
     record when it fires. */
  var API_BASE = (typeof window.__espilAuthApiBase === 'string' && window.__espilAuthApiBase) || 'https://api.espil.online';
  /* Character first-setup adoption (Han 2026-11-16,
     customizer-once/DESIGN.md §3.3): the server record is the
     truth and espil_character.setupDone is only its mirror.
     A server character overwrites the device's gender/bodyChoice
     and sets the mirror (a storage edit is undone at the next
     sync); no server record + a device choice POSTs that choice
     as the account's one-time setup (existing users keep the
     body they already picked - design §5.1). A failed POST
     leaves a pending mark and the next sync retries through
     this same path (§3.4 fail-soft). Guests never reach here:
     this runs only inside the signed-in branch below. */
  var ESPIL_BODY_CHOICES_EF = ['master', 'style1', 'style2', 'style3', 'style4'];
  function espilCharacterAdopt(character) {
    var rec = null;
    try { rec = JSON.parse(localStorage.getItem('espil_character') || 'null'); } catch (_) {}
    if (character && (character.gender === 'male' || character.gender === 'female') &&
        ESPIL_BODY_CHOICES_EF.indexOf(character.bodyChoice) >= 0) {
      var out = (rec && typeof rec === 'object') ? rec : {};
      out.gender = character.gender;
      out.bodyChoice = character.bodyChoice;
      out.setupDone = true;
      delete out.setupPending;
      try { localStorage.setItem('espil_character', JSON.stringify(out)); } catch (_) {}
      return;
    }
    if (character) return; /* malformed server value: assert nothing */
    if (rec && (rec.gender === 'male' || rec.gender === 'female') &&
        ESPIL_BODY_CHOICES_EF.indexOf(rec.bodyChoice) >= 0 && window.fetch) {
      var markPending = function () {
        try {
          var cur = JSON.parse(localStorage.getItem('espil_character') || 'null');
          if (cur && cur.setupDone !== true) { cur.setupPending = true; localStorage.setItem('espil_character', JSON.stringify(cur)); }
        } catch (_) {}
      };
      fetch(API_BASE + '/auth/character/setup', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gender: rec.gender, bodyChoice: rec.bodyChoice })
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (b) { return { status: r.status, body: b }; });
      }).then(function (res) {
        if (res && (res.status === 200 || res.status === 409) && res.body && res.body.character) {
          espilCharacterAdopt(res.body.character);
        } else { markPending(); }
      }).catch(function () { markPending(); });
    }
  }
  function serverSessionSync() {
    if (!window.fetch) return;
    fetch(API_BASE + '/auth/session', { credentials: 'include' }).then(function (r) {
      return r.status === 200 ? r.json() : null;
    }).then(function (body) {
      if (body && body.signedIn && body.user && body.user.name) {
        try {
          var sesRec = { id: body.user.name, uid: body.user.id, at: Date.now(), server: true };
          /* Owner-only designated body (Han 2026-11-17): the
             server designates the account's body (Lunaris for
             the owner's account) and carries it as
             designatedBody; mirror it onto the session record
             so the avatar builders and the presence join can
             read it. It is written ONLY from this server
             response, into a fresh object every sync - a mark
             the server no longer sends disappears here, and the
             espil_character record never carries it. */
          if (body.designatedBody === 'lunaris') sesRec.designatedBody = 'lunaris';
          localStorage.setItem(LS_SESSION, JSON.stringify(sesRec));
        } catch (_) {}
        try { localStorage.setItem('espil_username', body.user.name); } catch (_) {}
        try { localStorage.removeItem(LS_SESSION_PARK); } catch (_) {}
        try { espilCharacterAdopt(body.character || null); } catch (_) {}
      } else {
        var s = session();
        if (s && s.server) { try { localStorage.removeItem(LS_SESSION); } catch (_) {} }
        /* A parked record is the same server session held out of a
           guest entry's way (see the guest-enter handler); the
           server saying signed-out retires it too, so a logout or
           an expired session can never be resurrected from it. */
        try { localStorage.removeItem(LS_SESSION_PARK); } catch (_) {}
      }
      /* Gate re-render notice (2026-11-18, Lunaris defect 1):
         the record written above is the gate's designation and
         setup source, but the gate BODY row renders once when
         the panel opens - when this sync lands after the panel
         opened, the row keeps showing the pre-sync snapshot
         (the designated owner saw five editable cards and no
         lock line). Notify so an open gate re-renders from the
         fresh record; a closed gate renders at open anyway. */
      try { window.dispatchEvent(new CustomEvent('espil-session-sync')); } catch (_) {}
    }).catch(function () {});
  }
  /* S0 GAP-1 fix (2026-11-10): hand a parked session record back
     on a fresh visit. A dive handoff (espil_pending_city in
     sessionStorage, the espil-handoff class on <html>) is the
     SAME entry still travelling - the guest choice governs it
     end to end, so the record stays parked through the handoff
     and the game page it lands on enters as the guest the
     player chose. Any other load is a new visit: the record
     returns to its live key, and serverSessionSync (called next
     in init) revalidates it against the Worker, pruning it if
     the server session is gone. If a live record already
     exists it wins and the park is stale. */
  function restoreParkedSession() {
    try {
      if (localStorage.getItem(LS_SESSION)) { localStorage.removeItem(LS_SESSION_PARK); return; }
      var parked = localStorage.getItem(LS_SESSION_PARK);
      if (!parked) return;
      var handoff = false;
      try {
        handoff = document.documentElement.classList.contains('espil-handoff') ||
                  !!sessionStorage.getItem('espil_pending_city');
      } catch (_) {}
      if (handoff) return;
      localStorage.setItem(LS_SESSION, parked);
      localStorage.removeItem(LS_SESSION_PARK);
    } catch (_) {}
  }
  function sha256hex(str) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return Promise.resolve('fnv:' + (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16));
  }
  function authMsg(msg, ok) { var el = $('auth-msg'); if (el) { el.textContent = msg || ''; el.style.color = ok ? '#4a7d2a' : '#c2571b'; } }
  function completeGate() {
    try { if (window.__espilLoginGatePending && window.__espilLoginGatePending()) { window.__espilLoginGateDone(); return; } } catch (_) {}
    try { if (window.__espilLoginBypass && window.__espilLoginBypass()) return; } catch (_) {}
    var m = $('signin-modal'); if (m) m.setAttribute('aria-hidden', 'true');
  }
  function startSession(rec, msg) {
    try { localStorage.setItem(LS_SESSION, JSON.stringify({ id: rec.name, at: Date.now() })); } catch (_) {}
    try { localStorage.setItem('espil_username', rec.name); } catch (_) {}
    authMsg(msg, true);
    setTimeout(completeGate, 350);
  }
  /* Batch A (Han 2026-11-02 #2): guest-only entry until the server
     account system lands (server-side character storage + email
     verification). The account code below stays intact for that
     backend step; the guard makes it unreachable, and buildAuthZone
     renders the zone disabled. Stored accounts are never deleted. */
  var GUEST_ONLY = false; /* S0 activation (flip step 2): server accounts are live. */
  function doSignup() {
    if (GUEST_ONLY) { authMsg(t('guestOnly')); return; }
    var id = ($('eauth-su-id') || {}).value || '', nm = ($('eauth-su-name') || {}).value || '',
        em = ($('eauth-su-email') || {}).value || '', pw = ($('eauth-su-pw') || {}).value || '';
    id = id.trim(); nm = nm.trim(); em = em.trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(id)) { authMsg(t('idRule')); return; }
    if (!nm || nm.length > 24) { authMsg(t('nameRule')); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { authMsg(t('emailRule')); return; }
    if (!pw || pw.length < 6) { authMsg(t('pwRule')); return; }
    var all = accounts(), key = id.toLowerCase();
    if (all[key]) { authMsg(t('taken')); return; }
    var salt = ('00000000' + Math.floor(Math.random() * 0xffffffff).toString(16)).slice(-8) +
               ('00000000' + Math.floor(Math.random() * 0xffffffff).toString(16)).slice(-8);
    sha256hex(salt + '::' + pw).then(function (hash) {
      all[key] = { name: id, display: nm, email: em, salt: salt, hash: hash, at: Date.now() };
      saveAccounts(all);
      startSession(all[key], t('created', { id: id }));
    });
  }
  function doSignin() {
    if (GUEST_ONLY) { authMsg(t('guestOnly')); return; }
    var id = (($('eauth-si-id') || {}).value || '').trim(), pw = ($('eauth-si-pw') || {}).value || '';
    var rec = accounts()[id.toLowerCase()];
    if (!rec) { authMsg(t('noAcct')); return; }
    sha256hex(rec.salt + '::' + pw).then(function (hash) {
      if (hash !== rec.hash) { authMsg(t('wrongPw')); return; }
      startSession(rec, t('welcomeBack', { id: rec.name }));
    });
  }
  function buildAuthZone() {
    var zone = $('auth-box');
    if (!zone || zone.getAttribute('data-entryflow') === '1') return;
    zone.setAttribute('data-entryflow', '1');
    /* Batch A guest-only: the pair's own account form (auth-id,
       auth-pw, auth-signin, auth-signup) is kept in place - ids and
       the social module's wiring stay valid for the server backend
       step - but every control is disabled and the reason is written
       under the form. (This replaces the tabbed rebuild this module
       used to inject: while GUEST_ONLY stands, no account control
       may be live anywhere in the modal.) */
    /* S0 activation (flip step 2): the zone is disabled only while
       GUEST_ONLY stands. With server accounts live, the form stays
       enabled and social.js owns its wiring. */
    if (GUEST_ONLY) {
      zone.querySelectorAll('input, button').forEach(function (el) { el.disabled = true; });
    }
    var note = zone.querySelector('.auth-guestonly-note');
    if (!note) {
      note = document.createElement('p');
      note.className = 'auth-guestonly-note';
      zone.appendChild(note);
    }
    note.textContent = GUEST_ONLY ? t('guestOnly') : '';
  }

  /* ---------------- guests: adopt the server's Guest N ----------- */
  var guestIntent = false, guestNumbered = false;
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'guest-enter') {
      guestIntent = true;
      /* Batch A guest-only: a guest entry must not silently carry a
         stored account session (the custmerge gate would otherwise
         adopt the account's registered character, and presence would
         join under the account name). Capture phase: this runs before
         the gate completes and the character gate reads the session.
         S0 GAP-1 fix (2026-11-10): the record is PARKED, not dropped.
         The live key still leaves before the gate completes - every
         consumer of this entry (the spawn gate above, custmerge,
         monolith's espilGuestNow, presence) keys off the record's
         absence, so the entry stays a true guest entry, pinned to
         the Art Gallery with no restore. But the record is the local
         face of a server session the player never signed out of:
         parking it verbatim under LS_SESSION_PARK lets the next
         fresh visit restore it (restoreParkedSession in init), so
         entering as a guest no longer signs the player out.
         espil_accounts_v1 itself stays untouched, as before. */
      try {
        var raw = localStorage.getItem(LS_SESSION);
        if (raw) localStorage.setItem(LS_SESSION_PARK, raw);
        localStorage.removeItem(LS_SESSION);
      } catch (_) {}
    }
  }, true);
  setInterval(function () {
    if (guestNumbered || session()) return;
    /* ENTRY FLOW V2 (Han 2026-11-24): an auto-named guest's name is
       never adopted into espil_username - the v2 guest path neither
       reads nor writes that key (entry-v2/DESIGN.md 7). The tab's
       v2 handoff (the sessionStorage name key, or the window flag
       the game page's name-once pass sets when it consumes it) is
       the signal to stay out. Direct game-page guests with no v2
       handoff keep the adoption below exactly as before. */
    try { if (sessionStorage.getItem('espil_entry_v2_guest_name') || window.__espilEntryV2GuestName) return; } catch (_) {}
    var st = null;
    try { st = window.__espilChatState && window.__espilChatState(); } catch (_) {}
    if (!st || !st.joined || !st.myId) return;
    var me = null;
    for (var i = 0; i < st.users.length; i++) if (st.users[i].id === st.myId) { me = st.users[i]; break; }
    if (!me) return;
    if (/^Guest \d+$/.test(me.name)) {
      // the Worker numbered this guest at join - adopt it locally
      try { localStorage.setItem('espil_username', me.name); } catch (_) {}
      guestNumbered = true;
      return;
    }
    if (guestIntent && me.name === 'Guest') {
      // fallback until the Worker update deploys: count the room
      var max = 0;
      st.users.forEach(function (u) { var m = /^Guest (\d+)$/.exec(u.name || ''); if (m) max = Math.max(max, parseInt(m[1], 10)); });
      try { localStorage.setItem('espil_username', 'Guest ' + (max + 1)); } catch (_) {}
      guestNumbered = true;
    }
  }, 1000);

  /* ---------------- location picker ------------------------------ */
  var COS = Math.cos(49.2827 * Math.PI / 180);
  function xy(lat, lng) { return { x: Math.round((lng + 123.1207) * 111320 * COS), z: Math.round(-(lat - 49.2827) * 111320) }; }
  var VAN_BOUNDS = { x0: -1799, z0: -2028, x1: 2027, z1: 1956 }; // cfg.bounds for Vancouver
  var SPOTS = [
    { id: 'current', label: 'curLoc', wide: true },
    { id: 'gallery', label: 'gallery', x: 3, z: 33 }, // the Art Gallery plaza (the first-summon spot)
    { id: 'robsonsq', label: 'robsonSq', lat: 49.282000, lng: -123.121000 },
    { id: 'holt', label: 'holt', lat: 49.284078, lng: -123.116606 },
    { id: 'waterfront', label: 'waterfront', lat: 49.285692, lng: -123.111674 },
    { id: 'stanley', label: 'stanley', lat: 49.292200, lng: -123.136800 },
    { id: 'englishbay', label: 'englishBay', lat: 49.277000, lng: -123.140200 }
  ];
  SPOTS.forEach(function (s) { if (s.lat !== undefined) { var p = xy(s.lat, s.lng); s.x = p.x; s.z = p.z; } });
  function snapWalkable(x, z) {
    var probe = window.__espilCollisionProbe;
    if (typeof probe !== 'function') return { x: x, z: z };
    function ok(px, pz) {
      try { var r = probe(px, pz); return r && r.cls && r.cls !== 'building' && r.cls !== 'water'; } catch (_) { return false; }
    }
    if (ok(x, z)) return { x: x, z: z };
    for (var r = 6; r <= 84; r += 6) {
      for (var a = 0; a < 16; a++) {
        var px = Math.round(x + r * Math.cos(a * Math.PI / 8)), pz = Math.round(z + r * Math.sin(a * Math.PI / 8));
        if (ok(px, pz)) return { x: px, z: pz };
      }
    }
    return { x: x, z: z };
  }
  var locEl = null;
  function buildLocPick() {
    locEl = document.createElement('div');
    locEl.id = 'espil-locpick';
    locEl.setAttribute('aria-hidden', 'true');
    locEl.setAttribute('role', 'dialog');
    var city = 'Vancouver';
    var btns = SPOTS.map(function (s) {
      return '<button type="button" class="locpick-btn' + (s.wide ? ' wide' : '') + '" data-spot="' + s.id + '">' + esc(t(s.label)) + '</button>';
    }).join('');
    locEl.innerHTML = '<div class="locpick-card"><h3>' + esc(t('locTitle')) + '</h3><p>' +
      esc(t('locSub', { city: city })) + '</p><div class="locpick-grid">' + btns +
      '</div><p class="locpick-msg" id="locpick-msg"></p></div>';
    document.body.appendChild(locEl);
    locEl.querySelectorAll('.locpick-btn').forEach(function (b) {
      b.addEventListener('click', function () { chooseSpot(b.getAttribute('data-spot')); });
    });
  }
  function locMsg(m) { var el = $('locpick-msg'); if (el) el.textContent = m || ''; }
  function chooseSpot(id) {
    if (id === 'current') {
      if (!navigator.geolocation) { locMsg(t('noGeo')); return; }
      locMsg(t('locating'));
      navigator.geolocation.getCurrentPosition(function (pos) {
        var p = xy(pos.coords.latitude, pos.coords.longitude);
        if (p.x < VAN_BOUNDS.x0 || p.x > VAN_BOUNDS.x1 || p.z < VAN_BOUNDS.z0 || p.z > VAN_BOUNDS.z1) {
          if (typeof window.__espilToast === 'function') window.__espilToast(t('outside'));
          finishPick(snapWalkable(3, 33));
          return;
        }
        finishPick(snapWalkable(p.x, p.z));
      }, function () { locMsg(t('noGeo')); }, { timeout: 8000, maximumAge: 60000 });
      return;
    }
    var s = null;
    SPOTS.forEach(function (o) { if (o.id === id) s = o; });
    if (s) finishPick(snapWalkable(s.x, s.z));
  }
  var pendingNext = null;
  function finishPick(p) {
    window.__espilSpawnPick = { x: p.x, z: p.z };
    if (locEl) locEl.setAttribute('aria-hidden', 'true');
    var n = pendingNext; pendingNext = null;
    if (typeof n === 'function') n(); /* the world's own continuation enters the map */
  }
  /* The Batch D3 gate judgement, kept verbatim as the
     USUAL-PLACE path of the location summon gate further below:
     a logged-in direct game-page visit with a valid saved
     position resumes; every other entry takes the gallery pick.
     The location summon wrapper decides whether this judgement
     runs directly (preference 'never', a refusal, any receive
     failure) or whether a location pick pre-empts it. */
  function espilGateUsual(next) {
    var key = '';
    try { var k = window.__espilCityKey; key = String(typeof k === 'function' ? k() : (k || '')).toLowerCase(); } catch (_) {}
    if (key && key.indexOf('vancouver') < 0) { if (typeof next === 'function') next(); return; }
    /* Batch D3 (Han 2026-11-03) + Han 2026-11-04 refinement:
       entry NEVER asks for a location (the picker UI is not built
       or shown), and the spawn rule is exactly:
       - arriving DIRECTLY on the GAME PAGE (/vancouver -
         vancouver.html alone sets window.__ESPIL_GAME_PAGE, and a
         direct visit carries no landing handoff mark: the pair's
         head script adds the espil-handoff class when a landing
         DIVE's espil_pending_city is in sessionStorage) WITH a
         valid cached last position resumes at that last location
         (LOGGED-IN sessions only - the session scope note below;
         guests take the gallery branch even on this path):
         no pick is set, so espilEntryStart resumes exactly as
         before. Valid means espil_last_pos parses to numeric x/z,
         its city is 'vancouver' or unset, and it lies inside the
         Vancouver playable bounds with the same 50 m margin the
         world's own loadLastPos allows.
       - EVERY other entry - no cache, an invalid cache, or any
         other entry path (the landing page, including its DIVE
         handoff onto the game page) - spawns in front of the
         downtown Art Gallery: the old picker's own 'gallery'
         spot (3, 33), street-side south of the gallery footprint,
         snapped to walkable ground, handed over as the spawn pick
         (an explicit pick beats the saved position in
         espilEntryStart, so the gallery wins there too).
       The picker code above stays dormant for a future multi-spot
       return. espil_last_pos keeps being recorded by the world;
       it is only ever READ for the game-page resume above.
       Session scope (Han, clarified 2026-11-06 11:36, superseding
       both earlier readings of his gallery line): the resume above
       is a LOGGED-IN user's restore only - GUESTS are pinned to
       the Art Gallery on EVERY entry path, regardless of any
       espil_last_pos cache. isLoggedIn() below is the single
       session signal for this gate, built on this module's own
       account store (session() / accounts() - the same records
       custmerge.js reads at its gate). Account login is disabled
       in the current build (GUEST_ONLY stands; the sign-in form is
       inert), so no live path writes a session today, every real
       entry is a guest entry, and the gallery pick below is set
       deterministically - the guest branch never consults the
       cache for spawning. (The guest-enter handler above also
       parks any stored session record out of the live key when
       the guest button is used - restored on a later fresh
       visit, never during the guest entry itself - so a session
       can only ever reach this gate via a real sign-in through
       startSession.) The account stage only has to enable
       sign-in and the restore branch goes live with no further
       spawn changes. */
    var loggedIn = isLoggedIn();
    var directGamePage = false;
    try { directGamePage = window.__ESPIL_GAME_PAGE === true && !document.documentElement.classList.contains('espil-handoff'); } catch (_) {}
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('espil_last_pos') || 'null'); } catch (_) {}
    if (loggedIn && directGamePage && saved && typeof saved.x === 'number' && isFinite(saved.x) && typeof saved.z === 'number' && isFinite(saved.z) &&
        (!saved.city || saved.city === 'vancouver') &&
        saved.x >= VAN_BOUNDS.x0 - 50 && saved.x <= VAN_BOUNDS.x1 + 50 && saved.z >= VAN_BOUNDS.z0 - 50 && saved.z <= VAN_BOUNDS.z1 + 50) {
      if (typeof next === 'function') next();
      return;
    }
    pendingNext = typeof next === 'function' ? next : null;
    finishPick(snapWalkable(3, 33));
  }

  /* ---------------- location summon (Han 2026-11-18) ------------
     __espilLocSummonGate v1 - the location question sits HERE, in
     the entry chain between the character confirm and the loading
     sequence (the seat the 2026-10-28 seam always named), never
     during the fall: the monolith's mid-dive prompt is retired
     with this build, so the question can never double. Device
     preference espil_loc_summon_v1 in {'always','never'} (absent
     = unset): unset asks on EVERY dive, fresh and returning users
     alike (Han's decision, DESIGN.md appendix); 'always'
     receives silently; 'never' runs espilGateUsual untouched.
     Only the preference is ever stored - never a coordinate
     (design 3.6). The raw fix is judged only by the monolith
     seam window.__espilGeoJudge; this module never converts
     coordinates itself.
     REVISION (Han 2026-11-19 - the dive choice is THREE start
     options): the ask's rows are now [my location] /
     [city centre] / [last place] / [back]. The old
     [usual place] row and the [don't ask again] toggle are
     gone, and choosing a row no longer writes the preference
     - the three options ARE the dive choice. The last-place
     row shows only for a signed-in session with a saved spot
     the world itself accepts (locSavedSpot below); guests
     hold no saved position by law (Han 2026-11-06), so they
     never see it. The preference machinery survives as the
     two no-ask paths in the wrapper below: 'always' still
     receives silently, 'never' still runs espilGateUsual -
     the exact judgement those users confirmed - and a legacy
     preference is never rewritten by the ask. */
  var LS_LOC_PREF = 'espil_loc_summon_v1';
  function locPref() {
    try { var v = localStorage.getItem(LS_LOC_PREF); return (v === 'always' || v === 'never') ? v : null; } catch (_) { return null; }
  }
  function setLocPref(v) {
    try { if (v) localStorage.setItem(LS_LOC_PREF, v); else localStorage.removeItem(LS_LOC_PREF); } catch (_) {}
  }
  /* The last-place row's two conditions (Han 2026-11-19): a
     signed-in session - the same signal espilGateUsual's
     resume branch uses (a server session record) - AND a
     saved spot the world itself accepts, asked of the
     monolith seam (loadLastPos's verdict, per-city bounds
     included) so the row never promises a resume the world
     would refuse. */
  function locIsLoggedIn() {
    var ses = session();
    return !!(ses && ses.server === true && ses.id);
  }
  function locSavedSpot() {
    if (!locIsLoggedIn()) return null;
    if (typeof window.__espilSavedSpot !== 'function') return null;
    try {
      var p = window.__espilSavedSpot();
      return (p && typeof p.x === 'number' && isFinite(p.x) && typeof p.z === 'number' && isFinite(p.z)) ? p : null;
    } catch (_) { return null; }
  }
  /* Was the character panel ever PRESENTED on this page? (The
     direct-entry path never shows it.) Watched the same way
     init() watches the sign-in modal. It decides what the ask's
     Back row means (design 2.1): presented -> return to the
     panel; never presented -> Back IS the usual-place row. */
  var locPanelSeen = false, locPanelWatch = false;
  function locWatchPanel() {
    if (locPanelWatch) return;
    var panel = document.getElementById('char-custom');
    if (!panel) return;
    locPanelWatch = true;
    if (panel.getAttribute('aria-hidden') === 'false') locPanelSeen = true;
    try {
      new MutationObserver(function () {
        if (panel.getAttribute('aria-hidden') === 'false') locPanelSeen = true;
      }).observe(panel, { attributes: true, attributeFilter: ['aria-hidden'] });
    } catch (_) {}
  }
  function locToast(msg) { try { if (typeof window.__espilToast === 'function') window.__espilToast(msg); } catch (_) {} }
  var LOC_CITY_NAMES = { vancouver: 'Vancouver', auckland: 'Auckland', tokyo: 'Tokyo', newyork: 'New York', paris: 'Paris', london: 'London' };
  function locCityName() {
    var k = '';
    try { var kk = window.__espilCityKey; k = String(typeof kk === 'function' ? kk() : (kk || '')).toLowerCase(); } catch (_) {}
    for (var key in LOC_CITY_NAMES) { if (k.indexOf(key) >= 0) return LOC_CITY_NAMES[key]; }
    return 'Vancouver';
  }
  /* One receive attempt, judged by the monolith seam. cb gets
     {ok:true, point, kind:'inside'|'clamped'} or {ok:false, why}
     with why in denied|timeout|error|unsupported|inaccurate|
     other-city|outside. Every failure shape lands the caller on
     the usual-place path - entry is never blocked (design 2.3).
     The fix is requested only here, at selection time. */
  function locSummonTry(cb) {
    if (!navigator.geolocation) { cb({ ok: false, why: 'unsupported' }); return; }
    var settled = false;
    function once(r) { if (settled) return; settled = true; cb(r); }
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        var c = pos && pos.coords;
        if (!c || typeof c.latitude !== 'number' || typeof c.longitude !== 'number' || !isFinite(c.latitude) || !isFinite(c.longitude)) { once({ ok: false, why: 'error' }); return; }
        var maxAcc = (typeof window.__espilGeoMaxAccuracyM === 'number') ? window.__espilGeoMaxAccuracyM : 100;
        if (typeof c.accuracy === 'number' && c.accuracy > maxAcc) { once({ ok: false, why: 'inaccurate' }); return; }
        var j = null;
        try { j = window.__espilGeoJudge(c.latitude, c.longitude); } catch (_) {}
        if (!j) { once({ ok: false, why: 'error' }); return; }
        if (j.kind === 'inside' || j.kind === 'clamped') once({ ok: true, point: j.point, kind: j.kind });
        else if (j.kind === 'other-city') once({ ok: false, why: 'other-city', city: j.city });
        else once({ ok: false, why: 'outside' });
      }, function (err) {
        once({ ok: false, why: (err && err.code === 1) ? 'denied' : (err && err.code === 3) ? 'timeout' : 'error' });
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    } catch (_) { once({ ok: false, why: 'error' }); }
  }
  function locFailNotice(why, city) {
    if (why === 'inaccurate') return t('geoInaccurate');
    if (why === 'other-city') return t('geoOtherCity', { city: LOC_CITY_NAMES[city] || city || '', here: locCityName() });
    if (why === 'outside') return t('geoFar', { here: locCityName() });
    return t('geoFail');
  }
  function locFinishPick(p, next) {
    /* The gate's final snap (design 3.5 step 4): the collision
       probe keeps the pick off buildings and water, exactly as
       the gallery pick has always been snapped. */
    var s = snapWalkable(p.x, p.z);
    window.__espilSpawnPick = { x: s.x, z: s.z };
    if (typeof next === 'function') next();
  }
  var locAskEl = null;
  function hideLocAsk() { if (locAskEl) locAskEl.setAttribute('aria-hidden', 'true'); }
  function locAskMsg(m) { var el = $('locsummon-msg'); if (el) el.textContent = m || ''; }
  function buildLocAsk(next) {
    hideLocAsk();
    /* One ask element only: a re-ask after Back must not leave
       a hidden same-id element ahead of the live one. */
    var stale = document.getElementById('espil-locsummon');
    if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
    locAskEl = null;
    var el = document.createElement('div');
    el.id = 'espil-locsummon';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-hidden', 'false');
    el.innerHTML =
      '<div class="locsummon-card"><h3>' + esc(t('geoAskTitle')) + '</h3><p>' +
      esc(t('geoAskSub')) + '</p><div class="locsummon-list">' +
      '<button type="button" class="locsummon-row primary" data-act="mine">' + esc(t('geoMine')) + '</button>' +
      '<button type="button" class="locsummon-row" data-act="centre">' + esc(t('geoCentre')) + '</button>' +
      (locSavedSpot() ? '<button type="button" class="locsummon-row" data-act="last">' + esc(t('geoLast')) + '</button>' : '') +
      '<button type="button" class="locsummon-row" data-act="back">' + esc(t('geoBack')) + '</button>' +
      '</div><p class="locsummon-msg" id="locsummon-msg"></p></div>';
    document.body.appendChild(el);
    locAskEl = el;
    /* Permission pre-check (design 2.3): where the browser can
       say the permission is already denied, note it at the ask
       instead of letting the first row fail without a word. */
    try {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
          if (st && st.state === 'denied') {
            locAskMsg(t('geoDeniedNote'));
            var b = el.querySelector('[data-act="mine"]');
            if (b) b.classList.add('dim');
          }
        }).catch(function () {});
      }
    } catch (_) {}
    el.querySelectorAll('.locsummon-row').forEach(function (b) {
      b.addEventListener('click', function () { locAskChoose(b.getAttribute('data-act'), next); });
    });
  }
  function locAskChoose(act, next) {
    if (act === 'back' && locPanelSeen) {
      /* Back to the character gate: the panel WAS presented on
         this page and confirmCharacter only hid it - re-show it
         exactly as the gate left it. No answer was given. */
      hideLocAsk();
      var panel = document.getElementById('char-custom');
      if (panel) panel.setAttribute('aria-hidden', 'false');
      return;
    }
    if (act === 'back') {
      /* Back on the direct-entry path (the panel never
         presented) DECLINES the question: the pre-revision
         judgement runs (espilGateUsual), exactly as it did
         when Back shared the old usual row's branch
         (design 2.1). */
      hideLocAsk();
      espilGateUsual(next);
      return;
    }
    if (act === 'centre') {
      /* The city centre: the monolith seam names the current
         city's centre anchor; the gate's final snap keeps the
         pick off buildings and water, as every pick here. */
      hideLocAsk();
      var c = null;
      try { if (typeof window.__espilCityCentre === 'function') c = window.__espilCityCentre(); } catch (_) {}
      if (c && typeof c.x === 'number' && isFinite(c.x) && typeof c.z === 'number' && isFinite(c.z)) {
        locFinishPick(c, next);
        return;
      }
      espilGateUsual(next);
      return;
    }
    if (act === 'last') {
      /* The last place: NO pick is set - espilEntryStart's
         own resume law delivers the saved spot (in-bounds:
         the dive lands on it, footprint-edge rule included;
         out-of-bounds: it resolves to the boundary), on the
         landing path too, which the old usual judgement
         could not promise there. The spot is re-checked at
         click time; if it vanished since the ask was built,
         the usual judgement stands. Any stale pick is
         cleared first so nothing can outrank the resume. */
      hideLocAsk();
      if (locSavedSpot()) {
        try { window.__espilSpawnPick = null; } catch (_) {}
        if (typeof next === 'function') next();
        return;
      }
      espilGateUsual(next);
      return;
    }
    if (act === 'mine') {
      locAskMsg(t('locating'));
      locSummonTry(function (r) {
        if (r.ok) {
          hideLocAsk();
          if (r.kind === 'clamped') locToast(t('geoClamped'));
          locFinishPick(r.point, next);
          return;
        }
        /* Every failure shape lands on the usual judgement
           with its notice - entry is never blocked
           (design 2.3). No preference is written: the ask
           only ever runs while the preference is unset, and
           the revision's rows carry no don't-ask toggle.
           The denied-resets-the-preference rule survives in
           the wrapper's 'always' path, untouched. */
        hideLocAsk();
        locToast(locFailNotice(r.why, r.city));
        espilGateUsual(next);
      });
    }
  }
  /* The fallback when no location spawn can be had (SPAWN BY
     CURRENT LOCATION, Han 2026-12-18): the entered city's
     centre anchor, snapped like every pick here. The landmark
     spawn is NOT a fallback. Only if the centre seam itself is
     somehow absent does the pre-existing usual judgement stand
     as the fail-soft. */
  function locCentreFallback(next) {
    var c = null;
    try { if (typeof window.__espilCityCentre === 'function') c = window.__espilCityCentre(); } catch (_) {}
    if (c && typeof c.x === 'number' && isFinite(c.x) && typeof c.z === 'number' && isFinite(c.z)) {
      locFinishPick(c, next);
      return;
    }
    espilGateUsual(next);
  }
  /* === LOCATION SEQUENCE STEP (Han 2026-12-19) ===
     The in-flow step that stands in front of the browser's own
     location prompt, so the prompt never lands cold. It is a
     step of the entry sequence itself - the character gate
     calls this gate between character confirm and the loading
     sequence - drawn in the platform's card language. What it
     can and cannot do is stated plainly: the native prompt is
     the browser's and cannot be styled or replaced; this step
     only decides WHEN the receive may fire, and it gives the
     entrant a way past the question (the centre fallback) that
     never shows the prompt at all. */
  var locStepEl = null, locStepChoice = null;
  function hideLocStep() { if (locStepEl) locStepEl.setAttribute('aria-hidden', 'true'); }
  function locStepMsg(m) { var el = $('locstep-msg'); if (el) el.textContent = m || ''; }
  /* The shipped receive, unchanged: one high-accuracy attempt,
     the judged point on success, the failure notice and the
     centre fallback on every failure shape. */
  function locGateSummon(n) {
    locSummonTry(function (r) {
      if (r.ok) {
        if (r.kind === 'clamped') locToast(t('geoClamped'));
        locFinishPick(r.point, n);
        return;
      }
      locToast(locFailNotice(r.why, r.city));
      locCentreFallback(n);
    });
  }
  function buildLocStep(n) {
    hideLocStep();
    /* One step element only: a re-entry must not leave a hidden
       same-id element ahead of the live one. */
    var stale = document.getElementById('espil-locstep');
    if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
    locStepEl = null;
    var el = document.createElement('div');
    el.id = 'espil-locstep';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-hidden', 'false');
    el.innerHTML =
      '<div class="locstep-card"><h3>' + esc(t('locStepTitle')) + '</h3><p>' +
      esc(t('locStepSub')) + '</p><div class="locstep-list">' +
      '<button type="button" class="locstep-row primary" data-act="use">' + esc(t('locStepUse')) + '</button>' +
      '<button type="button" class="locstep-row" data-act="skip">' + esc(t('locStepSkip')) + '</button>' +
      '</div><p class="locstep-msg" id="locstep-msg"></p></div>';
    document.body.appendChild(el);
    locStepEl = el;
    el.querySelectorAll('.locstep-row').forEach(function (b) {
      b.addEventListener('click', function () { locStepChoose(b.getAttribute('data-act'), n, el); });
    });
  }
  function locStepChoose(act, n, el) {
    if (act === 'skip') {
      /* Continue without location: the existing centre
         fallback, with a notice that says what happened. No
         prompt is fired, and the answer is kept for this page
         so the step never nags twice in one entry. */
      locStepChoice = 'skip';
      hideLocStep();
      locToast(t('locStepSkipNote'));
      locCentreFallback(n);
      return;
    }
    /* Use my location: the receive fires now, so the browser's
       own prompt (if it comes) arrives in context, immediately
       after this step. The card stays up with its locating line
       while the prompt and the fix run, so the sequence reads
       as one process. */
    locStepChoice = 'use';
    el.querySelectorAll('.locstep-row').forEach(function (b) { b.setAttribute('disabled', 'disabled'); });
    locStepMsg(t('locating'));
    locSummonTry(function (r) {
      hideLocStep();
      if (r.ok) {
        if (r.kind === 'clamped') locToast(t('geoClamped'));
        locFinishPick(r.point, n);
        return;
      }
      locToast(locFailNotice(r.why, r.city));
      locCentreFallback(n);
    });
  }
  /* The gate's front door. A permission decision that already
     exists runs the shipped receive untouched: no step, and
     for 'granted' no prompt will appear anyway; for 'denied'
     the receive's own error path and notice stand as shipped.
     Only an undecided permission meets the step. Where the
     state cannot be read at all (no Permissions API, a query
     error, or a query that never answers within 1200 ms) the
     step presents: an unnecessary step costs one tap, while a
     cold prompt is the defect this package exists to remove. */
  function locSequence(n) {
    if (locStepChoice === 'skip') { locToast(t('locStepSkipNote')); locCentreFallback(n); return; }
    if (locStepChoice === 'use') { locGateSummon(n); return; }
    var resolved = false;
    function direct() { if (resolved) return; resolved = true; locGateSummon(n); }
    function step() { if (resolved) return; resolved = true; buildLocStep(n); }
    try {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
          if (st && st.state === 'prompt') step(); else direct();
        }).catch(function () { step(); });
        setTimeout(step, 1200);
        return;
      }
    } catch (_) {}
    step();
  }
  window.__espilEntryLocationGate = function (next) {
    var n = typeof next === 'function' ? next : function () {};
    locWatchPanel();
    /* Place-space child window (design L9): the visit's place
       mark sits in this window's sessionStorage and the entry is
       the building's own space - the usual judgement runs
       exactly as before this build; a store visit is not a city
       arrival and never takes a location spawn. */
    var placeMark = null;
    try { placeMark = JSON.parse(sessionStorage.getItem('espil_store_space_v1') || 'null'); } catch (_) {}
    if (placeMark && placeMark.city && placeMark.slug) { espilGateUsual(n); return; }
    /* SPAWN BY CURRENT LOCATION (Han 2026-12-18): the
       landmark-front spawn is removed. EVERY gated entry -
       guest and account alike, first setup and return alike
       (the character gate calls this gate on every entry; that
       is the code's standing first/return distinction, and it
       does not change here) - first tries the entrant's own
       current location. locSummonTry receives one fix and the
       monolith seam (__espilGeoJudge) judges it against the
       entered city; the lat/lon conversion has exactly one
       home, in that seam, and this module never converts
       coordinates itself.
       - inside: spawn at the judged point (the seam already
         ran the footprint-edge rule and the water nudge; the
         gate's own snap in locFinishPick is the final guard,
         as for every pick this gate has ever set).
       - clamped: the fix sits just outside the playable
         extent and the seam resolved it to the nearest edge
         point - spawn there, with the clamped notice.
       - other-city: the fix is inside ANOTHER built city.
         City choice belongs to the landing (the location-based
         city auto-selection lives there); this dive still
         enters the selected city, so the spawn falls back to
         that city's centre, with the other-city notice.
       - far / denied / timeout / error / unsupported /
         inaccurate: no usable fix for this dive - the spawn
         falls back to the entered city's centre anchor
         (locCentreFallback), with its notice. Entry is never
         blocked, and the landmark is never a fallback.
       espil_last_pos is neither read nor written here, exactly
       as under entry-v2: the world keeps writing it in game,
       and it is still read only where it was read before this
       package (espilEntryStart's no-pick fallback and
       espilGateUsual's saved-position branch) - those paths
       are untouched, so the saved-position return and the
       store-exit return keep working exactly as they did.
       The dormant location-summon preference
       (espil_loc_summon_v1) stays unconsulted: location is
       now the rule, not an opt-in, so a legacy 'never' no
       longer opts out and a legacy 'always' changes nothing.
       This supersedes the ENTRY FLOW V2 gate recorded here
       before (account centre pick / guest landmark summon).
       LOCATION SEQUENCE (Han 2026-12-19): the receive no
       longer fires cold - locSequence (above) stands in front
       of it. A permission decision that already exists runs
       the receive exactly as recorded above, with no step and
       no prompt. Only while no decision exists does the
       settings-style step present first: one line on why
       location is used, [Use my location] firing the receive
       (and with it the browser's own prompt, in context), or
       [Continue without location] taking the centre fallback
       above with its notice. The step is answered at most once
       per page (locStepChoice), so a gate re-entry on the same
       page never nags twice and never fires a prompt the
       entrant already chose to skip. The browser's own prompt
       itself is the browser's - this gate only decides when
       the receive may fire.
       PRECISE LOCATION (Han 2026-12-19): the receive asks for
       a high-accuracy, fresh fix (enableHighAccuracy,
       maximumAge 0, timeout 15000 - the step's locating line
       covers the longer wait), and the seam's accuracy gate
       is now 100 m, one city block (ESPIL_GEO_MAX_ACCURACY_M
       in the monolith). A coarser fix takes the existing
       'inaccurate' fallback with its notice, exactly as a
       denial does. Precision is still bounded by the device
       and its environment - the gate asks for the best fix
       and refuses what is too coarse to place a person; it
       does not promise more than the device measured. */
    locSequence(n);
  };


  /* claim the auth zone now, and re-claim it whenever the modal opens */
  function init() {
    locWatchPanel();
    buildAuthZone();
    restoreParkedSession();
    serverSessionSync();
    var m = $('signin-modal');
    if (m && !m.__espilEntryObs) {
      m.__espilEntryObs = true;
      new MutationObserver(function () { if (m.getAttribute('aria-hidden') === 'false') buildAuthZone(); })
        .observe(m, { attributes: true, attributeFilter: ['aria-hidden'] });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* =====================================================================
   LANDING FLOW (Han direct order, 2026-11-09): the landing no longer
   starts at city selection. The staged order is: the text div as
   before (title presentation unchanged) -> FIRST Login / Guest (the
   existing sign-in modal is this step) -> THEN the menu (Play / Shop /
   Zealandia / About) -> Play and Shop share CITY SELECTION (all
   cities selectable; a city without a data bundle shows the
   preparation panel - city name + data-pack-in-preparation notice +
   back to the selection; no fake map, no silent Vancouver fallback)
   -> the chosen city is entered in the recorded mode.

   MODE CONTRACT: Play/Shop record the mode in sessionStorage
   'espil_entry_mode' ('play' | 'shop') and on window.__espilEntryMode
   BEFORE any navigation; monsters.js reads it at boot on the game
   page (shop = zero spawns, zero activation). A direct game-page
   entry with no stored mode defaults to 'play' on that side.

   This section is a separate IIFE appended after the module above:
   it edits no existing function, so the staged S0 pair patches
   (whose hunks live in the module above and in the modal markup)
   keep their context lines byte-for-byte.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__espilLandingFlow) return; /* single instance */

  /* ---- scope guards: this flow owns a PLAIN landing load only.
     The game page, a dive handoff, a direct city entry and a
     pending city switch all keep the existing machinery. ---- */
  var plainLanding = false;
  try {
    plainLanding =
      window.__ESPIL_GAME_PAGE !== true &&
      window.__espilDirectCityEntry !== true &&
      !document.documentElement.classList.contains('espil-handoff') &&
      !sessionStorage.getItem('espil_pending_city');
  } catch (e) { plainLanding = false; }
  if (!plainLanding) return;

  var $ = function (id) { return document.getElementById(id); };
  /* I18N GUESTBTN PACKAGE (Han 2026-11-25 14:30): this IIFE has
     no access to the first IIFE's T table (closure-private), so
     its localised copy reads through the language dictionary's
     global accessor - the house channel for dynamic writers
     (language.js header). The door copy, the mode switch, the
     retired name step's copy and the About data-sources block
     live in language.js's DICT under guestDoor / loginDoor /
     signUp / signIn / nameEnter / nameAccount / aboutSources. */
  function efT(k) { try { return window.__espilT ? window.__espilT(k) : k; } catch (e) { return k; } }
  var step = 'boot'; /* boot -> login -> menu -> city -> done */
  var chosenMode = null;


  /* Cities with a data bundle in the shipped config (monolith's
     ESPIL_CITIES keys). Every other city on the globe is
     bundle-less and gets the preparation panel. Of the bundle
     cities only Vancouver's entry gate is open in the current
     monolith build (espilPlayableCity / ESPIL_SELECTABLE_CITIES
     live in monolith.js) - see landing/MONOLITH-SEAM.md; until
     that seam lands, a bundle city other than Vancouver also
     lands on the preparation panel. */
  var BUNDLE_CITIES = { 'Vancouver': 1, 'Auckland': 1, 'Tokyo': 1, 'New York': 1, 'Paris': 1, 'London': 1 };

  /* LANDING PACKAGE (Han 2026-11-25, item 3): a bundle-less city
     path (/Seoul, /SanFrancisco, ...) serves THIS landing by
     Vercel rewrite, and the path's city is preselected: when the
     city step's layer completes, its preparation panel opens at
     its own address (see activateCityLayer). The slug is the
     city name normalised - lowercase, diacritics stripped,
     spaces and punctuation removed - matched against the
     harvested city names the same way. A playable city's path
     never serves the landing (its rewrite serves the game
     page), and a bundle-city match here is ignored regardless. */
  var pathCitySlug = '';
  try {
    pathCitySlug = (location.pathname.split('/')[1] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  } catch (e) {}
  function citySlug(name) {
    try { return String(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); } catch (e) { return ''; }
  }

  /* ---------------- styling (own style element) ---------------- */
  var css = document.createElement('style');
  css.id = 'espil-landing-flow-css';
  /* Unified city-list form (Han 2026-11-10: "every choice is
     handled through the city-list" + "use the city-list text
     style"): the flow's views are plain list blocks INSIDE the
     readout - #espil-flow-ui, built below inside #city-status,
     and pair.css owns the .flow-open switch that yields the
     readout's city children to them. No card, no overlay, at any
     step: choice entries are buttons carrying pair.css's own
     .city-name class, so their text style IS the city-list text
     style by construction. */
  css.textContent =
    '.espil-flow-view{display:none}' +
    '.espil-flow-view[aria-hidden="false"]{display:block}' +
    '.espil-flow-title{padding:10px 16px 2px;color:#fff8e1;font:800 1rem/1.3 "Manrope",sans-serif;letter-spacing:.16em;' +
      'text-shadow:0 0 8px rgba(255,217,77,.95),0 0 26px rgba(255,180,40,.55)}' +
    '.espil-flow-sub{margin:0 0 6px;padding:0 16px;color:rgba(232,220,192,.55);font:600 .72rem/1.5 "Manrope",sans-serif;letter-spacing:.08em}' +
    '.espil-flow-copy{margin:0;padding:8px 14px 12px;color:rgba(232,220,192,.78);font:600 .76rem/1.65 "Manrope",sans-serif;letter-spacing:.04em}' +
    '#espil-city-back{display:none}' +
    '#city-status.city-step:not(.flow-open) #espil-city-back{display:flex}' +
    '#city-status.is-city #espil-city-back{display:none !important}' +
    /* CITY DISPLAY (Han 2026-11-26, follow-up to directive 1):
       the Press Enter button that stood under the city list is
       REMOVED - no #espil-city-enter element, no CSS. The city
       step's selection read is the centred row's own text, big
       in the centre (the scoped .is-centered rule at the end of
       this stylesheet); the confirm mechanics (Enter key, a
       second click on the marked row/pin) are unchanged. */
    /* Fix batch 8 item 4 (Han 2026-11-14): the menu and guidance
       views carry their choices in a reel with the city-list
       treatment AS-IS - the pair.css .city-list declarations
       copied verbatim (fixed 165px window, 62px breathing
       padding, snap, fade mask, pan-y touch, hidden scrollbar).
       Before this, the views were plain blocks: their content fit
       the readout, nothing overflowed, and a swipe had no
       scrollable surface to bite on (measured scrollTop 0 before
       and after a touch drag). The reel gives every list step the
       same window the city step has. Item 2 uses the same reel:
       the row nearest its centre carries pair.css's .is-centered
       enlargement, tracked on scroll exactly like the city reel. */
    '.espil-flow-reel{position:relative;height:165px;overflow-y:auto;overflow-x:hidden;padding:62px 0;' +
      'scroll-snap-type:y mandatory;scrollbar-width:none;' +
      'mask-image:linear-gradient(to bottom,transparent 0,#000 24%,#000 76%,transparent 100%);' +
      '-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 24%,#000 76%,transparent 100%);' +
      'overscroll-behavior:contain;touch-action:pan-y}' +
    '.espil-flow-reel::-webkit-scrollbar{display:none}' +
    /* ENTRY FLOW V2 AMENDMENT B (Han 2026-11-24 20:47): keyboard-only
       operability is a HARD requirement - every interactive element
       of the entry flow carries a VISIBLE focus indicator, drawn by
       the flow itself (never left to browser defaults against the
       landing art). I18N GUESTBTN PACKAGE (Han 2026-11-25 14:30):
       the box stays; its colour leaves yellow for the pair's
       signal teal (--signal #86eee4). */
    '#signin-div button:focus,#signin-div input:focus,#signin-div select:focus,#signin-div textarea:focus,' +
    '#city-status button:focus,#auth-mode-switch:focus,' +
    '#signin-div button:focus-visible,#city-status button:focus-visible{outline:3px solid #86eee4 !important;outline-offset:2px !important;box-shadow:0 0 0 5px rgba(134,238,228,.35) !important}' +
    /* CITY DISPLAY (Han 2026-11-26): the city step carries NO
       focus indicator - the general #city-status selectors above
       would still box the centred city row (DOM focus follows
       the centre), so the row is carved out here, scoped to
       #city-list; every other surface keeps its box. The
       pair.css .is-active sparkle/blink ornaments are likewise
       suppressed inside the city list (they are monolith's
       globe-list treatment; the flow's rows never carry the
       class, and no ornament may render in the list). And the
       replacement for both removed elements: the centred city
       name itself, big in the centre - the scoped enlargement
       below overrides pair.css's .city-name.is-centered size
       for the city step's rows only. */
    '#city-list .espil-city-btn:focus,#city-list .espil-city-btn:focus-visible{outline:none !important;box-shadow:none !important}' +
    '#city-list .city-name.is-active{animation:none}' +
    '#city-list .city-name.is-active::before,#city-list .city-name.is-active::after{content:none}' +
    '#city-list .espil-city-btn.is-centered{font-size:clamp(1.5rem,4.4vw,2rem)}' +
    /* MOBILE ENTRY FIXES (Han 2026-11-26, correction 3): the
       menu's primary keeps COLOUR emphasis only - bright text,
       no enlargement - the exact shape Han set for the guest
       door (2026-11-25 directive 1b shape B, pair.css's
       #auth-go-guest rule). No row of any flow view carries
       the .is-centered enlargement anymore (see buildUI), so
       Play no longer stands highlighted among the menu rows. */
    /* LOGIN WHEEL (Han 2026-12-19): Play's old standing colour
       rule is gone - its emphasis is the centred enlargement it
       carries at rest as the reel's first row, like the city
       list's centred row; scrolled away from the centre it reads
       in the matched-set colour, as every reel row does. */
    /* ESPIL-FLOW REEL (Han 2026-11-26, item 1): the flow
       views' reels turn like a roulette, built like the city
       list - the row at the reel's centre carries .is-centered,
       tracked on scroll by the flow's own tracker (see
       spinFlowReel below). Inside a flow reel the class is
       COLOUR ONLY: pair.css's bright warm-white stands, while
       its enlargement, weight, spacing and glow are scoped
       back to the row's matched-set values - correction 3's
       shape-B law, so no menu row ever stands big among the
       others, at rest or mid-spin. The city step's own scoped
       enlargement (#city-list above) is a different rule and
       is untouched. */
    /* LOGIN WHEEL (Han 2026-12-19, voice call - supersedes the
       ESPIL-FLOW REEL colour-only rule of 2026-11-26 item 1 and
       correction 3's shape-B law for the flow reels): the centred
       row of a flow reel now carries the CITY LIST's centred
       treatment itself - pair.css's .city-name.is-centered
       enlargement (bigger text, 800 weight, bright warm-white),
       no scoped-back override. The selected item's TEXT is the
       main element in the middle, as on the city reel. The city
       step's own scoped enlargement (#city-list) is untouched. */
    /* LOGIN WHEEL: the flow's focus OUTLINE - the teal box whose
       top and bottom edges Han saw as "lines" around the centred
       Play row - is carved out of the reel rows and the door
       rows, exactly the carve-out pair.css's city step already
       carries for #city-list: inside a reel the centred
       enlargement is the selection indicator, and no line may
       stand in the middle in its place. Form controls and every
       other surface keep the flow's visible focus box. */
    '.espil-flow-reel .city-name:focus,.espil-flow-reel .city-name:focus-visible,' +
    /* LOGIN WHEEL FIX (Han 2026-12-19, completion): the two
       selectors above lose on specificity to the flow's own
       focus rule - '#city-status button:focus-visible' is
       1-1-1 with !important, the unanchored reel selector is
       0-3-0 - so the focused menu row kept the teal outline
       box (the "lines" around Play in Han's report). The door
       rows were covered by the #auth-choice anchor (1-2-0).
       The flow views live under #city-status > #espil-flow-ui,
       so the same carve-out is repeated with that ID anchor
       (1-3-0), which outranks the focus rule for every flow
       reel: menu, About, prep. */
    '#city-status .espil-flow-reel .city-name:focus,#city-status .espil-flow-reel .city-name:focus-visible,' +
    '#auth-choice .city-name:focus,#auth-choice .city-name:focus-visible{outline:none !important;box-shadow:none !important}' +
    /* LOGIN WHEEL: the guest door's standing bright colour
       (pair.css's shape-B primary rule) yields to the wheel: a
       door that is not centred reads in the matched-set dim
       colour, like every other reel row; centred, it takes the
       centred treatment. Same selector chain as pair.css's rule
       plus the :not, so this outranks it. */
    'body #city-status #signin-div #auth-choice #auth-go-guest:not(.is-centered){color:rgba(199,225,225,.36);text-shadow:none}' +
    /* LOGIN WHEEL: the reel window follows the city list's own
       responsive steps - pair.css shrinks .city-list to
       145px/52px under 640px; the flow reels take the same step,
       and a short-screen step (mobile landscape) below it, so a
       presented view never crowds its title or tagline off the
       readout. Padding stays >= (height - row)/2 so the first
       and last rows can always reach the centre. */
    '@media (max-width:640px){.espil-flow-reel{height:145px;padding:52px 0}}' +
    '@media (max-height:500px){.espil-flow-reel{height:120px;padding:40px 0}}' +
    /* ABOUT TABS (Han 2026-12-19): the About surface opens on
       Han himself; the platform copy, the data sources, the
       Terms and the Privacy policy sit one tab away on the same
       surface. Tab strip in the flow's list grammar; panes scroll
       inside the readout so no tab can push the surface off the
       screen. */
    '.espil-about-tabs{display:flex;gap:2px;justify-content:center;flex-wrap:wrap;padding:8px 10px 0}' +
    '.espil-about-tab{appearance:none;background:none;border:0;border-bottom:2px solid transparent;color:rgba(232,220,192,.5);' +
      'font:700 .66rem/1.5 "Manrope",sans-serif;letter-spacing:.1em;padding:4px 7px;cursor:pointer}' +
    '.espil-about-tab.is-on{color:#fff8e1;border-bottom-color:#86eee4}' +
    '.espil-about-pane[hidden]{display:none}' +
    '.espil-about-pane{max-height:196px;overflow-y:auto;overscroll-behavior:contain}' +
    '@media (max-height:500px){.espil-about-pane{max-height:104px}}' +
    '.espil-about-legal{text-align:left;padding:2px 16px 8px}' +
    '.espil-about-legal h1{font:800 .92rem/1.35 "Manrope",sans-serif;color:#fff8e1;letter-spacing:.06em;margin:8px 0 6px}' +
    '.espil-about-legal h2{font:800 .74rem/1.4 "Manrope",sans-serif;color:#fff8e1;letter-spacing:.05em;margin:12px 0 4px}' +
    '.espil-about-legal p,.espil-about-legal li{font:600 .72rem/1.6 "Manrope",sans-serif;color:rgba(232,220,192,.78);letter-spacing:.03em}' +
    '.espil-about-legal ul{margin:4px 0 8px;padding-left:16px}' +
    '.espil-about-legal a{color:#86eee4}' +
    '.espil-about-link{display:block;padding:8px 14px 12px;color:#86eee4;font:700 .74rem/1.5 "Manrope",sans-serif;letter-spacing:.08em;text-decoration:none}';
  document.head.appendChild(css);

  /* ---------------- DOM: menu + panels ---------------- */
  function el(tag, id, cls) {
    var n = document.createElement(tag);
    if (id) n.id = id;
    if (cls) n.className = cls;
    n.setAttribute('aria-hidden', 'true');
    return n;
  }
  /* MOBILE ENTRY FIXES (Han 2026-11-26, correction 3): no flow
     item is born highlighted - the menu's Play used to be built
     with the .is-centered enlargement baked in (the old
     `primary` argument), so it alone stood big and bright among
     the menu rows. The rows are a matched set now; Play's
     primary read is colour only (the injected CSS above). */
  /* ABOUT TABS: the Terms and Privacy panes carry the English
     sections of the shipped /terms/ and /privacy/ pages verbatim
     (extracted from those pages' own markup at build time of
     this package; the legal text is never rewritten here). */
  var ESPIL_ABOUT_TERMS = "<h1>Terms of Service</h1>\n    <p class=\"updated\">Last updated: 2026-11-09</p>\n\n    <h2>Article 1 (About the Service)</h2>\n    <p>Espil Online (the &ldquo;Service&rdquo;) is an online world service that reflects the real world in real time. It is based on real data such as maps and weather, and is operated by an individual. By agreeing to these Terms, you may use the Service.</p>\n\n    <h2>Article 2 (Accounts)</h2>\n    <ul>\n      <li>You must provide accurate information when creating an account.</li>\n      <li>You are responsible for keeping your account and password secure, and you may not transfer or lend your account to another person.</li>\n      <li>Reserved names that could be mistaken for official service names - such as Espil, Lunaris, Leo, and admin - may not be used. This rule is actually enforced by the server.</li>\n      <li>Accounts that violate these Terms may be restricted or terminated after prior notice.</li>\n    </ul>\n\n    <h2>Article 3 (Rules of Use)</h2>\n    <ul>\n      <li>You must not harass or interfere with other users.</li>\n      <li>You must not cheat, access the Service through abnormal means, or use automated tools in an abnormal manner.</li>\n      <li>You must not act in ways that harm the stability or security of the Service.</li>\n      <li>You must not use the Service for purposes that violate applicable laws.</li>\n    </ul>\n\n    <h2>Article 4 (Virtual Currency and Items)</h2>\n    <p>In-game currency (such as Leo) and items are virtual assets usable only within the Service. Virtual currency and items have no cash value and cannot be exchanged for or refunded in cash.</p>\n\n    <h2>Article 5 (User-to-User Trade)</h2>\n    <p>Trades between users, such as through stalls, are conducted at the responsibility of the parties involved. No fee is currently charged on trades between individuals. The operator is not liable for disputes arising from such trades, except in cases of intent or gross negligence.</p>\n\n    <h2>Article 6 (Payments)</h2>\n    <p>Paid payment features are currently in preparation. If paid features are offered, their terms will be announced in the Service at the time they are offered.</p>\n\n    <h2>Article 7 (Changes to and Suspension of the Service)</h2>\n    <p>The Service is a beta service operated by an individual. The operator may change or discontinue the Service after prior notice, and game data may be reset in the process.</p>\n\n    <h2>Article 8 (Limitation of Liability)</h2>\n    <p>The operator is not liable where the Service cannot be provided due to force majeure, such as natural disasters or network failures. The operator is not liable for damages arising from a user&rsquo;s violation of these Terms.</p>\n\n    <h2>Article 9 (Changes to These Terms)</h2>\n    <p>If these Terms change, the changes will be announced within the Service. Users who do not agree to the changed Terms may stop using the Service and delete their account.</p>\n\n    <h2>Article 10 (Governing Law)</h2>\n    <p>These Terms are interpreted under the laws of the Republic of Korea, and disputes relating to use of the Service follow the laws and competent courts of the Republic of Korea.</p>\n\n    <h2>Contact</h2>\n    <p>For inquiries about these Terms, contact us by email at <a href=\"mailto:han@espil.online\">han@espil.online</a> or through espil.online.</p>";
  var ESPIL_ABOUT_PRIVACY = "<h1>Privacy Policy</h1>\n    <p class=\"updated\">Last updated: 2026-11-09</p>\n\n    <p class=\"intro\">Espil Online (the &ldquo;Service&rdquo;) is an online world service operated by an individual (Espil). This policy explains what personal information the Service collects, how it is used, and how it is stored.</p>\n\n    <h2>1. Information We Collect</h2>\n    <ul>\n      <li><strong>When you sign up</strong>: your email address and a name (nickname).</li>\n      <li><strong>Password</strong>: your password is derived into a hash on your own device (client side) before it is sent, and only that hash is stored on the server. Plain-text passwords are never collected or stored.</li>\n      <li><strong>Google sign-in (coming soon)</strong>: Google sign-in will be offered once its integration is complete. If you sign up or sign in with Google, the Service receives your email address and name (profile information) from Google.</li>\n    </ul>\n\n    <h2>2. Session Information</h2>\n    <p>To keep you signed in, the server stores a session record (a hash of the session token, plus its creation and expiry times), and a session cookie is placed in your browser. When you log out, that session is discarded on the server.</p>\n\n    <h2>3. Information Stored Only on Your Device</h2>\n    <p>Your in-game position for restoration, your character&rsquo;s appearance, and game settings are stored only in your device&rsquo;s local storage (localStorage). This information is not sent to the server, and it is removed when you clear your browser&rsquo;s stored data. However, your account&rsquo;s character setup (your gender and body selection) is stored on the server together with your account.</p>\n\n    <h2>4. Chat and Presence</h2>\n    <p>Real-time chat content and connection status (presence) are not stored on the server. While you are connected, your character and in-game position may be visible to other users, but this information does not remain after the connection ends.</p>\n\n    <h2>5. Maps and Real-Time Data</h2>\n    <p>The Service uses Mapbox to display maps, and loads information from external data providers such as Open-Meteo, TomTom, and TransLink to display real-time information such as weather and traffic. Information processed by each provider is subject to that provider&rsquo;s own privacy policy.</p>\n\n    <h2>6. Payments</h2>\n    <p>No real-money payments are currently processed within the Service (in preparation). When payment features open, payments will be processed through a payment processor, and card information will not be stored on Espil&rsquo;s servers.</p>\n\n    <h2>7. Retention and Deletion</h2>\n    <p>Account information is deleted without delay when a user requests account deletion. However, where laws require certain information to be retained, it is kept only for that period and then deleted.</p>\n\n    <h2>8. Your Rights</h2>\n    <p>You may request access to, correction of, or deletion of your personal information. Please contact us using the details below, and we will process your request after verifying your identity.</p>\n\n    <h2>9. Children</h2>\n    <p>The Service is not directed at children under 14, and we do not knowingly collect personal information from children under 14.</p>\n\n    <h2>10. Contact</h2>\n    <p>For privacy-related inquiries, contact us by email at <a href=\"mailto:han@espil.online\">han@espil.online</a> or through espil.online.</p>\n\n    <p class=\"intro\" style=\"margin-top:28px;\">If this policy changes, the changes will be announced within the Service.</p>";
  function espilAboutShow(name) {
    var panel = $('espil-about-panel');
    if (!panel) return;
    var tabs = panel.querySelectorAll('.espil-about-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-atab') === name;
      tabs[i].classList.toggle('is-on', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var panes = panel.querySelectorAll('.espil-about-pane');
    for (var j = 0; j < panes.length; j++) {
      panes[j].hidden = panes[j].getAttribute('data-apane') !== name;
    }
  }
  function flowItem(id, label) {
    return '<button type="button" class="city-name espil-flow-item' +
      '" id="' + id + '">' + label + '</button>';
  }
  function buildUI() {
    buildCityBack();

    if ($('espil-mainmenu')) return;
    var cs = $('city-status');
    if (!cs) return;
    var ui = document.createElement('div');
    ui.id = 'espil-flow-ui';

    var menu = el('div', 'espil-mainmenu', 'espil-flow-view');
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Espil Online menu');
    menu.innerHTML =
      '<div class="espil-flow-title">Espil Online</div>' +
      '<p class="espil-flow-sub">A digital replica of this world, in real time.</p>' +
      '<div class="espil-flow-reel">' +
      flowItem('espil-menu-play', 'Play') +
      flowItem('espil-menu-about', 'About') +
      flowItem('espil-menu-back', 'Back') +
      '</div>';
    ui.appendChild(menu);


    var about = el('div', 'espil-about-panel', 'espil-flow-view');
    about.setAttribute('role', 'dialog');
    about.setAttribute('aria-label', 'About');
    /* ABOUT TABS (Han 2026-12-19, voice call): the About surface
       talks about HAN first - the person behind Espil - in copy
       taken from his own public portfolio (han.espil.online):
       web developer & designer in Vancouver, BC; ten years of
       websites, internal systems and one living 3D world; Espil
       his design practice, begun in 2015; the name he signs this
       world with is Espil Ceil. Nothing is added that his public
       surfaces do not already say, and his public identity is
       Han / Espil only. The platform material is NOT deleted:
       the existing About Espil Online copy and the data-sources
       block (Han 2026-11-17) move, unedited, into the Espil
       Online tab, and the Terms and Privacy tabs carry the
       English sections of the shipped /terms/ and /privacy/
       pages verbatim (ESPIL_ABOUT_TERMS / ESPIL_ABOUT_PRIVACY
       below - extracted from the pages, never rewritten). */
    about.innerHTML =
      '<div class="espil-flow-title">About</div>' +
      '<div class="espil-about-tabs" role="tablist" aria-label="About sections">' +
      '<button type="button" class="espil-about-tab is-on" data-atab="han" role="tab" aria-selected="true">Han</button>' +
      '<button type="button" class="espil-about-tab" data-atab="espil" role="tab" aria-selected="false">Espil Online</button>' +
      '<button type="button" class="espil-about-tab" data-atab="terms" role="tab" aria-selected="false">Terms</button>' +
      '<button type="button" class="espil-about-tab" data-atab="privacy" role="tab" aria-selected="false">Privacy</button>' +
      '</div>' +
      '<div class="espil-about-pane" data-apane="han">' +
      '<p class="espil-flow-copy">Han is a web developer and designer in Vancouver, BC - the person behind Espil Online.</p>' +
      '<p class="espil-flow-copy">For ten years he has designed and built websites, internal systems, and one living 3D world - ' +
      'always as documented systems rather than one-off pages. He designs, builds, and operates Espil Online end to end: ' +
      'engine, interface, pipeline, sound and channels.</p>' +
      '<p class="espil-flow-copy">Espil is his design practice, begun in 2015. The name he signs this world with is Espil Ceil.</p>' +
      '<a class="espil-about-link" href="https://han.espil.online" target="_blank" rel="noopener">More at han.espil.online</a>' +
      '</div>' +
      '<div class="espil-about-pane" data-apane="espil" hidden>' +
      '<p class="espil-flow-copy">Espil Online is a digital replica of this world, based on the real world in real time - ' +
      'the sky, the weather and the alignment of the stars move with the real world. Vancouver is the first city; ' +
      'the destination is a map of the whole world, with the city chosen by where you are.</p>' +
      '<p class="espil-flow-copy" id="espil-about-sources">' + efT('aboutSources') + '</p>' +
      '</div>' +
      '<div class="espil-about-pane espil-about-legal" data-apane="terms" hidden>' + ESPIL_ABOUT_TERMS + '</div>' +
      '<div class="espil-about-pane espil-about-legal" data-apane="privacy" hidden>' + ESPIL_ABOUT_PRIVACY + '</div>' +
      '<div class="espil-flow-reel">' +
      flowItem('espil-about-back', 'Back') +
      '</div>';
    ui.appendChild(about);
    /* Tab switching: one pane at a time; the Han pane is the
       landing pane and is re-selected on every presentation
       (see espilAboutTab in presentFlowView). */
    var aboutTabs = about.querySelectorAll('.espil-about-tab');
    for (var at = 0; at < aboutTabs.length; at++) {
      aboutTabs[at].addEventListener('click', function () { espilAboutShow(this.getAttribute('data-atab')); });
    }

    var prep = el('div', 'espil-cityprep-panel', 'espil-flow-view');
    prep.setAttribute('role', 'dialog');
    prep.setAttribute('aria-label', 'City in preparation');
    prep.innerHTML =
      '<div class="espil-flow-title" id="espil-cityprep-name">City</div>' +
      '<p class="espil-flow-copy">This city\'s data pack is in preparation. When it is ready, the city opens here exactly as it stands in the real world.</p>' +
      '<div class="espil-flow-reel">' +
      flowItem('espil-cityprep-back', 'Back to city selection') +
      '</div>';
    ui.appendChild(prep);

    cs.appendChild(ui);

    $('espil-menu-play').addEventListener('click', function () { chooseMode('play'); });
    $('espil-menu-about').addEventListener('click', function () { presentFlowView($('espil-about-panel')); });
    $('espil-menu-back').addEventListener('click', function () { backToLogin(); });
    $('espil-about-back').addEventListener('click', function () { presentFlowView($('espil-mainmenu')); });
    $('espil-cityprep-back').addEventListener('click', function () { closePrep(); });
    /* ESPIL-FLOW REEL (Han 2026-11-26, item 1) - supersedes the
       MOBILE ENTRY FIXES correction-3 note that stood here.
       Correction 3 removed the batch-8 centre tracker because
       it dressed the centred row in pair.css's .is-centered
       ENLARGEMENT and at rest that was always Play, so Play
       stood highlighted among the menu rows. Item 1 orders
       the reel itself built like the city list, turning like
       a roulette - so the centre tracking returns, but the
       centred treatment inside a flow reel is COLOUR ONLY
       (the scoped rule in the injected CSS above): the rows
       stay a matched set in size and weight (Play keeps its
       colour emphasis, the shape-B precedent of the two
       doors), and the bright centre mark travels as the reel
       turns. These views remain ACTION lists, not selections:
       the tracker moves no focus and selects nothing - the
       keyboard pass keeps focus, clicks keep acting. The
       CITY list is not a flow view and keeps its centre law
       untouched - there the centred row IS the selection. */
    var fvReels = ui.querySelectorAll('.espil-flow-reel');
    for (var fvr = 0; fvr < fvReels.length; fvr++) {
      (function (reel) {
        reel.addEventListener('scroll', function () {
          if (!reel._fvFrame) reel._fvFrame = requestAnimationFrame(function () { updateFlowViewReelCenter(reel); });
        }, { passive: true });
        /* The player's own grab ends a running spin at once -
           the same intent idiom as the city list's: the spin
           is presentation motion, never a fight. */
        reel.addEventListener('wheel', function () { cancelFlowReelSpin(reel); }, { passive: true });
        reel.addEventListener('touchstart', function () { cancelFlowReelSpin(reel); }, { passive: true });
        reel.addEventListener('pointerdown', function () { cancelFlowReelSpin(reel); }, { passive: true });
        /* REEL CENTERING CORRECTION (Han 2026-11-27): the
           pointer's selection is the hovered row - pair.css
           already dresses :hover in the centred row's bright
           colour - so a rested hover centres its row too,
           under the same law (the selected row sits at the
           centre). Mouse only, no button held, and never
           while a spin runs (the sweep owns the reel; a
           parked mouse must not fight it) or just after a
           keyboard move (the _fvKeyUntil stamp above). The
           120 ms intent delay means a mouse merely passing
           over the reel scrolls nothing, and the 300 ms
           suppression after a centre keeps the scroll's own
           hover re-targeting - the next row sliding under a
           stationary mouse - from cascading into a second
           centre. */
        var fvHoverTimer = 0, fvHoverUntil = 0;
        reel.addEventListener('pointerover', function (e) {
          if (e.pointerType !== 'mouse' || e.buttons) return;
          if (reel._fvSpin) return;
          var row = e.target && e.target.closest ? e.target.closest('.espil-flow-item') : null;
          if (!row || row.parentNode !== reel) return;
          if (Date.now() < fvHoverUntil) return;
          if (fvHoverTimer) clearTimeout(fvHoverTimer);
          fvHoverTimer = setTimeout(function () {
            fvHoverTimer = 0;
            if (reel._fvSpin) return;
            if (Date.now() < (reel._fvKeyUntil || 0)) return;
            if (!row.matches(':hover')) return;
            centreFlowReelRow(row, false);
            fvHoverUntil = Date.now() + 300;
          }, 120);
        }, { passive: true });
      })(fvReels[fvr]);
    }
  }
  function show(n) { if (n) n.setAttribute('aria-hidden', 'false'); }
  function hide(n) { if (n) n.setAttribute('aria-hidden', 'true'); }

  /* One presented view at a time inside the readout; presenting
     one sets .flow-open on #city-status (pair.css yields the
     readout's city children to the flow list and shows
     #espil-flow-ui). Presenting none returns the readout to its
     city face. */
  var FLOW_VIEW_IDS = ['espil-mainmenu', 'espil-about-panel', 'espil-cityprep-panel'];
  function presentFlowView(view) {
    buildUI();
    FLOW_VIEW_IDS.forEach(function (id) { var n = $(id); if (n && n !== view) hide(n); });
    if (view) {
      show(view);
      /* A presented list LANDS on its first row at once
         (spinFlowReel below). The 2026-11-26 roulette sweep
         that once ran here was removed by the LOGIN WHEEL
         FIX (Han 2026-12-19): its opening frame parked the
         first row at the top of the window, under the
         tagline, on any return presentation. */
      var vreel = view.querySelector('.espil-flow-reel');
      if (vreel) spinFlowReel(vreel);
      /* I18N GUESTBTN PACKAGE: the About data-sources block is
         rendered from the T table - refresh it on presentation so
         it follows the language in force when the panel opens. */
      if (view.id === 'espil-about-panel') { var asrc = $('espil-about-sources'); if (asrc) asrc.innerHTML = efT('aboutSources'); espilAboutShow('han'); }
    }
    var cs = $('city-status');
    if (cs) {
      cs.classList.toggle('flow-open', !!view);
      if (view) cs.classList.remove('gate-hidden');
    }
  }
  function closePrep() {
    hide($('espil-cityprep-panel'));
    var cs = $('city-status');
    if (cs) cs.classList.remove('flow-open');
  }

  /* ---------------- ESPIL-FLOW REEL (Han 2026-11-26, item 1):
     "릴이 돌아가야해 룰렛처럼, city-list 처럼 제작해" - the flow
     views' reel must actually turn like a roulette, built like
     the city-list. The construction is the city step's own,
     carried to the flow views: a native scroller with snap, a
     rAF centre tracker that dresses the row nearest the centre
     (here colour only - the scoped rule in the injected CSS),
     and, on presentation, a SPIN: the reel starts at its last
     row and sweeps upward through the centre with an
     easeOutQuint drive - fastest at the start, decelerating -
     so the rows cross the centre at ever-longer intervals and
     the motion settles exactly on the first row, the view's
     rest row, which keeps the centred treatment. The snap is
     suspended during the sweep (a mandatory snap would grab
     the moving reel mid-flight) and restored at the landing,
     where the target IS a snap position. The player's own
     grab (wheel / touch / press, registered in buildUI) cancels
     a spin at once; a spin also dies the frame its view is
     hidden. Under prefers-reduced-motion - read at spin time
     through window.matchMedia, the same media query monolith
     reads for its decorative motion; this module carried no
     hook of its own - the reel lands on its rest row at once,
     the exact rest state presentation produced before. */
  function flowReelCenterTop(reel, row) {
    var max = reel.scrollHeight - reel.clientHeight;
    if (max < 0) max = 0;
    var top = row.offsetTop + row.offsetHeight / 2 - reel.clientHeight / 2;
    if (top < 0) top = 0;
    if (top > max) top = max;
    return top;
  }
  function updateFlowViewReelCenter(reel) {
    reel._fvFrame = 0;
    var view = reel.parentNode;
    if (!view || view.getAttribute('aria-hidden') !== 'false') return;
    var rows = reel.querySelectorAll('.espil-flow-item');
    if (!rows.length) return;
    var rr = reel.getBoundingClientRect();
    var centre = rr.top + rr.height / 2;
    var closest = null, dist = Infinity;
    for (var n = 0; n < rows.length; n++) {
      var r = rows[n].getBoundingClientRect();
      var d = Math.abs(r.top + r.height / 2 - centre);
      if (d < dist) { dist = d; closest = rows[n]; }
    }
    for (var m = 0; m < rows.length; m++) {
      rows[m].classList.toggle('is-centered', rows[m] === closest);
    }
  }
  function cancelFlowReelSpin(reel) {
    var spin = reel._fvSpin;
    if (!spin) return;
    reel._fvSpin = null;
    if (spin.raf) cancelAnimationFrame(spin.raf);
    reel.style.scrollSnapType = spin.snap;
    updateFlowViewReelCenter(reel);
  }
  /* LOGIN WHEEL FIX (Han 2026-12-19, completion - the
     back-guest-bug diagnosis rules this seam): the roulette
     SWEEP is removed and the landing is rebuilt.
     (1) The sweep started the reel at its LAST row and swept
     up over ~1200 ms; a first entry hid it behind the zoom
     and glass, but a return (Back -> Enter as guest again)
     presents in plain sight, so its opening frame parked the
     first row at the top of the window, most of it above the
     reel's edge and under the tagline.
     (2) The instant landing that first replaced it still
     failed on returns, and a setter trap on the reel
     (probe6) showed why: at presentation time the view has
     no layout yet, so scrollHeight and clientHeight are both
     0, every centre target computes to 0, the single
     scrollTop write is discarded by the unrendered element,
     and the centre tracker - run against the same zero
     geometry, where every row ties - dresses the first row
     while the reel keeps its last rendered offset (the
     parked maximum). A first presentation is correct only
     because the reel starts at 0 anyway.
     landFlowReel therefore lands only against real layout:
     while a multi-row reel has no overflow it defers a frame
     (bounded), then sets the offset and runs the tracker.
     Frame zero of a return is then the settled state, no
     in-flight offset remains for an early grab to strand,
     and the wheel itself - scroll, hover, keys, centring,
     enlargement - is untouched. */
  function landFlowReel(reel, tries) {
    var rows = reel.querySelectorAll('.espil-flow-item');
    if (!rows.length) return;
    var view = reel.parentNode;
    if (view && view.getAttribute('aria-hidden') !== 'false') return;
    if (rows.length > 1 && reel.scrollHeight <= reel.clientHeight && tries < 12) {
      requestAnimationFrame(function () { landFlowReel(reel, tries + 1); });
      return;
    }
    reel.scrollTop = flowReelCenterTop(reel, rows[0]);
    updateFlowViewReelCenter(reel);
  }
  function spinFlowReel(reel) {
    cancelFlowReelSpin(reel);
    landFlowReel(reel, 0);
  }

  /* REEL CENTERING CORRECTION (Han 2026-11-27): "선택중인
     항목이 중앙에 있어야해 - About을 선택하면 About이 중앙에
     있어야지" - the selected row sits at the reel's centre,
     the city-list law. The tracker above only DRESSES the
     row nearest the centre; nothing scrolled the reel when
     the selection moved. In the menu the selection is the
     FOCUSED row (the keyboard pass below moves focus with
     the arrows), and every row is already visible inside
     the reel window, so a focus move scrolled nothing:
     measured on production bytes, the reel stayed at
     scrollTop 0 with Play centred while About carried the
     focus +39.5 px below centre and Back +79.5 px. The city
     list answers a selection move with
     scrollIntoView({block:'center'}) and lets the scroll
     event settle its tracker on that row; this is the same
     answer for the flow reels, with the tracker run at once
     so the mark lands with the scroll. A player's own
     selection move also ends a running spin first (the
     endSpin path - the grab listeners' intent idiom:
     presentation motion never fights the player) and
     stamps the reel so the hover path below yields to the
     fresh keyboard move for 800 ms. The hover path passes
     endSpin=false and never runs during a spin at all. The
     window hook carries the helper to the keyboard pass,
     which lives in its own closure (the __espilEntryConfirm
     idiom). */
  function centreFlowReelRow(row, endSpin) {
    if (!row || !row.closest) return;
    var reel = row.closest('.espil-flow-reel');
    if (!reel) return;
    if (endSpin) {
      cancelFlowReelSpin(reel);
      reel._fvKeyUntil = Date.now() + 800;
    }
    try { row.scrollIntoView({ block: 'center' }); } catch (e) {}
    updateFlowViewReelCenter(reel);
  }
  window.__espilFlowReelCentre = function (row) { centreFlowReelRow(row, true); };

  /* Back entries (Han 2026-11-10: a way back at every step of
     the city-list flow). The city step's Back lives in the
     readout under the reel; the menu's Back is a list entry in
     the menu view itself (built above). Back never logs out and
     never wipes, parks or moves the session record. */
  function buildCityBack() {
    if ($('espil-city-back')) return;
    var list = $('city-list');
    if (!list || !list.parentNode) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'espil-city-back';
    b.className = 'city-name';
    b.textContent = 'Back';
    b.setAttribute('aria-label', 'Back to the mode menu');
    list.parentNode.insertBefore(b, list.nextSibling);
    b.addEventListener('click', function () { backToMenu(); });
  }
  function backToMenu() {
    if (step !== 'city') return;
    cancelZoom(); /* ENTRY CONFIRMATION: leaving the city step spends any running zoom-in */
    clearCitySelection();
    step = 'menu';
    var cs = $('city-status'); if (cs) cs.classList.remove('city-step');
    presentFlowView($('espil-mainmenu'));
  }

  /* ---------------- ENTRY CONFIRMATION (Han 2026-11-26,
     directive 1; the COO's canonical broadcast reverses BOTH
     2026-11-25 landing-package changes) -----------------------
     Selecting a bundled city only MARKS it. (The Press Enter
     button that stood under the list was removed again by
     Han's display follow-up the same day - the mark is the
     centred row's big text alone.) Entry needs a CONFIRM: the
     Enter key, or a second click on the already-marked
     row/pin. A confirm starts monolith's own approach ZOOM-IN
     (selectCity, delegated through its reel button as before);
     the flow arms window.__espilZoomEnterArmed first, so the
     approach's arrival spends itself on startCityEntry - the
     info panel never paints and no second confirm exists.
     MOVING THE SELECTION during the zoom (arrows, scroll, a
     click on another city, Escape, Back) CANCELS it: the arm
     is spent, monolith returns to orbit, and the new city is
     merely marked. dive() below survives for the paths that
     still delegate a whole entry in one turn (the direct-entry
     and handoff machinery does not come through here). */
  var selectedBundleCity = null;
  var zoomPhase = null; /* { name: <city> } while a confirmed zoom-in runs */
  var flowOrigCityBtns = null; /* monolith's own reel buttons, harvested by the city layer below */
  function flowAudio(name) {
    try { if (window.EspilAudio && typeof window.EspilAudio[name] === 'function') window.EspilAudio[name](); } catch (e) {}
  }
  function selectBundleCity(name) {
    if (!name) { clearCitySelection(); return; }
    selectedBundleCity = name;
  }
  function clearCitySelection() {
    selectedBundleCity = null;
  }
  /* The confirm: arm monolith, then delegate its reel button -
     selectCity runs the approach zoom (with its stage labels
     and its own select audio) and the armed arrival branch
     enters. A missing button (build race) falls back to the
     preparation panel - the behaviour for an undelegatable
     pick, with the arm and the phase spent first. */
  function confirmZoom(name) {
    if (step !== 'city' || !name || zoomPhase) return;
    if (!BUNDLE_CITIES[name]) return;
    zoomPhase = { name: name };
    selectBundleCity(name);
    window.__espilZoomEnterArmed = true;
    var delegated = false;
    if (flowOrigCityBtns) {
      for (var k = 0; k < flowOrigCityBtns.length; k++) {
        if ((flowOrigCityBtns[k].textContent || '').trim() === name) { flowOrigCityBtns[k].click(); delegated = true; break; }
      }
    }
    if (!delegated) {
      zoomPhase = null;
      window.__espilZoomEnterArmed = false;
      openPrep(name);
    }
  }
  /* The cancel (Han 2026-11-26: moving to another city during
     the zoom-in cancels it): spend the arm, return the globe to
     orbit through monolith's hook, pop() - the surface's
     back-out sound (infoBack's idiom). The standing selection
     is untouched: whoever moved it owns the mark now. */
  function cancelZoom() {
    if (!zoomPhase) return;
    zoomPhase = null;
    window.__espilZoomEnterArmed = false;
    if (typeof window.__espilGlobeCancelZoomEnter === 'function') {
      try { window.__espilGlobeCancelZoomEnter(); } catch (e) {}
    }
    flowAudio('pop');
  }
  /* Monolith's entry actually beginning (its landing path
     dispatches espil-dive-start from startCityEntry) ends the
     flow's part: the step is done, the phase is spent. */
  window.addEventListener('espil-dive-start', function () {
    if (step === 'city') { zoomPhase = null; step = 'done'; }
  });
  /* Cross-IIFE seam: the Amendment B keyboard IIFE below drives
     the city list's arrows from outside this scope - it cancels
     a running zoom and ticks through this hook (the same window
     crossing __espilLandingFlow already makes for step/mode).
     state() doubles as the rig seam (read-only). */
  window.__espilEntryConfirm = {
    state: function () {
      return {
        step: step,
        selected: selectedBundleCity,
        zoom: zoomPhase ? zoomPhase.name : null,
        armed: !!window.__espilZoomEnterArmed
      };
    },
    cancel: function () { cancelZoom(); },
    tick: function () { flowAudio('tick'); },
    /* MOBILE ENTRY FIXES (correction 1): the keyboard pass
       stamps its scrolls as the player's own, so the centre
       tracker's defence never mistakes an arrow step for a
       foreign programmatic scroll. */
    userScroll: function () { flowNoteUserScroll(); }
  };
  window.__espilEntryConfirmState = window.__espilEntryConfirm.state;
  function dive(name) {
    if (step !== 'city' || !name) return;
    var delegated = false;
    if (flowOrigCityBtns) {
      for (var k = 0; k < flowOrigCityBtns.length; k++) {
        if ((flowOrigCityBtns[k].textContent || '').trim() === name) { flowOrigCityBtns[k].click(); delegated = true; break; }
      }
    }
    if (delegated) {
      /* DIVE BUTTON REMOVED (Han 2026-12-19): the delegated
         approach's arrival starts the entry itself - there is
         no ENTER button left to click through. */
      step = 'done';
      return;
    }
    openPrep(name);
  }
  /* loginHold: the flow stays at the login/guest step until that
     step's own controls complete the gate. It is set by the
     menu's Back (backToLogin) and by social.js through
     window.__espilFlowHoldLogin when a name claim is abandoned
     (the claim's session record is already written then, and the
     player is returned to the login/guest selection to choose
     how to proceed - the advance poll below must not sweep them
     into the menu). Released when a gate completion hides the
     modal signal on a live record, or by the guest entry's own
     completion path. */
  var loginHold = false;
  window.__espilFlowHoldLogin = function () { loginHold = true; };
  function backToLogin() {
    if (step !== 'menu') return;
    presentFlowView(null);
    loginHold = true;
    showLoginStep();
  }
  function showLoginStep() {
    step = 'login';
    /* Restructure (Han 2026-11-11): the step opened on the
       three-entry list; a live session keeps the combined form.
       NAME-ONLY ENTRY (Han 2026-11-24): the step opened on the
       NAME step - no login wall; the account forms branched off
       it and returned via Back.
       ENTRY FLOW V2 (Han 2026-11-24, entry-v2/DESIGN.md 1): the
       step opens on the TWO-DOOR choice (게스트로 들어가기 /
       로그인) - the name step is retired, and sign-up lives
       inside the login door behind the form's switch. A live
       session keeps the combined form, exactly as before. */
    presentAuthStep(sessionRecord() ? null : 'choice');
    if (typeof window.__espilOpenAuth === 'function') { window.__espilOpenAuth(); return; }
    var m = $('signin-modal');
    if (m) {
      m.setAttribute('aria-hidden', 'false');
      var cs = $('city-status'); if (cs) cs.classList.add('gate-hidden');
    }
  }

  /* ---------------- the steps ---------------- */
  function openLoginStep() {
    if (step !== 'boot' && step !== 'login') return;
    showLoginStep();
  }
  function sessionRecord() {
    try { var s = JSON.parse(localStorage.getItem('espil_session_v1') || 'null'); return s && s.id ? s : null; }
    catch (e) { return null; }
  }
  function completeLogin() {
    if (step !== 'login') return;
    step = 'menu';
    loginHold = false;
    var m = $('signin-modal'); if (m) m.setAttribute('aria-hidden', 'true');
    var cs = $('city-status');
    if (cs) { cs.classList.remove('gate-hidden'); cs.classList.remove('city-step'); }
    buildUI(); /* the views must exist before the menu is resolved */
    presentFlowView($('espil-mainmenu')); /* the menu is list content inside the text div */
  }
  function setEntryMode(mode) {
    chosenMode = mode;
    try { sessionStorage.setItem('espil_entry_mode', mode); } catch (e) {}
    window.__espilEntryMode = mode;
  }
  function chooseMode(mode) {
    setEntryMode(mode);
    presentFlowView(null); /* the flow list yields to the readout's city face */
    step = 'city';
    var cs = $('city-status');
    if (cs) { cs.classList.remove('gate-hidden'); cs.classList.add('city-step'); /* city selection is live, with its Back entry */ }
    activateCityLayer();
    /* Fix batch 8 item 2: on RE-presentation (menu Back -> Play
       again) the city reel starts at its first row again, with
       the first row active. The first presentation is covered by
       the layer's own arrival pass. */
    var cl = $('city-list');
    if (cl && cl.querySelector('.espil-city-btn')) {
      cl.scrollTop = 0;
      if (flowCenterCity) flowCenterCity();
    }
  }

  /* ---------------- city selection layer ----------------
     Monolith's reel lists only the cities its selectable set
     opens, and its pins sit disabled for the rest. While the
     flow is at the city step this layer routes the pin picks
     that can arrive - a bundle city through the entry-
     confirmation law below. A bundle-less pin keeps the
     inactive form monolith built it with, stays disabled
     and is inert: its click opens nothing (GLOBE PIN FORM,
     Han 2026-11-27; the preparation panel is reached from
     the city's own address, not from its pin). The LIST
     itself shows the enterable
     cities only (Han 2026-11-26, correction 2: bundle-less
     cities are hidden from the list; their inactive form
     lives on the globe's pins, monolith's surface). */
  var cityLayerActive = false;
  /* Fix batch 8 item 5 (Han 2026-11-14): the centred city faces
     the globe's centre again. The original reel coupled the two:
     monolith's updateReelCenter() read its centred marker and set
     the globe's target yaw/pitch from the marker's direction.
     That driver only ever sees monolith's own buttons - the ones
     this layer hides - so with the flow's buttons in place the
     globe never turned (measured: Tokyo centred, its pin stuck
     342px from the canvas centre, unmoving). The flow layer now
     reports every centre change through monolith's restored
     facing hook (__espilGlobeFaceCity, which carries the
     original math), and remembers the last faced city so a
     re-presentation does not re-drive an unchanged facing. */
  var flowCenterCity = null;
  var flowFacedCity = null;
  /* MOBILE ENTRY FIXES (Han 2026-11-26, correction 1) - scroll
     intent bookkeeping for the centre tracker's defence below.
     MEASURED CAUSE (production bytes, mobile viewport, probe
     attribution): monolith scrolls the SHARED #city-list back
     to the top whenever its centerReel runs - on every window
     resize (monolith.js's resize handler; mobile browsers fire
     resize as their chrome shows/hides during a scroll) and
     inside the confirm delegation (its reel-button click and
     selectCity both centerReel). Its reel buttons are hidden
     by this layer (display:none, offsetTop 0), so every such
     scroll lands at scrollTop 0 - the top, Vancouver's end -
     and this layer's centre tracker then dutifully moved the
     centred treatment, the focus and (outside a zoom) the
     selection itself onto Vancouver. Han, who had selected
     Paris, watched the list climb back to Vancouver. The
     defence: the tracker tells the player's own scrolls (a
     wheel, a touch, a press on the list, the keyboard pass -
     each stamps flowScrollIntentUntil) from foreign
     programmatic scrolls; a foreign scroll that would move
     the centre off the standing selection is answered by
     restoring the selected row to the centre, so the chosen
     window carries through as-is. While a touch is down the
     gesture owns the list and the defence stands aside. */
  var flowScrollIntentUntil = 0;
  var flowTouchDown = false;
  function flowNoteUserScroll() { flowScrollIntentUntil = Date.now() + 1600; }
  function faceFlowCity(name) {
    if (!name || name === flowFacedCity) return;
    flowFacedCity = name;
    if (typeof window.__espilGlobeFaceCity === 'function') {
      try { window.__espilGlobeFaceCity(name); } catch (e) {}
    }
  }
  function harvestCities() {
    var out = [];
    var pins = document.querySelectorAll('#city-pins .city-pin');
    for (var i = 0; i < pins.length; i++) {
      var label = pins[i].getAttribute('aria-label') || '';
      var name = label.split(',')[0].trim();
      if (name) out.push({ name: name, pin: pins[i] });
    }
    return out;
  }
  function openPrep(name) {
    buildUI();
    clearCitySelection(); /* ENTRY CONFIRMATION: a bundle-less pick offers no entry - the enter button leaves with the mark */
    var n = $('espil-cityprep-name'); if (n) n.textContent = name;
    presentFlowView($('espil-cityprep-panel'));
  }
  function activateCityLayer() {
    if (cityLayerActive) return;
    cityLayerActive = true;
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var cities = harvestCities();
      var list = $('city-list');
      if ((!cities.length || !list) && tries < 200) return;
      clearInterval(timer);
      if (!list) return;
      /* pins: the bundle cities are enabled (monolith never
         locks them; this remains as the belt for that set).
         Bundle-less pins KEEP the inactive form monolith
         built them with and stay disabled - inert (GLOBE PIN
         FORM, Han 2026-11-27): a bundle-less pin click must
         not respond and must not open the preparation panel;
         the panel stays reachable from the city's own
         address - see the path preselect below. */
      cities.forEach(function (c) {
        if (!BUNDLE_CITIES[c.name]) return;
        c.pin.disabled = false;
        c.pin.classList.remove('is-inactive');
      });
      /* the reel: hide monolith's own entries, list the cities
         that can be entered
         (MOBILE ENTRY FIXES, Han 2026-11-26, correction 2 -
         superseding the same day's city-scope revision: a city
         that cannot be entered is HIDDEN from the list again,
         not shown inactive, and no 'Inactive' text is written
         anywhere. The harvest above still feeds the pins and
         the per-city-URL preselect below, so a bundle-less
         city's own address opens its preparation panel exactly
         as before; the inactive form Han ordered lives on the
         GLOBE's pins, which are monolith's surface, not this
         list.) */
      var orig = [];
      for (var i = 0; i < list.children.length; i++) {
        orig.push(list.children[i]);
        list.children[i].style.display = 'none';
      }
      flowOrigCityBtns = orig; /* LANDING PACKAGE: dive() delegates through these (the enter button's path before item 2b) */
      cities.forEach(function (c) {
        if (!BUNDLE_CITIES[c.name]) return; /* correction 2: no row for a city that cannot be entered */
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'city-name espil-city-btn';
        b.setAttribute('data-city', c.name);
        var nm = document.createElement('span');
        nm.textContent = c.name;
        b.appendChild(nm);
        b.setAttribute('aria-label', c.pin.getAttribute('aria-label') || c.name);
        b.addEventListener('click', function () {
          /* ENTRY CONFIRMATION (Han 2026-11-26, directive 1): a
             click SELECTS - it never enters by itself. A click on
             the already-marked row is the confirm (the "click
             once more" of the directive). During a zoom-in, a
             click on another city cancels the zoom and selects
             that city instead; a click on the zoom's own row is
             inert (the zoom already owns it). */
          if (zoomPhase) {
            if (c.name === zoomPhase.name) return;
            cancelZoom();
          } else if (BUNDLE_CITIES[c.name] && selectedBundleCity === c.name) {
            confirmZoom(c.name);
            return;
          }
          var btns = list.querySelectorAll('.espil-city-btn');
          for (var j = 0; j < btns.length; j++) btns[j].classList.toggle('is-centered', btns[j] === b);
          faceFlowCity(c.name); /* item 5: a click centres the city too - face it */
          flowAudio('tick'); /* feedback: the selection tick (stepCity's idiom) */
          if (BUNDLE_CITIES[c.name]) {
            selectBundleCity(c.name);
            return;
          }
          openPrep(c.name);
        });
        list.appendChild(b);
      });
      /* Fix batch 7 item 1 (Han 2026-11-12): restore the reel's
         default enlargement of the currently centred option. The
         original reel enlarged its centred entry through pair.css's
         .city-name.is-centered, driven by monolith's
         updateReelCenter() on scroll and by a startup centring
         call - but that driver only ever toggles monolith's own
         buttons, which this layer hides. The flow's own buttons
         therefore never centred except on click, and the selected
         option stayed at the base size. Track the centre for the
         flow's buttons instead: the button nearest the list's
         vertical centre carries .is-centered (and with it the
         enlarged font), at rest on arrival and on every scroll,
         exactly the original reel's behaviour. Scoped to
         .espil-city-btn and to the city step, so the auth lists
         that share #city-status are untouched. */
      var flowReelFrame = 0;
      function updateFlowReelCenter() {
        flowReelFrame = 0;
        if (step !== 'city') return;
        var btns = list.querySelectorAll('.espil-city-btn');
        if (!btns.length) return;
        var lr = list.getBoundingClientRect();
        var centre = lr.top + lr.height / 2;
        var closest = null, dist = Infinity;
        for (var n = 0; n < btns.length; n++) {
          /* The centre search only ever rests on a city that
             can be entered. Since correction 2 (Han 2026-11-26)
             the list carries bundle cities only, so this skip
             is a backstop, not the mechanism. */
          if (!BUNDLE_CITIES[btns[n].getAttribute('data-city')]) continue;
          var r = btns[n].getBoundingClientRect();
          var d = Math.abs(r.top + r.height / 2 - centre);
          if (d < dist) { dist = d; closest = btns[n]; }
        }
        /* MOBILE ENTRY FIXES (Han 2026-11-26, correction 1) -
           the defence: while a selection stands (or a confirmed
           zoom runs), a scroll that is NOT the player's own must
           not move the centre off it. Foreign programmatic
           scrolls (monolith's centerReel on resize and inside
           the confirm delegation - measured cause, see the
           flowScrollIntentUntil note above) land this list at
           the top; left alone, the pass below would dress
           Vancouver in the centred treatment and, outside a
           zoom, hand it the selection. Instead the standing
           row is restored to the centre and keeps the treatment,
           the focus and the facing; the restore's own scroll
           event re-runs this tracker, which then finds the
           standing row already centred and settles through the
           normal path. The player's own scrolls (intent-stamped,
           or a touch still down) never reach this branch - for
           them the centre, and with it the selection, follows
           the scroll exactly as before. */
        var standingName = zoomPhase ? zoomPhase.name : selectedBundleCity;
        if (standingName && !flowTouchDown && Date.now() > flowScrollIntentUntil) {
          var standingRow = null;
          for (var si = 0; si < btns.length; si++) {
            if (btns[si].getAttribute('data-city') === standingName) { standingRow = btns[si]; break; }
          }
          if (standingRow && standingRow !== closest) {
            for (var sm = 0; sm < btns.length; sm++) {
              btns[sm].classList.toggle('is-centered', btns[sm] === standingRow);
            }
            if (document.activeElement !== standingRow) {
              try { standingRow.focus({ preventScroll: true }); } catch (e) {}
            }
            faceFlowCity(standingName);
            try { standingRow.scrollIntoView({ block: 'center' }); } catch (e) {}
            return;
          }
        }
        for (var m = 0; m < btns.length; m++) {
          btns[m].classList.toggle('is-centered', btns[m] === closest);
        }
        /* ENTRY CONFIRMATION (Han 2026-11-26, directive 1): the
           centred row IS the selection, so the mark follows it -
           a centred bundle city becomes the mark, a centred
           bundle-less city clears it. The tracker does NOT
           cancel a running zoom: monolith's own delegation scroll
           (selectCity centres its hidden reel button, which
           scrolls this list to the top) would read as a centre
           change and kill the zoom it just started. Cancelling
           is therefore keyed to the player's own moves - the
           arrow keys, row/pin clicks, and the wheel/touch
           listeners registered beside this tracker. */
        var prepPanelEl = document.getElementById('espil-cityprep-panel');
        var prepStanding = !!(prepPanelEl && prepPanelEl.getAttribute('aria-hidden') === 'false');
        if (closest && !zoomPhase && !prepStanding) {
          var centredName = closest.getAttribute('data-city');
          if (BUNDLE_CITIES[centredName]) { if (selectedBundleCity !== centredName) selectBundleCity(centredName); }
          else if (selectedBundleCity !== null) clearCitySelection();
        }
        /* I18N GUESTBTN PACKAGE (Han 2026-11-25 14:30, directive
           2): selection IS the centred row - DOM focus moves with
           it, so the focused row (and its visible focus box) and
           the centred row can never be two different rows. The
           morning's arrow rule is untouched: arrows still only
           scroll, and this tracker - driven by the scroll event,
           exactly as for wheel/touch - settles selection, facing
           and focus together. preventScroll keeps the focus move
           from fighting the snap. */
        if (closest && document.activeElement !== closest) {
          try { closest.focus({ preventScroll: true }); } catch (e) {}
        }
        /* item 5: the globe follows the centred city */
        if (closest) faceFlowCity(closest.getAttribute('data-city'));
      }
      flowCenterCity = updateFlowReelCenter;
      list.addEventListener('scroll', function () {
        if (!flowReelFrame) flowReelFrame = requestAnimationFrame(updateFlowReelCenter);
      }, { passive: true });
      /* ENTRY CONFIRMATION (Han 2026-11-26, directive 1): a wheel
         or touch scroll of the list during a confirmed zoom-in is
         the player moving the selection - it cancels the zoom
         (the scroll itself then proceeds exactly as normal).
         Programmatic scrolls (monolith's delegation centring)
         fire neither event, so the zoom it starts is safe. */
      list.addEventListener('wheel', function () { flowNoteUserScroll(); if (zoomPhase) cancelZoom(); }, { passive: true });
      list.addEventListener('touchmove', function () { flowNoteUserScroll(); if (zoomPhase) cancelZoom(); }, { passive: true });
      /* MOBILE ENTRY FIXES (correction 1): the rest of the
         player's own scroll gestures stamp the same intent - a
         touch from its start (the defence stands aside while
         the finger is down) through its end, and any press on
         the list (a row tap, a scrollbar drag). */
      list.addEventListener('touchstart', function () { flowTouchDown = true; flowNoteUserScroll(); }, { passive: true });
      list.addEventListener('touchend', function () { flowTouchDown = false; flowNoteUserScroll(); }, { passive: true });
      list.addEventListener('touchcancel', function () { flowTouchDown = false; flowNoteUserScroll(); }, { passive: true });
      list.addEventListener('pointerdown', function () { flowNoteUserScroll(); }, { passive: true });
      requestAnimationFrame(updateFlowReelCenter);
      setTimeout(updateFlowReelCenter, 350);
      /* LANDING PACKAGE (Han 2026-11-25, item 3): a bundle-less
         city path (e.g. /Seoul) serves this landing by rewrite and
         preselects its city - the moment the city step's layer
         stands, that city's preparation panel opens at its own
         address. Consumed once; the panel's Back returns to the
         city list as for any bundle-less pick. */
      if (pathCitySlug) {
        var pslug = pathCitySlug; pathCitySlug = '';
        for (var pi = 0; pi < cities.length; pi++) {
          if (!BUNDLE_CITIES[cities[pi].name] && citySlug(cities[pi].name) === pslug) { openPrep(cities[pi].name); break; }
        }
      }
    }, 300);
    /* pin picks at the city step: capture-phase, so monolith's
       own pin handler never runs here. A bundle city's pin is
       routed by the entry-confirmation law below, the same
       delegation as the list (Wave 0, 2026-11-19). A
       bundle-less city's pin is INERT (GLOBE PIN FORM, Han
       2026-11-27): its button is disabled, so a real click
       never dispatches; a click event that still arrives is
       consumed and answered with nothing. */
    document.addEventListener('click', function (e) {
      if (step !== 'city') return;
      var t = e.target;
      var pin = t && t.closest ? t.closest('.city-pin') : null;
      if (!pin) return;
      var name = (pin.getAttribute('aria-label') || '').split(',')[0].trim();
      if (!name) return;
      e.stopPropagation();
      e.preventDefault();
      if (BUNDLE_CITIES[name]) {
        /* ENTRY CONFIRMATION (Han 2026-11-26, directive 1): a
           bundle city's pin SELECTS it, exactly like its list
           row - monolith's native pin flow (which would open
           the retired dive popup) no longer runs at the city
           step. The corresponding list row takes the centred
           treatment so the mark reads in the list. A pin click
           on the already-marked city is the confirm; during a
           zoom-in, a pin click on another city cancels the zoom
           and selects that city instead. */
        if (zoomPhase) {
          if (name === zoomPhase.name) return;
          cancelZoom();
        } else if (selectedBundleCity === name) {
          confirmZoom(name);
          return;
        }
        faceFlowCity(name);
        var cityListEl = $('city-list');
        var btns = cityListEl ? cityListEl.querySelectorAll('.espil-city-btn') : [];
        for (var j = 0; j < btns.length; j++) {
          var on = btns[j].getAttribute('data-city') === name;
          btns[j].classList.toggle('is-centered', on);
          if (on && btns[j].scrollIntoView) { try { btns[j].scrollIntoView({ block: 'center' }); } catch (err) {} }
        }
        flowAudio('tick');
        selectBundleCity(name);
        return;
      }
      /* GLOBE PIN FORM (Han 2026-11-27): a bundle-less pin
         pick is answered with NOTHING - no preparation panel,
         no selection change, no zoom spent. (Before this
         ruling the pick spent any zoom-in and opened the
         panel.) The preparation panel remains reachable from
         the city's own address via the path preselect in
         activateCityLayer, never from its pin. */
      return;
    }, true);
  }

  /* Guest completion of the login step: capture-phase at the
     document, registered after entry-flow's own guest listener
     above (which drops any stored session first, as before). The
     propagation stop keeps landing-auth's landing-page toast
     ('Guest entry is available at a city gate') from firing -
     under this flow the guest button IS the gate. On the game
     page this whole section never runs, so the in-entry guest
     path is untouched. */
  document.addEventListener('click', function (e) {
    if (step !== 'login') return;
    if (e.target && e.target.id === 'guest-enter') {
      e.stopPropagation();
      completeLogin();
    }
  }, true);

  /* Sign-in completion (post-S0): a session record appearing
     while the flow sits at the login step advances it to the
     menu - this is how a Google return or an email sign-in
     (startSession -> completeGate hides the modal) flows on.
     Two holds apply (Han 2026-11-10):
     - a sign-up NAME CLAIM pending or failed: social.js has
       already written the (held) session record, but the gate
       completes only when the claim resolves. The state is read
       through __espilAuthState().nameClaim, never guessed here.
     - loginHold (set by the menu's Back and by social.js's
       claim-abandon hook __espilFlowHoldLogin): the flow stays
       at the login/guest selection until the gate itself
       completes - the modal signal hides - on a live record. */
  function claimInFlight() {
    try {
      var st = window.__espilAuthState && window.__espilAuthState();
      return !!(st && (st.nameClaim === 'pending' || st.nameClaim === 'failed'));
    } catch (e) { return false; }
  }

  /* ---- First-step restructure (Han 2026-11-11) ----
     The login step presents THREE entries inside #signin-div -
     Login / Sign-up / Guest - and each choice swaps the same div's
     content in place (no card, no separate window):
       choice : the three entries only.
       login  : ID + password fields of the shared #auth-box (the
                name field and the SIGN UP action hidden) + the
                provider row (Google live; Apple/Facebook present
                with an honest in-list not-yet notice).
       signup : name (the shipped claim field) + email + password
                + the provider row; the claim hold / reserved /
                retry behaviour in social.js is untouched - only
                field visibility and labels are re-cut per step.
       guest  : a session-local name input + the Male/Female
                character choice, then the EXISTING #guest-enter
                path (session parking + step completion) is driven
                programmatically, so guest semantics stay identical.
       null   : a session already exists - the combined form shows
                exactly as before (the session block state).
     Back from login/signup/guest returns to the choice list. This
     state machine exists ONLY on the landing: the game page has
     no landing flow and presents the combined form as today. */
  var authDiv = document.getElementById('signin-div');
  function setLabelText(label, text) {
    if (!label) return;
    for (var i = 0; i < label.childNodes.length; i++) {
      var n = label.childNodes[i];
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) { n.nodeValue = text; return; }
    }
    label.insertBefore(document.createTextNode(text), label.firstChild);
  }
  /* NAME-ONLY ENTRY (Han 2026-11-24): the name step reuses the
     guest step's box in the same list grammar - name input +
     enter - with the gender/style sub-steps hidden (entrants wear
     the one neutral body; there is nothing to pick), the guest
     Back hidden (the name step is the root step), and the account
     line as a first-class row under the enter button. Returning
     entrants get their stored name prefilled. Prepared once.
     ENTRY FLOW V2 (Han 2026-11-24): the name step is retired -
     no state of presentAuthStep presents it anymore (the guest
     door is the auto-name entry in wireAuthSteps below), and
     the prefill is gone with it: the v2 guest path never reads
     espil_username. This prep survives only as the dormant
     body of the retired step. */
  /* ENTRY FLOW V2 (Han 2026-11-24, entry-v2/DESIGN.md 1): the
     first screen is exactly two doors. The choice box's three
     static rows are re-cut in place: the sign-up row leaves the
     first screen (sign-up lives inside the login door now, behind
     the form's switch), the guest row moves first and carries
     the door copy, and the login row carries its door copy.
     Prepared once; the rows' click wiring is in wireAuthSteps
     below. */
  var espilTwoDoorReady = false;
  function espilTwoDoorPrep() {
    if (espilTwoDoorReady) return;
    var goGuest = document.getElementById('auth-go-guest');
    var goLogin = document.getElementById('auth-go-login');
    var goSignup = document.getElementById('auth-go-signup');
    if (!goGuest || !goLogin) return;
    espilTwoDoorReady = true;
    if (goSignup) goSignup.style.display = 'none';
    /* I18N GUESTBTN PACKAGE: the door copy renders through the language
       dictionary (guestDoor / loginDoor) in the selected
       language - the hardcoded Korean overwrite is gone. */
    goGuest.textContent = efT('guestDoor');
    goLogin.textContent = efT('loginDoor');
    if (goGuest.parentNode) goGuest.parentNode.insertBefore(goGuest, goGuest.parentNode.firstChild);
    espilDoorWheelBuild(goGuest, goLogin);
  }
  /* LOGIN WHEEL (Han 2026-12-19, voice call): the two doors move
     into a reel built exactly like the city list's - the flow
     reel construction (.espil-flow-reel: 165px window, snap,
     fade mask, pan-y) that the menu already uses - and the doors
     become its rows (.espil-flow-item, so the flow's centre
     tracker, spin and centring helpers take them unchanged).
     The reel's parent is #auth-choice itself: presentAuthStep
     keeps the box's aria-hidden in step with its hidden flag,
     which is the visibility signal the tracker and the spin
     already read on a flow view. The sign-up row stays outside
     the reel, hidden, exactly as entry-v2 left it. */
  var espilDoorReel = null;
  function espilDoorWheelBuild(goGuest, goLogin) {
    var choiceBox = document.getElementById('auth-choice');
    if (!choiceBox || espilDoorReel) return;
    var reel = document.createElement('div');
    reel.className = 'espil-flow-reel espil-door-reel';
    reel.setAttribute('aria-label', 'Entry choice. Scroll the reel and choose the centered entry.');
    goGuest.classList.add('espil-flow-item');
    goLogin.classList.add('espil-flow-item');
    choiceBox.appendChild(reel);
    reel.appendChild(goGuest);
    reel.appendChild(goLogin);
    espilDoorReel = reel;
    /* The flow reel's own wiring, mirrored from buildUI's loop:
       the scroll centre tracker, the grab that ends a running
       spin, and the rested-hover centring. */
    reel.addEventListener('scroll', function () {
      if (!reel._fvFrame) reel._fvFrame = requestAnimationFrame(function () { updateFlowViewReelCenter(reel); });
    }, { passive: true });
    reel.addEventListener('wheel', function () { cancelFlowReelSpin(reel); }, { passive: true });
    reel.addEventListener('touchstart', function () { cancelFlowReelSpin(reel); }, { passive: true });
    reel.addEventListener('pointerdown', function () { cancelFlowReelSpin(reel); }, { passive: true });
    var doorHoverTimer = 0, doorHoverUntil = 0;
    reel.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      if (reel._fvSpin) return;
      var row = e.target && e.target.closest ? e.target.closest('.espil-flow-item') : null;
      if (!row || row.parentNode !== reel) return;
      if (Date.now() < doorHoverUntil) return;
      if (doorHoverTimer) clearTimeout(doorHoverTimer);
      doorHoverTimer = setTimeout(function () {
        doorHoverTimer = 0;
        if (reel._fvSpin) return;
        if (Date.now() < (reel._fvKeyUntil || 0)) return;
        if (!row.matches(':hover')) return;
        centreFlowReelRow(row, false);
        doorHoverUntil = Date.now() + 300;
      }, 120);
    }, { passive: true });
    /* The city-list click law: a click on a row that is NOT the
       centred row only centres it (the city list's first click);
       the click that lands on the centred row runs the door's
       own action, untouched (the guest door's entry, the login
       door's form). Capture phase, so a centring click never
       reaches the doors' own listeners. */
    reel.addEventListener('click', function (e) {
      var row = e.target && e.target.closest ? e.target.closest('.espil-flow-item') : null;
      if (!row || row.parentNode !== reel) return;
      if (row.classList.contains('is-centered')) return;
      e.stopPropagation();
      e.preventDefault();
      centreFlowReelRow(row, true);
    }, true);
  }
  /* The prep above runs once; the labels re-render on every
     choice presentation so a language switch is honoured. */
  function espilDoorLabels() {
    var goGuest = document.getElementById('auth-go-guest');
    var goLogin = document.getElementById('auth-go-login');
    if (goGuest) goGuest.textContent = efT('guestDoor');
    if (goLogin) goLogin.textContent = efT('loginDoor');
  }

  var espilNameStepReady = false;
  function espilNameStepPrep() {
    if (espilNameStepReady) return;
    espilNameStepReady = true;
    var gMale = document.getElementById('guest-char-male');
    var gFemale = document.getElementById('guest-char-female');
    var row = gMale && gMale.parentNode ? gMale.parentNode : (gFemale ? gFemale.parentNode : null);
    if (row) row.style.display = 'none';
    var s1 = document.getElementById('guest-style-1');
    var sRow = s1 ? s1.parentNode : null;
    if (sRow) sRow.style.display = 'none';
    var gBack = document.getElementById('guest-back');
    if (gBack) gBack.style.display = 'none';
    var gGo = document.getElementById('guest-go');
    if (gGo) gGo.textContent = efT('nameEnter');
    var guestBox = document.getElementById('auth-gueststep');
    if (guestBox && gGo && !document.getElementById('auth-name-account')) {
      var acct = document.createElement('button');
      acct.type = 'button';
      acct.id = 'auth-name-account';
      acct.className = 'city-name';
      acct.textContent = efT('nameAccount');
      acct.addEventListener('click', function () { presentAuthStep('login'); });
      if (gGo.nextSibling) guestBox.insertBefore(acct, gGo.nextSibling);
      else guestBox.appendChild(acct);
    }
  }
  function presentAuthStep(name) {
    if (!authDiv) return;
    if (name === 'guest') name = 'name'; /* legacy alias: the guest step IS the name step now */
    var choiceBox = document.getElementById('auth-choice');
    var guestBox = document.getElementById('auth-gueststep');
    var authBox = document.getElementById('auth-box');
    var toBack = document.getElementById('auth-toback');
    var guestEnter = document.getElementById('guest-enter');
    var formMode = (name === 'login' || name === 'signup');
    var formShown = formMode || name === null;
    if (choiceBox) { choiceBox.hidden = name !== 'choice'; choiceBox.setAttribute('aria-hidden', name === 'choice' ? 'false' : 'true'); }
    if (guestBox) guestBox.hidden = name !== 'name';
    if (toBack) toBack.hidden = !formMode;
    if (authBox) authBox.style.display = formShown ? '' : 'none';
    if (guestEnter) guestEnter.style.display = name === null ? '' : 'none';
    var dividers = authDiv.querySelectorAll('.modal-divider');
    for (var d = 0; d < dividers.length; d++) {
      var isGuestDiv = dividers[d].classList.contains('div-guest');
      dividers[d].style.display = (formShown && !(formMode && isGuestDiv)) ? '' : 'none';
    }
    var provRow = authDiv.querySelector('.provider-social-row');
    if (provRow) provRow.style.display = formShown ? '' : 'none';
    var provNote = authDiv.querySelector('.provider-note');
    if (provNote) provNote.style.display = formShown ? '' : 'none';
    authDiv.setAttribute('data-authstep', name || '');
    authDiv.setAttribute('data-authmode', formMode ? name : '');
    /* Fix batch 8 item 2 (Han 2026-11-14) put the choice list's
       FIRST row in the .is-centered enlargement on every
       presentation - written when Login was first. Entry-v2 moved
       the GUEST row first, so the enlargement landed on the guest
       door and read as an oversized button (measured: its text at
       1.76x the login door's). I18N GUESTBTN PACKAGE (Han
       2026-11-25 14:30, directive 1b shape B): the choice step no
       longer applies .is-centered at all - the two doors are a
       matched pair of 48px list-form rows (pair.css), the guest
       door keeping colour emphasis only. */
    if (name === 'choice') {
      espilTwoDoorPrep(); espilDoorLabels();
      /* LOGIN WHEEL (Han 2026-12-19): the shape-B centre-stripping
         that stood here (the choice step applying no .is-centered
         at all) is superseded - the doors are a wheel now, and a
         presentation spins the reel to its rest row like the
         flow views' presentations do. */
      if (espilDoorReel) spinFlowReel(espilDoorReel);
    }
    if (formMode) {
      var nameLabel = document.getElementById('auth-name-label');
      var nameInput = document.getElementById('auth-name');
      var idLabel = document.getElementById('auth-id-label');
      var idInput = document.getElementById('auth-id');
      var signinBtn = document.getElementById('auth-signin');
      var signupBtn = document.getElementById('auth-signup');
      var guestNote = authBox ? authBox.querySelector('.auth-guestonly-note') : null;
      var isLogin = name === 'login';
      if (nameLabel) nameLabel.style.display = isLogin ? 'none' : '';
      if (nameInput) nameInput.style.display = isLogin ? 'none' : '';
      setLabelText(idLabel, isLogin ? 'ID' : 'EMAIL');
      if (idInput) {
        idInput.placeholder = isLogin ? 'Email or account name' : 'you@example.com';
        idInput.setAttribute('autocomplete', isLogin ? 'username' : 'email');
      }
      if (signinBtn) signinBtn.style.display = isLogin ? '' : 'none';
      if (signupBtn) signupBtn.style.display = isLogin ? 'none' : '';
      if (guestNote) guestNote.style.display = isLogin ? 'none' : '';
      var provBtns = authDiv.querySelectorAll('.provider-logo');
      for (var p = 0; p < provBtns.length; p++) {
        var pn = (provBtns[p].getAttribute('data-provider') || '').toLowerCase();
        if (pn === 'apple' || pn === 'facebook') provBtns[p].disabled = false;
      }
      var focusEl = isLogin ? idInput : nameInput;
      if (focusEl) { try { focusEl.focus({ preventScroll: true }); } catch (e) {} }
      /* ENTRY FLOW V2 (Han 2026-11-24, entry-v2/DESIGN.md 1):
         sign-up lives inside the login door - this switch is the
         way across: in the login state it offers 회원가입, in the
         sign-up state 로그인. It only re-cuts the presentation
         through presentAuthStep; social.js's submit wiring, the
         post-register name claim and its hold are untouched. */
      var modeSwitch = document.getElementById('auth-mode-switch');
      if (!modeSwitch && authBox) {
        modeSwitch = document.createElement('button');
        modeSwitch.type = 'button';
        modeSwitch.id = 'auth-mode-switch';
        modeSwitch.className = 'city-name';
        modeSwitch.style.minHeight = '48px';
        modeSwitch.addEventListener('click', function () {
          var cur = authDiv ? authDiv.getAttribute('data-authmode') : '';
          presentAuthStep(cur === 'login' ? 'signup' : 'login');
        });
        authBox.appendChild(modeSwitch);
      }
      if (modeSwitch) {
        modeSwitch.style.display = '';
        /* I18N GUESTBTN PACKAGE: the switch offers the OTHER mode
           through the dictionary's signUp / signIn keys. */
        modeSwitch.textContent = isLogin ? efT('signUp') : efT('signIn');
      }
    }
    if (!formMode) {
      var msOff = document.getElementById('auth-mode-switch');
      if (msOff) msOff.style.display = 'none';
    }
    if (name === 'name') {
      espilNameStepPrep();
      var gName = document.getElementById('guest-name');
      if (gName) { try { gName.focus({ preventScroll: true }); } catch (e) {} }
    }
  }
  (function wireAuthSteps() {
    if (!authDiv) return;
    var goLogin = document.getElementById('auth-go-login');
    var goSignup = document.getElementById('auth-go-signup');
    var goGuest = document.getElementById('auth-go-guest');
    if (goLogin) goLogin.addEventListener('click', function () { presentAuthStep('login'); });
    if (goSignup) goSignup.addEventListener('click', function () { presentAuthStep('signup'); });
    if (goGuest) goGuest.addEventListener('click', function () {
      /* ENTRY FLOW V2 (Han 2026-11-24, entry-v2/DESIGN.md 2): the
         guest row IS the guest door - one tap, no step after it.
         The auto-name entry below rolls a name, checks it
         silently, writes the entrant records and drives the
         existing #guest-enter path onto the menu. */
      espilGuestDoorEnter();
    });
    var toBack = document.getElementById('auth-toback');
    if (toBack) toBack.addEventListener('click', function () { presentAuthStep('choice'); });
    var guestBack = document.getElementById('guest-back');
    if (guestBack) guestBack.addEventListener('click', function () { presentAuthStep('choice'); });
    /* The name-claim Back (#auth-back, social.js's abandon control)
       also returns the presentation to the two-door choice; its
       claim semantics stay with social.js's own listener. */
    var claimBack = document.getElementById('auth-back');
    if (claimBack) claimBack.addEventListener('click', function () { presentAuthStep('choice'); });
    /* Apple / Facebook have no backend yet: on the landing the
       items are selectable and answer with an honest notice in the
       form's message line (the Google 503 pattern) instead of a
       fake flow; Google's real flow stays with landing-auth.js. */
    authDiv.addEventListener('click', function (ev) {
      var b = (ev.target && ev.target.closest) ? ev.target.closest('.provider-logo') : null;
      if (!b) return;
      var pn = (b.getAttribute('data-provider') || '').toLowerCase();
      if (pn === 'apple' || pn === 'facebook') {
        ev.preventDefault();
        ev.stopPropagation();
        var msg = document.getElementById('auth-msg');
        if (msg) msg.textContent = (pn === 'apple' ? 'Apple' : 'Facebook') + ' sign-in is not available yet.';
      }
    }, true);
    /* Returning guest fast path (Han 2026-11-17): RETIRED by
       ENTRY FLOW V2 (Han 2026-11-24, entry-v2/DESIGN.md 7).
       Guests are always refreshed - there is no returning-guest
       identity to fast-path. The function that re-issued the
       named stamp from espil_username is gone; every guest
       entry goes through the auto-name door below. */
    /* Guest step: name (session-local only) + character choice.
       The reserved list mirrors the Worker's account-name rule as
       a display sanity; nothing here writes to any account store. */
    var guestGender = 'male';
    var gMale = document.getElementById('guest-char-male');
    var gFemale = document.getElementById('guest-char-female');
    function setGuestGender(g) {
      guestGender = g;
      if (gMale) { gMale.classList.toggle('is-on', g === 'male'); gMale.setAttribute('aria-pressed', g === 'male' ? 'true' : 'false'); }
      if (gFemale) { gFemale.classList.toggle('is-on', g === 'female'); gFemale.setAttribute('aria-pressed', g === 'female' ? 'true' : 'false'); }
    }
    if (gMale) gMale.addEventListener('click', function () { setGuestGender('male'); });
    if (gFemale) gFemale.addEventListener('click', function () { setGuestGender('female'); });
    /* Body style (Han 2026-11-16: guest character selection):
       the guest picks one of the Chibi pack's four styles for
       their gender. The saved choice (espil_character.bodyChoice,
       device-local - guests have no server record) pre-selects
       for a returning guest; a first-time guest starts at
       Style 1. guestGo writes the pick into the same record the
       gender rides, and the in-game gate offers the same choice
       again on every entry. */
    var guestStyle = 1;
    try {
      var savedRec = JSON.parse(localStorage.getItem('espil_character') || 'null');
      if (savedRec && /^style[1-4]$/.test(savedRec.bodyChoice || '')) guestStyle = +savedRec.bodyChoice.slice(-1);
    } catch (e) {}
    var gStyleBtns = [1, 2, 3, 4].map(function (n) { return document.getElementById('guest-style-' + n); });
    function setGuestStyle(n) {
      guestStyle = n;
      gStyleBtns.forEach(function (b, i) {
        if (!b) return;
        var on = (i + 1 === n);
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    gStyleBtns.forEach(function (b, i) { if (b) b.addEventListener('click', function () { setGuestStyle(i + 1); }); });
    setGuestStyle(guestStyle);
    /* ENTRY FLOW V2 - THE GUEST DOOR (Han 2026-11-24,
       entry-v2/DESIGN.md 2+3): one tap on the guest door and
       the guest is in the flow. There is no name form, no
       typing and no error a guest can ever see: the client
       rolls a name from the shared pools (the __espilEntryV2Name
       block near the end of this file), asks the shipped
       availability endpoint about it silently (design 3.2
       layer 1), falls back to a numeric suffix if the loop
       exhausts (layer 2), writes the P1 entrant records, and
       drives the existing #guest-enter path onto the menu.
       The CityRoom join backstop (layer 3) is read by the game
       page's name-once pass as a silent re-roll signal - see
       that block.

       ALWAYS REFRESHED (design 3.3 + 7): the name is rolled
       fresh on EVERY guest entry and is written to no
       persistent store. The guest path neither reads nor
       writes espil_username - a stale value from an older
       build is removed here so no downstream fallback (the
       presence join's stored-name fallback above all) can
       resurrect a previous guest's identity - and the retired
       espil_guest_named_v1 stamp is removed, never written.
       The one carry across the dive is the tab-session
       handoff (sessionStorage espil_entry_v2_guest_name):
       the game page's name-once pass reads it once, fills the
       character gate's name input with it and removes it. It
       is how the rolled name reaches the join, not a record:
       it dies with the tab and is re-rolled at the next entry
       regardless. CHAR2D SWITCH PACKAGE (Han 2026-12-12): the
       door no longer writes espil_character at all - the P1-era
       fixed write ({gender 'male', bodyChoice 'neutral'}) made
       every first-time guest read as already set up, so the
       character creation step never presented. The record is
       now written only by a real character decision (the
       creation window's Create, or the basic gate's confirm);
       a returning guest's saved record is left exactly as it
       stands, and the gate's own completeness rule decides
       whether anything is asked. */
    function espilAutoName() {
      if (typeof window.__espilEntryV2RollName === 'function') return window.__espilEntryV2RollName();
      return 'QuietVillage'; /* pool-shaped fallback (ADJ[0] + NOUN[0]); the shared roller is defined later in this file and always lands before any tap */
    }
    /* The availability courtesy layer: the shipped endpoint
       (GET /auth/name/available), asked exactly as the retired
       name step asked it - fail OPEN on any network trouble,
       because the CityRoom join re-checks both rules for
       session-less sockets. cb(true) = the name may be worn. */
    function espilNameAvailable(name, cb) {
      if (typeof window.__espilEntryV2NameAvailable === 'function') { window.__espilEntryV2NameAvailable(name, cb); return; }
      try {
        var apiBase = (typeof window.__espilAuthApiBase === 'string' && window.__espilAuthApiBase) || 'https://api.espil.online';
        var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var to = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 2500) : 0;
        fetch(apiBase + '/auth/name/available?name=' + encodeURIComponent(name), ctl ? { signal: ctl.signal } : {})
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (to) clearTimeout(to);
            cb(!(j && j.available === false));
          })
          .catch(function () { if (to) clearTimeout(to); cb(true); });
      } catch (e) { cb(true); }
    }
    var guestDoorInFlight = false;
    function espilGuestDoorEnter() {
      if (guestDoorInFlight) return;
      guestDoorInFlight = true;
      /* Fresh entry, fresh identity: the legacy name key and
         the retired stamp leave before anything rolls, so no
         stale guest identity can be read by any path. */
      try { localStorage.removeItem('espil_username'); } catch (e) {}
      try { sessionStorage.removeItem('espil_guest_named_v1'); } catch (e) {}
      var proceed = function (name) {
        guestDoorInFlight = false;
        try { sessionStorage.setItem('espil_entry_v2_guest_name', name); } catch (e) {}
        /* No espil_character write here (switch package, see the
           header above): creation presents at the gate for a
           first-time guest, and a returning guest auto-confirms
           on the record they already have. */
        var ge = document.getElementById('guest-enter');
        if (ge) ge.click();
      };
      var tries = 0;
      var attempt = function () {
        tries++;
        var cand = espilAutoName();
        espilNameAvailable(cand, function (ok) {
          if (ok) { proceed(cand); return; }
          if (tries < 5) { attempt(); return; }
          /* Suffix fallback (design 3.2 layer 2): the loop
             exhausted its bound - the candidate gains a 3-digit
             suffix, still inside the 16-char cap, and is checked
             once more. If that somehow exhausts too, the suffix
             loops again, as the design rules. */
          var suffixed = function () {
            var suffix = String(100 + Math.floor(Math.random() * 900));
            var cand2 = (cand + suffix).slice(0, 16);
            espilNameAvailable(cand2, function (ok2) {
              if (ok2) { proceed(cand2); return; }
              suffixed();
            });
          };
          suffixed();
        });
      };
      attempt();
    }
    /* The retired name step's own controls carry no behaviour
       in v2 - its box is never presented. Its go button is wired
       to the same door, so no stray path can resurrect the
       form's semantics. */
    var guestGoBtn = document.getElementById('guest-go');
    if (guestGoBtn) guestGoBtn.addEventListener('click', function () { espilGuestDoorEnter(); });
  })();
  setInterval(function () {
    if (step !== 'login') return;
    if (claimInFlight()) return;
    if (loginHold) {
      var m = $('signin-modal');
      if (m && m.getAttribute('aria-hidden') === 'true' && sessionRecord()) {
        loginHold = false;
        completeLogin();
      }
      return;
    }
    if (sessionRecord()) completeLogin();
  }, 500);

  /* Order guard (Han 2026-11-10: mode selection comes BEFORE
     city selection): until the flow reaches the city step,
     monolith's native reel keys (Enter / ArrowUp / ArrowDown)
     must not step or select a city - during the intro slide-up
     window and at the menu step the reel is hidden, but the
     keys would otherwise still drive it. Keys that belong to
     the intro, to a form control, to the sign-in div or to
     this flow's own panels pass through untouched. */
  document.addEventListener('keydown', function (e) {
    if (step === 'city' || step === 'done') return;
    if (e.key !== 'Enter' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    if (window.__espilIntroActive) return;
    var t = e.target;
    if (t) {
      var tag = t.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      /* ENTRY FLOW V2 (keyboard amendment): at the menu step a
         key on a menu row must activate that row ONLY - the pass
         below would also hand it to monolith's reel keys, whose
         Enter opens the retired city info popup over the flow.
         Stop the propagation but keep the default action, so the
         focused row still activates natively. */
      if (step === 'menu' && t.closest && t.closest('#espil-mainmenu')) {
        e.stopPropagation();
        return;
      }
      if (t.closest && (t.closest('#signin-div') || t.closest('#espil-mainmenu') ||
          t.closest('#espil-about-panel') ||
          t.closest('#espil-cityprep-panel'))) return;
    }
    e.stopPropagation();
    e.preventDefault();
  }, true);

  /* Same order guard for the mouse: a click on the globe canvas
     before the city step can raycast-select a city (monolith
     flies the camera and the city info panel follows) - swallow
     canvas clicks until the city step. Orbit dragging is driven
     by pointer movement, not by the click event, so the start
     presentation's globe stays orbitable.
     ENTRY FLOW V2 (design 5): the swallow now covers the city
     step too - the raycast path ends at the city info panel,
     which is the retired dive popup; at the city step cities
     are picked by list row or pin only, and the enter button
     dives. Orbit dragging is unaffected (pointer movement, not
     the click event), exactly as before. */
  document.addEventListener('click', function (e) {
    if (step === 'done') return;
    if (window.__espilIntroActive) return;
    var t = e.target;
    if (t && t.tagName === 'CANVAS') e.stopPropagation();
  }, true);

  /* ENTRY FLOW V2 (keyboard amendment): while the bundle-less
     preparation panel stands at the city step, an Enter belongs
     to the panel's focused Back row alone - monolith's reel keys
     would otherwise also spend it on the retired city info
     popup. Stop the propagation only; the Back row still
     activates by its native default action. */
  document.addEventListener('keydown', function (e) {
    if (step !== 'city' || e.key !== 'Enter') return;
    if (window.__espilIntroActive) return;
    var prep = document.getElementById('espil-cityprep-panel');
    if (prep && prep.getAttribute('aria-hidden') === 'false') e.stopPropagation();
  }, true);

  /* ENTRY CONFIRMATION (Han 2026-11-26, directive 1): the
     physical Enter key at the city step confirms the MARKED
     city - it starts the zoom-in (confirmZoom). Selection alone
     (arrows, scrolling, a first click) never enters. Guards
     follow the pre-landing handler's shape: a form control
     keeps its Enter, and while the preparation panel stands
     the mark is cleared so there is nothing to confirm. The
     handler's preventDefault keeps the focused row's native
     button activation from spending the same press twice
     (one confirm, not two). The capture phase + stop keep
     monolith's landing Enter (selectCity on its centred
     marker) from spending the same press on the old path. */
  document.addEventListener('keydown', function (e) {
    if (step !== 'city' || !selectedBundleCity || zoomPhase) return;
    if (e.key !== 'Enter') return;
    if (window.__espilIntroActive) return;
    var t = e.target;
    if (t) {
      var tag = t.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    }
    e.preventDefault();
    e.stopPropagation();
    confirmZoom(selectedBundleCity);
  }, true);

  /* ENTRY CONFIRMATION: Escape during the zoom-in cancels it
     (the surface's standing idiom - "Enter confirms, ESC
     exits"). Inert at every other moment: the prep panel and
     the panels above own their Escapes exactly as before. */
  document.addEventListener('keydown', function (e) {
    if (step !== 'city' || !zoomPhase) return;
    if (e.key !== 'Escape') return;
    if (window.__espilIntroActive) return;
    e.preventDefault();
    e.stopPropagation();
    e.__espilEscBacked = true; /* ESC = BACK: mark the press spent - the handler below shares this node and must not spend it twice */
    cancelZoom();
  }, true);

  /* ESC = BACK (Han 2026-11-26, item 3): one press backs
     exactly one flow step, and the flow's own Back rows are
     the map - the auth form's Back returns to the doors, the
     panels' Back rows return to the menu, the menu's Back
     row returns to the login step, the prep panel's Back
     returns to city selection, the city step's Back returns
     to the menu. Same capture + stop idiom as the zoom
     handler above, so a claimed press never reaches the
     landing handlers under this flow. The zoom phase itself
     stays with the handler above. Defers, unclaimed, when a
     surface above the flow owns the press: the notice panel,
     a pending login gate, or - outside the login step - the
     presented sign-in modal (landing-auth unwinds those, one
     layer each). At the first surface (the doors) the press
     is consumed and does nothing, so repeated presses come
     to rest there instead of closing the doors away. */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.repeat) return;
    if (window.__espilIntroActive) return;
    if (e.__espilEscBacked) return; /* the zoom handler above already spent this press */
    if (step !== 'login' && step !== 'menu' && step !== 'city') return;
    if (window.__espilNoticeOpen) return;
    if (typeof window.__espilLoginGatePending === 'function' && window.__espilLoginGatePending()) return;
    if (step === 'login') {
      var as = authDiv ? authDiv.getAttribute('data-authstep') : '';
      e.preventDefault();
      e.stopPropagation();
      if (as === 'login' || as === 'signup') presentAuthStep('choice');
      return;
    }
    var modal = $('signin-modal');
    if (modal && modal.getAttribute('aria-hidden') === 'false') return;
    e.preventDefault();
    e.stopPropagation();
    if (step === 'menu') {
      var about = $('espil-about-panel');
      if (about && about.getAttribute('aria-hidden') === 'false') { presentFlowView($('espil-mainmenu')); return; }
      backToLogin();
      return;
    }
    /* step === 'city', zoom phase already claimed above */
    var prep = $('espil-cityprep-panel');
    if (prep && prep.getAttribute('aria-hidden') === 'false') { closePrep(); return; }
    backToMenu();
  }, true);


  /* All cities OPEN from first presentation (Han 2026-11-10:
     every city is open - the selection must not LOOK locked
     either). Monolith builds its globe pins once and marks every
     city outside its selectable set disabled + is-inactive
     (pair.css greys them to 45% opacity). The city layer above
     used to strip that only when the city step began, so the
     login form and the mode menu sat in front of a globe whose
     cities all read as closed. Strip the locked state from BOOT
     instead, and keep it stripped: the poll runs until the pins
     exist, and the observer re-strips if the locked state is
     ever re-applied (monolith applies it once, at pin build;
     nothing re-applies it per frame - the observer is the belt
     on those braces). stripPinLocks mutates only when a lock is
     actually present, so the observer cannot loop on its own
     corrections. */
  /* GLOBE PIN FORM (Han 2026-11-26 correction 2 + the pin
     answer of 2026-11-27) SUPERSEDES the 2026-11-10 look-open
     order above for bundle-less cities: their pins keep the
     inactive form monolith built them with (is-inactive -
     pair.css greys them to 45% opacity - and disabled) and
     their clicks are inert: no preparation panel, no response
     at all. The strip therefore scopes to the bundle cities
     only (monolith never locks those; the strip remains as
     the belt for that set alone). A pin whose name is not in
     BUNDLE_CITIES is treated as bundle-less and never
     stripped. */
  function stripPinLocks() {
    var pins = document.querySelectorAll('#city-pins .city-pin');
    for (var i = 0; i < pins.length; i++) {
      var nm = (pins[i].getAttribute('aria-label') || '').split(',')[0].trim();
      if (!BUNDLE_CITIES[nm]) continue;
      if (pins[i].disabled) pins[i].disabled = false;
      if (pins[i].classList.contains('is-inactive')) pins[i].classList.remove('is-inactive');
    }
    return pins.length;
  }
  var pinWatchTries = 0;
  var pinWatchTimer = setInterval(function () {
    pinWatchTries++;
    if (stripPinLocks() > 0 || pinWatchTries > 400) clearInterval(pinWatchTimer);
  }, 300);
  var pinLayerEl = $('city-pins');
  if (pinLayerEl && window.MutationObserver) {
    new MutationObserver(function () { stripPinLocks(); }).observe(pinLayerEl, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['class', 'disabled']
    });
  }

  /* The acting half of the same order: the pins now LOOK open
     from boot, but a pick must not ACT before the city step
     (login/guest -> mode menu -> city selection). Swallow every
     pin click until then, capture-phase like the canvas guard
     above, so monolith's own pin handler (centre the reel,
     select the city, start the approach) never runs early. At
     the city step this guard steps aside and the city layer's
     own capture handler routes the pick exactly as before
     (Vancouver native, every other city the prep panel). */
  document.addEventListener('click', function (e) {
    if (step === 'city' || step === 'done') return;
    var t = e.target;
    if (t && t.closest && t.closest('.city-pin')) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);

  /* probe/inspection hook */
  window.__espilLandingFlow = {
    step: function () { return step; },
    mode: function () { return chosenMode; },
    bundleCities: Object.keys(BUNDLE_CITIES)
  };

  /* ---------------- boot: the intro plays first, as today ------ */
  /* Order (Han 2026-11-10): the city-selection reel inside the
     text div is not presented before the mode menu. The div
     starts gate-hidden (the intro covers the first moments, as
     today), shows the login form at the login step (.auth-open
     overrides gate-hidden for the form alone), presents the
     flow's list at the menu step (.flow-open, the same readout
     carrying the menu instead of its city face), and returns to
     the city face only at the city step. */
  var csBoot = $('city-status');
  if (csBoot) csBoot.classList.add('gate-hidden');
  var bootTries = 0;
  var bootTimer = setInterval(function () {
    bootTries++;
    var introEl = document.getElementById('intro');
    var introActive = window.__espilIntroActive === true;
    if ((!introEl && !introActive) || bootTries > 400) {
      clearInterval(bootTimer);
      openLoginStep();
    }
  }, 300);
})();

/* __espilAuthOnce v1 - AUTH ONCE (Han 2026-11-11).
   Diagnosis of the second sign-in appearance: the game page's own
   entry sequence (monolith maybeShowEntrySub -> openLoginGate)
   presents the login gate UNCONDITIONALLY once the intro typing
   completes - it never checks whether the visitor already finished
   Login / Sign-up / Guest at the landing. The landing hands off
   through sessionStorage espil_pending_city, and the pair's head
   script marks that arrival with the espil-handoff class on <html>
   before any module loads. So: on the game page ONLY, and ONLY for
   a handoff arrival, the moment the gate presents while a gate is
   pending we complete it through the gate's own completion hook
   (the same call the form's success path makes). The completion
   runs in the MutationObserver microtask - before the presented
   frame can paint. A DIRECT arrival at the game page (no handoff
   mark) keeps the presented gate exactly as today, and the guest
   parking / session restore / logout semantics are untouched. */
(function () {
  'use strict';
  try {
    if (window.__ESPIL_GAME_PAGE !== true) return;
    if (!document.documentElement.classList.contains('espil-handoff')) return;
    var done = false;
    function passGate() {
      if (done) return true;
      try {
        if (typeof window.__espilLoginGatePending === 'function' && window.__espilLoginGatePending()
            && typeof window.__espilLoginGateDone === 'function') {
          window.__espilLoginGateDone();
          done = true;
          return true;
        }
      } catch (e) { console.error('[Espil] AUTH ONCE gate pass failed:', e); }
      return false;
    }
    function watch() {
      var modal = document.getElementById('signin-modal');
      if (!modal) return;
      if (modal.getAttribute('aria-hidden') === 'false') passGate();
      try {
        new MutationObserver(function () {
          if (modal.getAttribute('aria-hidden') === 'false') passGate();
        }).observe(modal, { attributes: true, attributeFilter: ['aria-hidden'] });
      } catch (e) {}
      /* Belt and braces: the gate hooks are defined by the game
         module, which can land after this observer; a bounded poll
         covers a presentation that predates their definition. */
      var ticks = 0;
      var iv = setInterval(function () {
        ticks++;
        if (done || ticks > 240) { clearInterval(iv); return; }
        if (modal.getAttribute('aria-hidden') === 'false') passGate();
      }, 500);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
    else watch();
  } catch (e) {}
})();

/* __espilEntryV2Name v1 - THE AUTO-NAME ROLLER (Han 2026-11-24,
   entry-v2/DESIGN.md 3.1). One shared roller + availability
   check for the landing's guest door and the game page's
   backstop re-roll (the name-once pass below). The grammar is
   an adjective + noun combination in the village's grain,
   from curated pools (40 adjectives x 59 nouns, measured in
   the shipped bytes): every combination is pronounceable and
   village-shaped by construction, and the reserved law holds
   BY CONSTRUCTION - no pool word is a reserved word (espil,
   lunaris, leo, admin, official, system, guest), no
   combination of pool words reduces to one, and no pool word
   carries a digit, so the digit-collapsed reserved variants
   cannot occur either. ENGLISH POOLS (Han 2026-11-25 17:27,
   superseding the Korean pools of the first ship): the pools
   are the same words in English, word for word in the same
   order, Titlecase-concatenated in the same bare draw - a
   guest's name is a name, not UI copy, so the pools are
   English for every guest whatever the UI language.
   Combinations run 6-14 characters, inside cleanName's
   16-char cap; the design's numeric-suffix fallback appends
   3 digits and slices at the cap, as shipped. Codes are never
   the primary form (design 3.1). */
(function () {
  'use strict';
  if (window.__espilEntryV2RollName) return;
  var ADJ = ['Quiet', 'Swift', 'Slow', 'Bright', 'Dark', 'Warm', 'Cool', 'Cozy', 'Clear', 'Cloudy', 'Light', 'Heavy', 'Small', 'Grand', 'Round', 'Square', 'Long', 'Short', 'Deep', 'Shallow', 'High', 'Low', 'Blue', 'Red', 'White', 'Yellow', 'Green', 'Violet', 'Pink', 'Silver', 'Golden', 'Dawn', 'Noon', 'Dusk', 'Night', 'Early', 'Late', 'Far', 'Near', 'Fresh'];
  var NOUN = ['Village', 'Cloud', 'Wind', 'River', 'Lake', 'Sea', 'Isle', 'Peak', 'Hill', 'Field', 'Forest', 'Tree', 'Flower', 'Leaf', 'Stone', 'Sand', 'Snow', 'Rain', 'Moon', 'Star', 'Sun', 'Sky', 'Glow', 'Road', 'Bridge', 'House', 'Window', 'Door', 'Boat', 'Train', 'Bike', 'Mailbox', 'Beacon', 'Market', 'School', 'Library', 'Park', 'Garden', 'Pond', 'Falls', 'Cave', 'Desert', 'Meadow', 'Marsh', 'Cliff', 'Harbor', 'Alley', 'Roof', 'Chimney', 'Well', 'Spring', 'Mill', 'Farm', 'Ranch', 'Nursery', 'Tower', 'Castle', 'Plaza', 'Melody'];
  window.__espilEntryV2RollName = function () {
    return ADJ[Math.floor(Math.random() * ADJ.length)] + NOUN[Math.floor(Math.random() * NOUN.length)];
  };
  /* The shipped availability endpoint (GET /auth/name/available),
     fail-open on any network trouble - the CityRoom join
     re-checks both rules for session-less sockets. cb(true) =
     the name may be worn. */
  window.__espilEntryV2NameAvailable = function (name, cb) {
    try {
      var apiBase = (typeof window.__espilAuthApiBase === 'string' && window.__espilAuthApiBase) || 'https://api.espil.online';
      var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var to = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 2500) : 0;
      fetch(apiBase + '/auth/name/available?name=' + encodeURIComponent(name), ctl ? { signal: ctl.signal } : {})
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (to) clearTimeout(to);
          cb(!(j && j.available === false));
        })
        .catch(function () { if (to) clearTimeout(to); cb(true); });
    } catch (e) { cb(true); }
  };
})();

/* __espilGuestNameOnce v2 - THE AUTO-NAME HANDOFF (Han
   2026-11-24, entry-v2/DESIGN.md 2+3; supersedes the v1
   name-stamp pass of fix batch 7 item 2). The landing's guest
   door rolls the name (no form, no typing) and carries it
   across the dive in this tab's sessionStorage under
   espil_entry_v2_guest_name - a handoff, not a record: this
   pass reads it once, fills the game page's #char-name input
   with it (its consumers - presence's join name above all -
   read the input first) and removes it, so the name is
   presented nowhere and asked nowhere. The retired
   espil_guest_named_v1 stamp is removed on sight, never read.
   The rolled name is also published as
   window.__espilEntryV2GuestName for this page's life: the
   auth module's adoption interval keys off it to keep
   espil_username untouched for v2 guests, and the session's
   current name - the in-place upgrade's claim candidate -
   stays readable from the same places it always was (the
   input, the roster).
   JOIN BACKSTOP, READ AS A RE-ROLL (design 3.2 layer 3): if
   the CityRoom join refuses the name (name_reserved /
   name_taken, close 1008 - the seconds-wide race between the
   door's pre-check and the join), presence retries on its
   own backoff and re-reads the input on every attempt. If
   this tab stands in the map and has still never joined
   after a generous window, the refusal is the likely cause:
   a fresh name is rolled into the input, silently (checked
   against the availability endpoint first, fail-open), so
   the next retry rejoins under it. Capped at 3 re-rolls; a
   tab that has joined is never renamed, and a slow network
   alone costs at most a pre-join name change nobody has
   seen yet.
   Signed-in arrivals (a server-marked session record) and
   direct game-page arrivals (no handoff mark, no handoff
   key) keep today's behaviour exactly. */
(function () {
  'use strict';
  try {
    if (window.__ESPIL_GAME_PAGE !== true) return;
    if (!document.documentElement.classList.contains('espil-handoff')) return;
    try { sessionStorage.removeItem('espil_guest_named_v1'); } catch (e) {}
    var named = '';
    try { named = (sessionStorage.getItem('espil_entry_v2_guest_name') || '').trim(); } catch (e) {}
    if (!named) return;
    var signedIn = false;
    try {
      var rec = JSON.parse(localStorage.getItem('espil_session_v1') || 'null');
      signedIn = !!(rec && rec.id && rec.server === true);
    } catch (e) {}
    if (signedIn) return;
    window.__espilEntryV2GuestName = named;
    function apply() {
      var inp = document.getElementById('char-name');
      if (!inp) return false;
      inp.value = named;
      inp.style.display = 'none';
      inp.setAttribute('data-espil-guest-named', '1');
      try { sessionStorage.removeItem('espil_entry_v2_guest_name'); } catch (e) {}
      return true;
    }
    if (!apply()) {
      var ticks = 0;
      var iv = setInterval(function () {
        ticks++;
        if (apply() || ticks > 40) clearInterval(iv);
      }, 250);
    }
    /* The pair markup is static, so the pass above normally lands
       before the gate opens; re-apply on the panel's own open in
       case anything re-shows the bare input. */
    var panel = document.getElementById('char-custom');
    if (panel) {
      try {
        new MutationObserver(function () {
          if (panel.getAttribute('aria-hidden') === 'false') apply();
        }).observe(panel, { attributes: true, attributeFilter: ['aria-hidden'] });
      } catch (e) {}
    }
    /* The backstop re-roll watch (see the header): ticks count
       only while the tab stands in the map, which is when a
       join can actually be in flight. */
    var rerolls = 0, watchTicks = 0;
    var watch = setInterval(function () {
      var joined = false;
      try {
        var st = window.__espilChatState && window.__espilChatState();
        joined = !!(st && st.joined);
      } catch (e) {}
      if (joined) { clearInterval(watch); return; }
      if (!document.body || !document.body.classList.contains('in-map')) { watchTicks = 0; return; }
      watchTicks++;
      if (watchTicks >= 30 && rerolls < 3) {
        watchTicks = 0;
        rerolls++;
        var fresh = null;
        try { fresh = window.__espilEntryV2RollName && window.__espilEntryV2RollName(); } catch (e) {}
        if (!fresh) return;
        var swap = function () {
          named = fresh;
          window.__espilEntryV2GuestName = fresh;
          var inp = document.getElementById('char-name');
          if (inp) inp.value = fresh;
        };
        if (typeof window.__espilEntryV2NameAvailable === 'function') {
          window.__espilEntryV2NameAvailable(fresh, function (ok) { if (ok) swap(); });
        } else swap();
      }
      if (watchTicks > 240 && rerolls >= 3) clearInterval(watch);
    }, 500);
  } catch (e) {}
})();

/* __espilGenderOnce v1 - GENDER NEVER ASKED TWICE (Han 2026-11-14,
   fix batch 8 item 3). The gender is decided at the login/guest
   step: the landing Guest step writes it into the saved character
   record (localStorage espil_character, the record the avatar
   build itself reads), and a signed-in player's saved look
   carries the same record. But the game page's character gate
   still PRESENTED the Male/Female cards on every entry - pre-
   selected is not enough; Han's order is that the question is
   not asked again. So: when a decision exists in the record, the
   gate's gender cards (.char-grid) are hidden and the panel is
   stamped data-espil-gender-decided; the gate's own confirm path
   keeps running untouched and builds from the record exactly as
   it does today. When NO decision exists anywhere - a first-ever
   signed-in account with no saved look - the cards present once,
   here at the gate, and confirming writes the record, so the
   question never comes back. This supersedes the batch-7 note
   that the cards "keep their landing pre-selection untouched":
   for decided paths there is no presentation at all now.
   Changing the choice later stays possible in the in-game
   customizer. Guest pin, session parking, the name-once fix and
   the avatar build's gender branch are untouched. */
(function () {
  'use strict';
  try {
    if (window.__ESPIL_GAME_PAGE !== true) return;
    var gender = '';
    try {
      var rec = JSON.parse(localStorage.getItem('espil_character') || 'null');
      if (rec && (rec.gender === 'male' || rec.gender === 'female')) gender = rec.gender;
    } catch (e) {}
    if (!gender) return; /* no decision anywhere: the gate asks, once */
    function apply() {
      var panel = document.getElementById('char-custom');
      if (!panel) return false;
      var grid = panel.querySelector('.char-grid');
      if (grid) grid.style.display = 'none';
      panel.setAttribute('data-espil-gender-decided', gender);
      return true;
    }
    if (!apply()) {
      var ticks = 0;
      var iv = setInterval(function () {
        ticks++;
        if (apply() || ticks > 40) clearInterval(iv);
      }, 250);
    }
    /* The pair markup is static, so the pass above lands before
       the gate opens; re-apply on the panel's own open in case
       anything re-shows the bare cards. */
    var panel = document.getElementById('char-custom');
    if (panel) {
      try {
        new MutationObserver(function () {
          if (panel.getAttribute('aria-hidden') === 'false') apply();
        }).observe(panel, { attributes: true, attributeFilter: ['aria-hidden'] });
      } catch (e) {}
    }
  } catch (e) {}
})();

/* __espilKbFit v1 - KEYBOARD FIT (Han 2026-11-14, fix batch 8
   item 1). On mobile, filling the landing guest-registration or
   login form raised the software keyboard over the form: the
   readout is anchored to the bottom of the LAYOUT viewport, and
   on the iOS model the keyboard does not shrink that viewport -
   it only shrinks the VISUAL viewport - so the bottom-anchored
   form stayed behind the keyboard (measured: password field at
   y 563-601 with the visible area ending at 470). This component
   tracks window.visualViewport: while the keyboard inset (layout
   height minus visual height) exceeds 80px it publishes the
   visual height and the inset as CSS variables and flags
   html.espil-kb-open; pair.css then lifts the readout clear of
   the keyboard and caps the form to the visual height, and the
   focused field is scrolled into the form's own visible band.
   Keyboard closed -> inset 0 -> the class and the lift vanish,
   so the resting layout is byte-identical to before. Desktop
   never engages (inset stays 0). */
(function () {
  'use strict';
  try {
    var vv = window.visualViewport;
    if (!vv) return;
    var root = document.documentElement;
    function focusedFormField() {
      var dv = document.getElementById('signin-div');
      var a = document.activeElement;
      if (dv && a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && dv.contains(a)) return a;
      return null;
    }
    function refit() {
      var a = focusedFormField();
      if (a) { try { a.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    }
    function update() {
      var inset = Math.max(0, Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0)));
      root.style.setProperty('--espil-vvh', Math.round(vv.height) + 'px');
      root.style.setProperty('--espil-kbinset', inset + 'px');
      var open = inset > 80;
      root.classList.toggle('espil-kb-open', open);
      if (open) refit();
    }
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    document.addEventListener('focusin', function (e) {
      var dv = document.getElementById('signin-div');
      if (dv && e.target && e.target.tagName === 'INPUT' && dv.contains(e.target)) {
        setTimeout(function () { update(); refit(); }, 60);
        setTimeout(refit, 350);
      }
    });
    update();
  } catch (e) {}
})();


/* __espilEntryV2Keys v1 - KEYBOARD-ONLY OPERABILITY (Han
   2026-11-24 20:47, entry-v2 amendment B - a HARD requirement):
   the whole entry flow completes with the keyboard alone, Enter
   + arrow keys sufficient. The pieces: (1) focus lands on the
   step's primary control at every step change (this pass watches
   the flow's step + visible view + auth sub-state and focuses
   accordingly - the doors' guest door, the form's first field,
   the menu's Play row, the city step's marked row); (2) arrow
   keys move within the doors, the menu/panel reels, and the
   CITY LIST - in the list an arrow moves the SELECTION itself
   (the same .sel marking a click makes, so the visible
   selection state and the focus ring travel together), and a
   bundle-less row reached by arrows opens its preparation
   panel exactly as a click does; (3) the enter button is a
   real button - focused, Enter and Space fire it natively
   (the flow's global Enter handler steps aside for it), and
   away from the button the physical Enter still dives the
   marked city (design 5 draft). The visible focus ring itself
   is drawn by the flow's own stylesheet (see the
   espil-landing-flow-css block). Nothing here changes any
   click behaviour. */
(function () {
  'use strict';
  try {
    function flowStep() {
      try { return window.__espilLandingFlow ? window.__espilLandingFlow.step() : null; } catch (e) { return null; }
    }
    function visibleViewId() {
      var views = document.querySelectorAll('.espil-flow-view');
      for (var i = 0; i < views.length; i++) {
        if (views[i].getAttribute('aria-hidden') === 'false') return views[i].id;
      }
      return null;
    }
    function authSub() {
      var box = document.getElementById('auth-box');
      if (box && box.offsetParent !== null && box.style.display !== 'none') return 'form';
      return 'choice';
    }
    function focusTarget() {
      var step = flowStep();
      /* Panels present over either the menu or the city step (the
         preparation panel opens from the city list): their row is
         the step's primary control while they stand. */
      var vv = visibleViewId();
      if (vv === 'espil-cityprep-panel') return document.getElementById('espil-cityprep-back');
      if (vv === 'espil-about-panel') return document.getElementById('espil-about-back');
      if (step === 'login') {
        if (authSub() === 'form') {
          var inputs = document.querySelectorAll('#auth-box input');
          for (var i = 0; i < inputs.length; i++) {
            if (inputs[i].offsetParent !== null && inputs[i].type !== 'hidden') return inputs[i];
          }
          var sw = document.getElementById('auth-mode-switch');
          if (sw) return sw;
        }
        return document.getElementById('auth-go-guest');
      }
      if (step === 'menu') {
        return document.getElementById('espil-menu-play');
      }
      if (step === 'city') {
        /* The list's visible selection state is the centred row
           (the treatment a click and the centre tracker share). */
        var cen = document.querySelector('#city-list .espil-city-btn.is-centered');
        if (cen) return cen;
        return document.querySelector('#city-list .espil-city-btn');
      }
      return null;
    }
    var lastSig = null;
    setInterval(function () {
      try {
        if (window.__espilIntroActive) return;
        var sig = flowStep() + '|' + visibleViewId() + '|' + (flowStep() === 'login' ? authSub() : '');
        if (sig === lastSig) return;
        var t = focusTarget();
        if (!t) return; /* the step's controls are still building (the city rows land async) - retry next tick */
        lastSig = sig;
        if (document.activeElement !== t) t.focus();
      } catch (e) {}
    }, 400);

    function formTarget(e) {
      var t = e.target;
      if (!t || !t.tagName) return false;
      return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT';
    }
    document.addEventListener('keydown', function (e) {
      try {
        if (window.__espilIntroActive) return;
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
        if (formTarget(e)) return;
        var step = flowStep();
        if (step === 'city') {
          var rows = Array.prototype.slice.call(document.querySelectorAll('#city-list .espil-city-btn'));
          if (!rows.length) return;
          var list = document.getElementById('city-list');
          if (!list) return;
          e.preventDefault();
          e.stopPropagation();
          /* LANDING PACKAGE (Han 2026-11-25, item 2a): arrows behave
             exactly like scrolling - the press scrolls the list by
             one row height and the list's own scroll event drives
             the centre tracker (updateFlowReelCenter), precisely
             the wheel/touch path. No click is fired: an arrow press
             can never mark a city, open a preparation panel or dive
             (item 2b makes a row click dive, so this scroll form is
             its precondition), and the globe's facing follows the
             centred row exactly as it does for a scroll. Home/End
             scroll to the list's ends.
             ENTRY CONFIRMATION (Han 2026-11-26, directive 1): the
             scroll form stands - arrows only ever SELECT. Two
             additions: a press during a confirmed zoom-in first
             CANCELS the zoom (moving the selection is the
             directive's cancel), and every press ticks - the
             selection-move feedback (stepCity's old idiom). */
          var ec = window.__espilEntryConfirm;
          if (ec && ec.cancel) ec.cancel();
          if (ec && ec.userScroll) ec.userScroll(); /* MOBILE ENTRY FIXES (correction 1): the arrow step below is the player's own scroll */
          /* CITY SCOPE REVISION (Han 2026-11-26): the step
             lands on the next ENTERABLE row, skipping inactive
             rows outright - the mark only ever rests on a city
             that can be entered, so an arrow press scrolls the
             list by as many rows as the skip takes (the scroll
             event then settles the centre tracker on that same
             row, exactly the wheel/touch path). Home/End step
             to the first/last enterable row. The scroll target
             is centred through scrollIntoView - the pin-pick
             path's own centring idiom in the flow above. */
          var active = rows.filter(function (r) { return !r.classList.contains('is-inactive'); });
          if (active.length) {
            var cen = list.querySelector('.espil-city-btn.is-centered');
            var idx = active.indexOf(cen);
            var target = null;
            if (e.key === 'Home') target = active[0];
            else if (e.key === 'End') target = active[active.length - 1];
            else if (idx < 0) target = active[0];
            else if (e.key === 'ArrowDown') target = active[Math.min(active.length - 1, idx + 1)];
            else if (e.key === 'ArrowUp') target = active[Math.max(0, idx - 1)];
            if (target && target.scrollIntoView) { try { target.scrollIntoView({ block: 'center' }); } catch (err) {} }
          }
          if (ec && ec.tick) ec.tick();
          return;
        }
        /* Doors + menu/panel reels: arrows move FOCUS among the
           container's visible buttons; Enter/Space activate. */
        var t = e.target;
        var container = null;
        if (t && t.closest) container = t.closest('#auth-choice') || t.closest('.espil-flow-view');
        if (!container) return;
        var btns = Array.prototype.slice.call(container.querySelectorAll('button')).filter(function (b) {
          return b.offsetParent !== null && b.style.display !== 'none';
        });
        if (btns.length < 2) return;
        var idx = btns.indexOf(t);
        if (idx < 0) return;
        var nidx;
        if (e.key === 'Home') nidx = 0;
        else if (e.key === 'End') nidx = btns.length - 1;
        else if (e.key === 'ArrowDown') nidx = Math.min(btns.length - 1, idx + 1);
        else nidx = Math.max(0, idx - 1);
        e.preventDefault();
        e.stopPropagation();
        btns[nidx].focus();
        /* REEL CENTERING CORRECTION (Han 2026-11-27): a
           selection move inside a flow reel centres the newly
           focused row - the city-list law (in the city branch
           above, the same press scrolls the list so the
           selected row sits at the centre). The flow pass
           exposes its centring as __espilFlowReelCentre; the
           fallback is this handler's own city idiom verbatim.
           Buttons outside a reel (the doors) keep the plain
           focus move. */
        var frow = btns[nidx];
        if (frow.closest && frow.closest('.espil-flow-reel')) {
          if (typeof window.__espilFlowReelCentre === 'function') window.__espilFlowReelCentre(frow);
          else { try { frow.scrollIntoView({ block: 'center' }); } catch (err2) {} }
        }
      } catch (err) {}
    }, true);
  } catch (e) {}
})();
