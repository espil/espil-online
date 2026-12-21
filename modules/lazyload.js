/* __espilLazyLoad v1 - Batch W (2026-11-03): first-use loader for
   the post-entry feature modules. The pair no longer ships eager
   script tags for social / stall2 / tutorial / panels / store;
   this loader dynamic-imports each at the seam that
   first needs it:
   - tutorial: the espil-dive-start event when the flow emits it,
     and in any case the arrival bundle below. Its own boot watcher
     starts the flow only once the player has landed in the map,
     per Han's rule that the tutorial never runs inside the entry
     sequence.
   - social + stall2 + tutorial + panels: arrival in a city
     (espil-guide 'arrival', the first espil-party-frame, or the
     loader's in-map poll). Their inputs are live presence events,
     so the earliest safe seam is the join moment itself. After
     stall2 lands, a DOMContentLoaded is re-dispatched on window:
     stall2 registers its context-menu observer on that event
     unconditionally. panels rides this bundle (not only the
     later first-use seams below) because it owns the purchase
     mirror: the espil-guide 'bought' listener that writes bought
     items into the inventory. A stall purchase happens outdoors
     with no interior event, key press or context menu before it,
     so a panels-less session would drop the bought item -
     found by probe_stall2 on the freeze candidate and fixed
     here; the bundle still lands after entry, so panels stays
     out of the entry-critical set.
   - billboard-video: arrival bundle + in-map backstop - building-
     wall video ads arm once the world (mapScene + walkPlayer)
     exists; the module self-gates on the in-map state and fails
     dark without its server config.
   - social (auth half): the sign-in modal opening - the login
     gate (game page) and the landing flow's login step present
     social.js's sign-in form BEFORE any arrival can fire, so
     the modal becoming visible is its first-need seam for the
     auth wiring; only social.js arms there (GAP-1, 2026-11-10).
   - store: the building panel being clicked, the interior event,
     or __espilInside appearing (poll). The store's own tick then
     applies the fitout for the building already entered.
   - store-page-link: companion of store (Batch S integration,
     2026-11-03). Its capture-phase click listener intercepts the
     Konbiniya building-panel Enter click and opens the standalone
     store page instead, so it must be RESIDENT before that click
     can happen. store's own click seam can fire ON the Enter click
     itself - too late for a same-click import - so the link module
     rides every store seam AND arms earlier from the backstop
     poll: a building panel standing open, or a building being
     faced (__espilFacingBuilding), both of which always precede
     an Enter click. The pair files themselves carry no new tag.
   - panels: the inventory/profile keys, the HUD CHAR menu button,
     a right-click (the self-profile menu item lives in the social
     context menu), or the interior event (the purchase mirror
     must exist before the first buy).
     After it lands, an already-open panel is nudged (aria-hidden
     flip) so the module's open-watchers render it.
   - npcs: arrival in a city or the in-map backstop poll - the
     walking pedestrians are a world feature, so they arm with the
     same seams as the arrival bundle; the module self-gates on
     being in the map and on the Vancouver city key.
   - monsters: the same seams as npcs (arrival + in-map backstop) -
     the survival-game monster layer is a world feature too; it
     self-gates identically, so the pairing keeps their population
     systems armed together.
   - cashshop: the same seams as npcs - the cash shop (Han decision
     round 3, 2026-11-09) is reachable from anywhere in the map,
     so it arms with the arrival bundle like the other world
     features. (Its floating button was retired by portal phase
     A, 2026-11-20; the window itself is unchanged.)
   - comm-portal: the same seams as cashshop - the community
     portal (Han 2026-11-19/20) wraps the communication center
     and hosts the cash shop in its fixed cash tab; it is entered
     from the character window in the map, so it arms with the
     arrival bundle. Place-space children never load it: the
     branch above returns before any seam exists there.
   - comm-portal (PAGE child): a community page child (the
     espil_community_v1 mark, Han 2026-12-20) arms the presence
     bundle + comm-portal in its own branch below - the page's
     visit box and market buy ride the room connection, so
     this child DOES join, unlike a place child. The street
     seams never register there either.
   - story: the same seams as npcs - the downtown story quest
     chain (Han decisions rounds 3-4, 2026-11-09/10) is a world
     feature whose NPCs stand in the city from arrival on, so it
     arms with the arrival bundle like the other world features.
   - vehicles: the same seams as npcs - the car system (Han
     decisions 2026-11-09 + the B-key ruling 2026-11-10) is a
     world feature whose dealership marker stands in the city
     from arrival on, so it arms with the arrival bundle like
     the other world features.
   - boat: the same seams as vehicles - the landmark activity
     boat (NAME-ONLY ENTRY package 2, 2026-11-24) is a world
     feature whose moored craft stands in its harbour from
     arrival on; the module self-gates on the city's registry
     boatArea, on its surveyed mooring table and on the
     entrant population, so arming it in every city costs
     nothing where no craft stands.
   - fishing: the same seams as boat - the fishing loop (Han
     2026-11-25, fishing/DESIGN.md) is a world feature whose
     cast test reads the collision grid's water at any shore,
     so it arms with the arrival bundle in every city; the
     module self-gates on being in the map.
   Every import is fire-and-forget with a console warning on
   failure; a failed lazy load never breaks the page.
   __espilLazyState() reports what has landed (rig probes). */
