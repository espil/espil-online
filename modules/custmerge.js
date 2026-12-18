
/* __espilCustMerge v1 - the Character Customizer room's v3 creation
   window, merged into espil.online (Han 2026-10-30).

   The pair's character gate no longer shows its own basic panel
   first: gateCharacter() calls window.__espilCustMergeGate(), which
   opens the v3 customizer (customizer.html, layered 2D art from the
   customizer room) in a fullscreen iframe. Its Create button writes
   the espil character record itself (gender, name, look2 = the
   v0.2 JSON, a mapped pair look, and a rendered portrait) and posts
   espil-cust-done; this module then drives the pair's own confirm
   path (card click + #char-confirm) so the location pick and the
   loading sequence follow exactly as before, and restores the full
   record the customizer wrote (the pair confirm rewrites the record
   with only its own fields). The profile's Customize button routes
   to the same window with from=profile.
   Fallbacks stay honest: the overlay carries a button back to the
   pair's basic gender choice (gate) or the pair's own edit panel
   (profile) if the customizer cannot be used.
   The saved portrait feeds the two painted faces: the MMO status
   medallion (mmo_hud_module's paintFace prefers
   window.__espilPortraitImg) and the self-profile canvas (overdrawn
   here while it exists). The in-map 3D avatar remains the gender
   model, as the web avatar has always been. */
(function () {
  'use strict';
  /* Batch D2 (Han 2026-11-03) suspended this window (character
     choice was the pair's DEFAULT MALE / FEMALE cards only while
     the flag stood false). CHAR2D SWITCH PACKAGE (Han 2026-12-12,
     customizer first): the flag is TRUE again - the v3 window is
     the character creation / editor surface on the 2D basis. The
     gate decision below keeps the standing entry rules intact:
     the window opens only when a character decision is actually
     due (first setup, an incomplete record, or a held
     appearance-change ticket); a traveller who already HAS a
     character auto-confirms exactly as the pair's gate decides
     (the 2026-11-17 re-ask rule), and the designated account
     never meets the window at the gate. */
  var CUSTMERGE_ENABLED = true;
  function $(id) { return document.getElementById(id); }
  function readRec() { try { return JSON.parse(localStorage.getItem('espil_character') || 'null'); } catch (e) { return null; } }

  var st = document.createElement('style');
  st.textContent = [
    '#espil-custmerge{position:fixed;inset:0;z-index:500;background:#0d1512;display:none}',
    '#espil-custmerge.open{display:block}',
    '#espil-custmerge iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#79c7d8}',
    '#espil-custmerge-fallback{position:absolute;left:14px;top:14px;z-index:2;min-height:48px;padding:9px 20px;border-radius:999px;border:2px solid #d9b380;background:linear-gradient(180deg,#fffbf0,#fff3dc);color:#5a4020;font:700 13px Manrope,"Segoe UI",sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}'
  ].join('');
  document.head.appendChild(st);

  /* ---- portrait sync (medallion + profile painters read it) ----- */
  var lastPortrait = null;
  function syncPortrait() {
    var rec = readRec();
    var p = rec && rec.portrait ? rec.portrait : null;
    if (p === lastPortrait) return;
    lastPortrait = p;
    if (!p) { window.__espilPortraitImg = null; return; }
    var im = new Image();
    im.src = p;
    window.__espilPortraitImg = im;
  }
  syncPortrait();
  setInterval(syncPortrait, 1500);
  window.addEventListener('storage', syncPortrait);

  /* ---- self-profile face: paint the portrait over the canvas ---- */
  setInterval(function () {
    var img = window.__espilPortraitImg;
    if (!img || !img.complete || !img.naturalWidth) return;
    var cv = $('espil-profile-face');
    if (!cv || !cv.getContext) return;
    var c = cv.getContext('2d'); if (!c) return;
    c.save();
    c.beginPath(); c.arc(56, 56, 55, 0, Math.PI * 2); c.clip();
    var grd = c.createLinearGradient(0, 0, 0, 112);
    grd.addColorStop(0, '#d9edf0'); grd.addColorStop(1, '#faf3e0');
    c.fillStyle = grd; c.fillRect(0, 0, 112, 112);
    var sc = Math.max(112 / img.naturalWidth, 112 / img.naturalHeight);
    c.drawImage(img, (112 - img.naturalWidth * sc) / 2, (112 - img.naturalHeight * sc) / 2, img.naturalWidth * sc, img.naturalHeight * sc);
    c.restore();
  }, 800);

  /* ---- overlay --------------------------------------------------- */
  var overlay = null, frame = null, mode = null, doneHandled = false;
  var origOpenCustomizer = null;
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'espil-custmerge';
    var fb = document.createElement('button');
    fb.id = 'espil-custmerge-fallback';
    fb.type = 'button';
    overlay.appendChild(fb);
    frame = document.createElement('iframe');
    frame.id = 'espil-custmerge-frame';
    frame.setAttribute('title', 'Character customizer');
    overlay.appendChild(frame);
    document.body.appendChild(overlay);
    fb.addEventListener('click', function () {
      var m = mode;
      closeOverlay();
      if (m === 'gate') {
        gateFallbackOpen = true;
        var panel = $('char-custom');
        if (panel) panel.setAttribute('aria-hidden', 'false');
      } else if (m === 'profile' && origOpenCustomizer) {
        origOpenCustomizer();
      }
    });
    return overlay;
  }
  /* The record as it stood when this window opened (raw form
     + the {gender, look2} projection), and whether the signed-in
     user had already used their one-time setup at that moment.
     onCustDone composes the spend / server write from these -
     see its header. */
  var cmOpenRaw = null, cmOpenLook = null, cmOpenSetupDone = false;
  function openOverlay(m) {
    mode = m;
    doneHandled = false;
    cmEmbedSeen = false; cmCompletionRan = false;
    try { cmOpenRaw = localStorage.getItem('espil_character'); } catch (e) { cmOpenRaw = null; }
    cmOpenLook = cmSnapshotLook();
    var recAtOpen = readRec();
    cmOpenSetupDone = !!(recAtOpen && recAtOpen.setupDone === true);
    ensureOverlay();
    var fb = overlay.querySelector('#espil-custmerge-fallback');
    if (fb) fb.textContent = (m === 'gate') ? 'Continue with the default selection' : 'Close';
    frame.src = 'customizer.html?from=' + m;
    overlay.classList.add('open');
    return true;
  }
  function closeOverlay() {
    if (overlay) overlay.classList.remove('open');
    if (frame) { try { frame.removeAttribute('src'); frame.blur(); } catch (_) {} }
    /* Return keyboard focus to the page: without this the (now
       blank) iframe keeps focus after the gate and the arrow keys
       are dead until the user clicks the view (found by the rig,
       2026-11-02 - the tutorial probe walked 0.0 m). */
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (_) {}
    mode = null;
  }
  /* Han 2026-11-02: a character created in the customizer is
     registered to the account (espil_accounts_v1[id].character,
     written by the merge layer at Create). At the gate, the signed-in
     account's registered character becomes the working record, so on
     later sign-ins it loads as the default and pre-fills the
     customizer. Guests and accounts without a character keep the
     device record as-is. */
  function adoptAccountCharacter() {
    try {
      var ses = JSON.parse(localStorage.getItem('espil_session_v1') || 'null');
      if (!ses || !ses.id) return;
      var accs = JSON.parse(localStorage.getItem('espil_accounts_v1') || '{}');
      var acc = accs[ses.id] || accs[String(ses.id).toLowerCase()];
      if (!acc || !acc.character) return;
      var cur = null;
      try { cur = JSON.parse(localStorage.getItem('espil_character') || 'null'); } catch (e) {}
      if (cur && cur.look2 && JSON.stringify(cur.look2) === JSON.stringify(acc.character)) return;
      var rec = cur || {};
      rec.gender = acc.character.gender || rec.gender;
      rec.name = acc.character.name || rec.name;
      rec.look2 = acc.character;
      if (acc.look) rec.look = acc.look;
      if (acc.portrait) rec.portrait = acc.portrait;
      if (acc.bodyChoice) rec.bodyChoice = acc.bodyChoice; /* body selection (Han 2026-11-16) rides the adoption like the look; dormant while suspended */
      rec.ts = Date.now();
      localStorage.setItem('espil_character', JSON.stringify(rec));
    } catch (e) {}
  }
  /* ---- the switch package's gate decision (Han 2026-12-12) ----
     gateCharacter() calls __espilCustMergeGate FIRST, before the
     pair gate's own re-ask decision - so this function makes the
     same decision the gate would, and returns false (letting the
     pair's logic run) whenever no character decision is due:
     a designated account (its server mark is the character), a
     guest whose device record is complete, and a signed-in user
     whose one-time setup stands and who holds no change ticket
     all auto-confirm untouched. A signed-in arrival with NO
     local record also returns false here: the pair's
     adopt-then-decide read settles it, and if that presents the
     basic panel the rescue interval below swaps in this window,
     so a first setup still meets the window, never the cards.
     The completeness rule mirrors the pair gate's own
     (espilGateRecordComplete): gender + a bodyChoice that is
     absent, allowlisted, or the guest entrant's 'neutral'. */
  var CM_BODY_CHOICES = ['master', 'style1', 'style2', 'style3', 'style4'];
  function cmIsGuest() { try { return !localStorage.getItem('espil_session_v1'); } catch (e) { return true; } }
  function cmDesignated() {
    try { var s = JSON.parse(localStorage.getItem('espil_session_v1') || 'null');
      return !!(s && typeof s.designatedBody === 'string' && s.designatedBody); } catch (e) { return false; }
  }
  function cmRecordComplete(rec) {
    if (!rec || typeof rec !== 'object') return false;
    if (rec.gender !== 'male' && rec.gender !== 'female') return false;
    var bc = rec.bodyChoice;
    if (bc == null || bc === '') return true;
    if (bc === 'neutral') return cmIsGuest();
    return CM_BODY_CHOICES.indexOf(bc) >= 0;
  }
  function cmTicketsHeld() {
    /* Read the ledger store itself, exactly like the pair's own
       espilBodyChangesHeld() - never the cash module's in-memory
       state, which can lag the ledger. */
    try { var l = JSON.parse(localStorage.getItem('espil_cash_v1') || 'null');
      var n = l && l.entitlements ? Number(l.entitlements.bodyChanges) : 0;
      return isFinite(n) && n > 0 ? Math.floor(n) : 0; } catch (e) { return 0; }
  }
  function cmSpendTicket() {
    if (window.__espilCash && typeof window.__espilCash.spendEntitlement === 'function') {
      return window.__espilCash.spendEntitlement('bodyChanges');
    }
    try {
      var l = JSON.parse(localStorage.getItem('espil_cash_v1') || 'null');
      if (!l || typeof l !== 'object') return false;
      if (!l.entitlements || typeof l.entitlements !== 'object') l.entitlements = {};
      var n = Number(l.entitlements.bodyChanges) || 0;
      if (n <= 0) return false;
      l.entitlements.bodyChanges = Math.floor(n) - 1;
      if (!Array.isArray(l.txns)) l.txns = [];
      l.txns.push({ t: Date.now(), type: 'spend', cents: 0, label: 'appearance-change' });
      if (l.txns.length > 60) l.txns = l.txns.slice(-60);
      localStorage.setItem('espil_cash_v1', JSON.stringify(l));
      return true;
    } catch (e) { return false; }
  }
  /* The pair's character server write, mirrored for the
     profile route (the gate route's confirm runs the pair's own
     copy in the monolith). Same endpoints, same payload
     ({gender, bodyChoice}), same answer semantics: setup on a
     first setup, change on a later edit, a change 404 re-runs
     setup, and a 200/409 mirrors setupDone into the record. */
  function cmServerSync(rec, wasSetUp) {
    try {
      if (!localStorage.getItem('espil_session_v1')) return;
      var base = (typeof window.__espilAuthApiBase === 'string' && window.__espilAuthApiBase) || 'https://api.espil.online';
      var payload = { gender: rec.gender, bodyChoice: rec.bodyChoice || null };
      var post = function (path) {
        return fetch(base + path, { method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      };
      var mirror = function () {
        try { var r = readRec(); if (r) { r.setupDone = true; delete r.setupPending; localStorage.setItem('espil_character', JSON.stringify(r)); } } catch (e) {}
      };
      if (wasSetUp) {
        post('/auth/character/change').then(function (res) {
          if (res.status === 404) return post('/auth/character/setup');
          return res;
        }).then(function (res) { if (res && (res.status === 200 || res.status === 409)) mirror(); }).catch(function () {});
      } else {
        post('/auth/character/setup').then(function (res) { if (res.status === 200 || res.status === 409) mirror(); }).catch(function () {});
      }
    } catch (e) {}
  }
  function cmSnapshotLook() {
    var rec = readRec();
    return rec ? JSON.stringify({ g: rec.gender || null, l2: rec.look2 || null }) : null;
  }
  window.__espilCustMergeGate = function () {
    if (!CUSTMERGE_ENABLED) return false;
    adoptAccountCharacter();
    if (cmDesignated()) return false;
    var rec = readRec();
    if (cmIsGuest()) {
      if (cmRecordComplete(rec)) return false; /* a traveller who HAS a character is not asked again */
      return openOverlay('gate');
    }
    if (!rec) return false; /* the pair's adopt-then-decide settles it; the rescue below swaps a presented panel for this window */
    if (rec.setupDone === true && cmTicketsHeld() <= 0) return false;
    return openOverlay('gate');
  };
  window.__espilCustMergeGoEdit = function () {
    if (!CUSTMERGE_ENABLED) return false;
    adoptAccountCharacter();
    /* First-setup-once (Han 2026-11-16): a signed-in user whose
       setup stands and who holds no appearance-change ticket
       does NOT get the editor from the profile - the call falls
       through to the pair's lock-info panel, which shows the
       setup state and the held ticket count. Guests are outside
       the rule, and a held ticket opens the editor (its spend
       lands at Create, in onCustDone). */
    if (!cmIsGuest()) {
      var rec = readRec();
      if (rec && rec.setupDone === true && cmTicketsHeld() <= 0) return false;
    }
    return openOverlay('profile');
  };

  /* ---- profile Customize routes here (basic panel = fallback) --- */
  (function wrapOpen() {
    if (window.__espilOpenCustomizer && !window.__espilOpenCustomizer.__custWrapped) {
      origOpenCustomizer = window.__espilOpenCustomizer;
      var w = function () { if (CUSTMERGE_ENABLED && window.__espilCustMergeGoEdit()) return; origOpenCustomizer(); };
      w.__custWrapped = true;
      window.__espilOpenCustomizer = w;
    } else if (!window.__espilOpenCustomizer) { setTimeout(wrapOpen, 700); }
  })();

  /* ---- gate rescue -------------------------------------------------
     gateCharacter() runs the moment the login gate completes, which
     on a slow parse of the pair can be BEFORE this body-end module
     has executed: window.__espilCustMergeGate is still undefined at
     that moment, the guard in gateCharacter falls through, and the
     pair's basic panel opens instead of the customizer (reproduced
     in the rig: readyState 'loading', panel open, overlay never).
     As soon as this module is alive, take such a gate over: close
     the panel and open the customizer. The fallback button's own
     panel opening is deliberate (gateFallbackOpen) and is never
     rescued, and an in-map panel is the profile edit surface, not
     the gate. */
  var gateFallbackOpen = false, gateRescued = false;
  setInterval(function () {
    if (!CUSTMERGE_ENABLED) return; /* Batch D2: never rescue the pair's own cards while suspended */
    if (gateRescued || gateFallbackOpen || mode) return;
    if (document.body.classList.contains('in-map')) return;
    var panel = $('char-custom');
    if (panel && panel.getAttribute('aria-hidden') === 'false') {
      gateRescued = true;
      panel.setAttribute('aria-hidden', 'true');
      openOverlay('gate');
    }
  }, 400);

  /* ---- the customizer's Create result ---------------------------- */
  /* Two completion signals exist for one Create: this room's layer
     posts espil-cust-done after saving, and the customizer app itself
     posts its embed contract {type:'zealandia-character', data}
     (customizer room, 2026-11-02). Both are accepted; the completion
     runs once (doneHandled), and for the embed contract the pair is
     the receiver that saves data to the account, per the handoff. */
  function persistEmbedData(data) {
    if (!data || data.spec !== 'zealandia-customizer v0.2') return;
    try {
      var rec = readRec() || {};
      rec.gender = data.gender || rec.gender;
      rec.name = data.name || rec.name;
      rec.look2 = data;
      rec.ts = Date.now();
      localStorage.setItem('espil_character', JSON.stringify(rec));
      var ses = JSON.parse(localStorage.getItem('espil_session_v1') || 'null');
      if (ses && ses.id) {
        var accs = JSON.parse(localStorage.getItem('espil_accounts_v1') || '{}');
        var key = accs[ses.id] ? ses.id : String(ses.id).toLowerCase();
        if (accs[key]) {
          accs[key].character = data;
          if (rec.look) accs[key].look = rec.look;
          if (rec.portrait) accs[key].portrait = rec.portrait;
          if (rec.bodyChoice) accs[key].bodyChoice = rec.bodyChoice; /* body selection (Han 2026-11-16); dormant while suspended */
          accs[key].characterTs = Date.now();
          localStorage.setItem('espil_accounts_v1', JSON.stringify(accs));
        }
      }
    } catch (_) {}
  }
  function onCustDone(m) {
    if (doneHandled) return;
    doneHandled = true;
    /* CHAR2D SWITCH PACKAGE - the window/confirm composition.
       The window writes its result into the record BEFORE this
       runs, so every spend / server-write decision below is made
       against the open-time snapshot (cmOpen*), never against
       the just-written record alone. */
    var lookChanged = (cmSnapshotLook() !== cmOpenLook);
    if (m === 'profile' && lookChanged && !cmIsGuest()) {
      /* No gate confirm runs on the profile route, so the pair's
         rules are applied here: a set-up user's changed look
         spends the one held ticket and posts the change; a
         first setup posts setup (and mirrors on its answer).
         Guests are outside the rule and stay device-local. */
      var recP = readRec();
      if (recP) {
        if (cmOpenSetupDone) {
          if (cmTicketsHeld() > 0) cmSpendTicket();
          cmServerSync(recP, true);
        } else {
          cmServerSync(recP, false);
        }
      }
    }
    var recRaw = null;
    try { recRaw = localStorage.getItem('espil_character'); } catch (_) {}
    closeOverlay();
    syncPortrait();
    if (m === 'gate') {
      var rec = readRec();
      var g = rec && rec.gender === 'female' ? 'female' : 'male';
      /* Hand the confirm the PRE-window record: against the
         window-written record its changed test (previous vs
         confirmed) could never fire, so a ticketed edit would
         spend nothing and post nothing, and the server would
         keep the old gender. The flag carries the one part the
         confirm cannot see - that the window's look (look2)
         changed - into its changed test (see the monolith). */
      window.__espilCustMergeLookChanged = lookChanged;
      if (cmOpenRaw) { try { localStorage.setItem('espil_character', cmOpenRaw); } catch (_) {} }
      var card = $(g === 'female' ? 'char-female' : 'char-male');
      if (card) card.click();
      var cf = $('char-confirm');
      if (cf) cf.click();
      if (recRaw) {
        var keep = recRaw;
        setTimeout(function () {
          /* The window's record goes back - merged with the
             server mirrors the confirm just wrote into its own
             record (setupDone / setupPending), so the chosen
             look and the setup state both survive. */
          try {
            var mergedRec = JSON.parse(keep);
            var postRec = readRec();
            if (postRec) {
              if (postRec.setupDone !== undefined) mergedRec.setupDone = postRec.setupDone;
              if (postRec.setupPending !== undefined) mergedRec.setupPending = postRec.setupPending;
            }
            localStorage.setItem('espil_character', JSON.stringify(mergedRec));
          } catch (_) { try { localStorage.setItem('espil_character', keep); } catch (e) {} }
          window.__espilCustMergeLookChanged = false;
          syncPortrait();
        }, 120);
      } else {
        window.__espilCustMergeLookChanged = false;
      }
    }
  }
  /* CHAR2D SWITCH PACKAGE - completion waits for the layer's
     own signal. The app's embed contract fires from its Create
     handler BEFORE the layer's save has run: the save renders
     the portrait (async) and only then writes the full record
     and posts espil-cust-done. Completing on the embed signal
     composed the gate confirm against the half-written record
     and restored that half record over the completed one -
     the portrait and the mapped pair look were lost exactly
     that way (rig-found). So: the embed signal persists its
     data and arms a bounded fallback; espil-cust-done is the
     completion. */
  var cmEmbedSeen = false, cmCompletionRan = false;
  function cmRunCompletion(m) {
    if (cmCompletionRan) return;
    cmCompletionRan = true;
    onCustDone(m);
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data || {};
    if (d.type === 'zealandia-character') {
      persistEmbedData(d.data);
      cmEmbedSeen = true;
      setTimeout(function () { if (cmEmbedSeen && !cmCompletionRan) cmRunCompletion(mode || 'gate'); }, 5000);
      return;
    }
    if (d.type !== 'espil-cust-done') return;
    cmRunCompletion(mode || d.from);
  });

  window.__espilCustMergeState = function () {
    return { open: !!(overlay && overlay.classList.contains('open')), mode: mode, portrait: !!lastPortrait, enabled: CUSTMERGE_ENABLED };
  };
})();
/* __espilCustMerge END */