(function () {
  'use strict';
  var loaded = {}, loading = {};
  var pendingProfile = false;
  function load(name) {
    if (loaded[name] || loading[name]) return;
    loading[name] = true;
    import('./' + name).then(function () {
      loaded[name] = true;
      if (name === 'stall2.js' && document.readyState !== 'loading') {
        try { window.dispatchEvent(new Event('DOMContentLoaded')); } catch (e) {}
      }
      if (name === 'panels.js') {
        nudgePanels();
        /* A CHAR click that arrived while panels.js
           was still loading expressed the intent to OPEN the
           profile; fulfil it now that the module is resident
           (its own key binding serves every later press). */
        if (pendingProfile) {
          pendingProfile = false;
          if (window.__espilOpenSelfProfile) window.__espilOpenSelfProfile();
        }
      }
    }).catch(function (err) {
      loading[name] = false;
      if (window.console && console.warn) console.warn('[espil-lazy] failed to load ' + name, err);
    });
  }
  function nudgePanels() {
    ['inventory-panel', 'character-panel'].forEach(function (id) {
      var p = document.getElementById(id);
      if (p && p.getAttribute('aria-hidden') === 'false') {
        p.setAttribute('aria-hidden', 'true');
        p.setAttribute('aria-hidden', 'false');
      }
    });
  }
  function socialBundle() { load('social.js'); load('stall2.js'); load('panels.js'); }
  function storePair() { load('store.js'); load('store-page-link.js'); }
  /* PLACE SPACE branch (Han 2026-11-16, design 9-5): in a
     place-space child window (the boot shell's mark in this
     window's sessionStorage) the arming allowlist is exactly:
     place-space.js (the space itself), panels.js (the bag - the
     purchase grant path) and story.js (armed but internally
     gated: it never consumes purchases or writes progress here;
     the parent window is the sole story author). Everything else
     in this loader stays down - presence/social (the parent's
     heartbeat already represents the player), vehicles, arena,
     monsters/npcs, store + store-page-link (no re-entry from
     inside). No seam below this branch runs in such a
     window.
     ARENA PLACE split (Han 2026-11-18): the same mark with slug
     'arena' is NOT a store child - it is the arena's own place
     space, and its allowlist is the combat set: arena-space.js
     (the space driver), monsters.js (the instance director the
     run spawns through), arena.js (child mode: the run machine
     itself), panels.js (the bag - the item grant path) and
     cashshop.js (the cash revive path). place-space.js does NOT
     arm for this slug, and the store set stays down exactly as
     above: no social (formation and chat stay in the street
     window), no story (the parent is the sole story author), no
     store pair, no vehicles, no npcs. presence.js is
     an eager tag, not a lazy module - its arena-room exception
     lives in its own connect() lock. */
  var placeMark = null;
  try { placeMark = JSON.parse(sessionStorage.getItem('espil_store_space_v1') || 'null'); } catch (e) {}
  var placeChild = !!placeMark;
  var arenaChild = !!(placeMark && placeMark.slug === 'arena');
  var dungeonChild = !!(placeMark && /^dungeon-/.test(placeMark.slug || ''));
  if (placeChild) {
    if (dungeonChild) {
      load('panels.js'); load('dungeon-grotto.js');
    } else if (arenaChild) {
      load('panels.js'); load('cashshop.js');
    } else {
      load('place-space.js'); load('panels.js');
    }
    window.__espilLazyState = function () {
      var out = {};
      Object.keys(loaded).forEach(function (k) { out[k] = true; });
      return { loaded: out, loading: Object.keys(loading).filter(function (k) { return !loaded[k]; }), placeChild: true, arenaChild: arenaChild, dungeonChild: dungeonChild };
    };
    return;
  }
  /* COMMUNITY PAGE branch (Han 2026-12-20): in a community
     page child window (the boot shell's espil_community_v1
     mark in this window's sessionStorage) the arming set is
     the presence bundle - social.js (the room join the visit
     box and the chat state read), stall2.js (the market buy
     settlement), panels.js (the bag + the gear icon seam) -
     and comm-portal.js itself, which presents the page. No
     street seam below runs in such a window, and the
     place-child allowlist above is untouched: this child
     carries no place mark, and presence.js (an eager tag)
     connects it to the street room on its own rule, exactly
     as the page's functions require. */
  var commMark = null;
  try { commMark = JSON.parse(sessionStorage.getItem('espil_community_v1') || 'null'); } catch (e) {}
  if (commMark && commMark.city) {
    socialBundle();
    load('comm-portal.js');
    window.__espilLazyState = function () {
      var out = {};
      Object.keys(loaded).forEach(function (k) { out[k] = true; });
      return { loaded: out, loading: Object.keys(loading).filter(function (k) { return !loaded[k]; }), communityChild: true };
    };
    return;
  }
  window.addEventListener('espil-guide', function (e) {
    var d = e && e.detail; if (!d) return;
    if (d.type === 'arrival') { socialBundle(); load('cashshop.js'); load('comm-portal.js'); load('billboard-video.js'); load('dungeon-grotto.js'); load('dungeons.js'); load('monsters.js'); }
    if (d.type === 'interior') { storePair(); load('panels.js'); }
  });
  window.addEventListener('espil-party-frame', socialBundle);
  /* The login gate's seam (GAP-1, 2026-11-10; re-connected for the
     div form the same day): the game-page login gate and the
     landing flow's login step both present the sign-in form
     before any arrival can fire, and the flipped pair's form
     handlers live in social.js alone - so the form becoming
     visible arms social.js. Only social.js arms here: stall2 /
     tutorial / panels keep their arrival seams (the tutorial
     must never arm inside the entry sequence), and the arrival
     bundle still lands the rest at the join moment.
     SEAM RE-CONNECTION: the form no longer lives in #signin-modal
     (kept as the presenters' aria-hidden signal only); it is
     #signin-div inside the landing text div (#city-status), and
     landing-auth.js mirrors the gate signal onto the div as the
     .auth-open class. The presented moment is therefore the div
     gaining .auth-open, and that class change is what arms
     social.js now - the direct analogue of the old modal-open
     trigger. If the div form is already presented when this
     loader boots, arm immediately. */
  (function armSocialAtGate() {
    var cs = document.getElementById('city-status');
    if (!cs) { setTimeout(armSocialAtGate, 800); return; }
    if (cs.classList.contains('auth-open')) load('social.js');
    new MutationObserver(function () {
      if (cs.classList.contains('auth-open')) load('social.js');
    }).observe(cs, { attributes: true, attributeFilter: ['class'] });
  })();
  document.addEventListener('contextmenu', function () { load('panels.js'); }, true);
  /* Button preload seams (Han 2026-12-06): the menu/sheet/book
     buttons are the routes now, so their pointerdown is the
     earliest import seam - capture phase, before the button's
     own handler runs. */
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var slot = t.closest('#kb-menu .move-slot');
    if (slot) {
      var mn = slot.querySelector('.mn');
      var label = mn ? mn.textContent : '';
      if (label === 'CHAR') {
        if (!loaded['panels.js']) pendingProfile = true;
        load('panels.js');
      } else if (label === 'INV') load('panels.js');
      else if (label === 'FRIENDS') socialBundle();
      return;
    }
    var row = t.closest('[data-sheet], [data-book-go]');
    if (row) {
      var id = row.getAttribute('data-sheet') || row.getAttribute('data-book-go');
      if (id === 'bag') load('panels.js');
      else if (id === 'friends') socialBundle();
    }
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#bldg-panel, #bldg-opts')) storePair();
  }, true);
  /* Backstop poll: being in the map arms the presence-adjacent
     bundle by any arrival path; being inside a building arms the
     store. The store page link arms earlier still - a building
     panel standing open or a building being faced - because its
     interception must be resident before the Enter click. 600 ms,
     and each arm is a no-op once loaded. */
  setInterval(function () {
    if (document.body && document.body.classList.contains('in-map')) { socialBundle(); load('cashshop.js'); load('comm-portal.js'); load('billboard-video.js'); load('monsters.js'); }
    if (window.__espilInside) storePair();
    var bp = document.getElementById('bldg-panel');
    if (bp && bp.getAttribute('aria-hidden') === 'false') load('store-page-link.js');
    else if (window.__espilFacingBuilding) {
      try { if (window.__espilFacingBuilding()) load('store-page-link.js'); } catch (e) {}
    }
  }, 600);
  window.__espilLazyState = function () {
    var out = {};
    Object.keys(loaded).forEach(function (k) { out[k] = true; });
    return {
      loaded: out,
      loading: Object.keys(loading).filter(function (k) { return !loaded[k]; })
    };
  };
})();
