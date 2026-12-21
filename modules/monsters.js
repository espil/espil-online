/* __espilMonstersReturn v1 - huntable monsters for the web main game
   (Han 2026-12-19: "The main game, there should be monsters we can
   hunt. It should be for characters to use their skills."). This
   reverses the 2026-11-30 pivot removal D-1 for the web build on
   Han's explicit order. The Leo game payout path (D-8) stays
   removed: a kill grants NOTHING - no Leo, no drops, no items
   (the crafting drop lines left with D-5 and are not revived).

   Form: a fresh, compact module on the pre-removal system's data -
   the KINDS stats and the Asset room's plushy sprite art
   (assets/monsters/<kind>-plushy/, 2D frame sets on upright
   yaw-only planes, per the format rule: characters and monsters
   are 2D) are the old table's own values, carried verbatim for the
   four kinds in this first slice. The old 88 KB module is NOT
   restored wholesale: its arena instance director, story hooks,
   zone gates and drop dispatch belonged to systems that stay
   removed.

   Combat contract: this module owns monster HP. It registers
   window.__espilMonsterResolve(id, raw, opts) as the monster-side
   handler of the ONE damage door, monolith's
   window.__espilDealDamage - mitigation (evasion / trait / defense
   percent) lives here, as it did pre-removal. Monster strikes call
   window.__espilPlayerDamage, monolith's adapter into the same
   door. Nothing in this module writes any HP directly except its
   own monsters'.

   Placement rule (the slice's law): monsters live OUTSIDE - on
   the streets of Vancouver, in radial bands from the Art Gallery
   anchor (3, -20.4), the pre-removal zone law: tutorial band
   (< 250 m) holds Robson Rats, the low band (250-600 m) holds
   Alley Strays and Sewer Shamblers, and the mid band
   (600-1,200 m) holds Gastown Brutes. The village safe zone
   (spawn plaza, centre (3, 33), r 40 m) stays monster-free, as do
   all interiors (the module goes dormant while
   window.__espilInside is set) and store/community spaces.
   Population is kept per band near the player and refills on a
   timer after a death (the zone respawn law). Monsters are
   client-local, exactly as the pre-removal system ran: the room
   transport carries no monster state, so two players see their
   own hunts (recorded as a boundary in the build report).

   Hooks: __espilMonsterTargets() (hit tests for monolith's
   espilApplyMoveHit), __espilMonsterState() (probe readout),
   __espilMonsterForceSpawn(kindId, x, z) (deterministic staging,
   same spirit as the old force hooks). */
(function () {
  'use strict';
  if (window.__espilMonsterState) return; /* single instance */

  var GALLERY = { x: 3, z: -20.4 };
  var SAFE_ZONE = { x: 3, z: 33, r: 40 };
  var R_TUTORIAL = 250, R_LOW = 600, R_MID = 1200;
  var BAND_TARGET = { tutorial: 3, low: 4, mid: 3 };
  var CAP = 12;
  var GROUND_Y = 0.05;

  var KINDS = [
    { id: 'rat', name: 'Robson Rat', hp: 20, dmg: 3, aggro: 8, speed: 1.69, reach: 1.6, atkCd: 1.05, band: 'tutorial',
      def: 0, eva: 0, element: 'neutral', weak: null,
      sprite: { base: 'assets/monsters/rat-plushy/', fps: 8, w: 1.2, h: 1.1, frames: {
        idle: ['idle_1.webp','idle_2.webp','idle_3.webp','idle_4.webp'],
        walk: ['walk_front_1.webp','walk_front_2.webp','walk_front_3.webp','walk_front_4.webp'],
        aggro: ['aggro_1.webp','aggro_2.webp','aggro_3.webp','aggro_4.webp'],
        attack: ['attack_1.webp','attack_2.webp','attack_3.webp','attack_4.webp'],
        hit: ['hit_1.webp','hit_2.webp','hit_3.webp','hit_4.webp'],
        death: ['death_1.webp','death_2.webp','death_3.webp','death_4.webp'] } } },
    { id: 'stray', name: 'Alley Stray', hp: 45, dmg: 6, aggro: 11, speed: 2.08, reach: 1.6, atkCd: 0.98, band: 'low',
      def: 5, eva: 0.10, element: 'neutral', weak: null,
      sprite: { base: 'assets/monsters/stray-plushy/', fps: 8, w: 1.05, h: 1.1, frames: {
        idle: ['idle_1.webp','idle_2.webp','idle_3.webp','idle_4.webp'],
        walk: ['walk_front_1.webp','walk_front_2.webp','walk_front_3.webp','walk_front_4.webp'],
        aggro: ['aggro_1.webp','aggro_2.webp','aggro_3.webp','aggro_4.webp'],
        attack: ['attack_1.webp','attack_2.webp','attack_3.webp','attack_4.webp'],
        hit: ['hit_1.webp','hit_2.webp','hit_3.webp','hit_4.webp'],
        death: ['death_1.webp','death_2.webp','death_3.webp','death_4.webp'] } } },
    { id: 'shambler', name: 'Sewer Shambler', hp: 70, dmg: 8, aggro: 12, speed: 1.43, reach: 1.9, atkCd: 1.13, band: 'low',
      def: 20, eva: 0, element: 'earth', weak: 'fire',
      sprite: { base: 'assets/monsters/shambler-plushy/', fps: 8, w: 1.96, h: 2.1, frames: {
        idle: ['idle_1.webp','idle_2.webp','idle_3.webp','idle_4.webp','idle_5.webp','idle_6.webp'],
        walk: ['walk_front_1.webp','walk_front_2.webp','walk_front_3.webp','walk_front_4.webp','walk_front_5.webp','walk_front_6.webp'],
        aggro: ['aggro_1.webp','aggro_2.webp','aggro_3.webp','aggro_4.webp','aggro_5.webp','aggro_6.webp'],
        attack: ['attack_1.webp','attack_2.webp','attack_3.webp','attack_4.webp','attack_5.webp','attack_6.webp'],
        hit: ['hit_1.webp','hit_2.webp','hit_3.webp','hit_4.webp','hit_5.webp'],
        death: ['death_1.webp','death_2.webp','death_3.webp','death_4.webp'] } } },
    { id: 'brute', name: 'Gastown Brute', hp: 130, dmg: 12, aggro: 13, speed: 1.30, reach: 2.3, atkCd: 1.35, band: 'mid',
      def: 35, eva: 0, element: 'neutral', weak: null,
      sprite: { base: 'assets/monsters/brute-plushy/', fps: 6, w: 3.25, h: 2.7, frames: {
        idle: ['idle_1.webp','idle_2.webp','idle_3.webp','idle_4.webp','idle_5.webp'],
        walk: ['walk_front_1.webp','walk_front_2.webp','walk_front_3.webp','walk_front_4.webp','walk_front_5.webp','walk_front_6.webp'],
        aggro: ['aggro_1.webp','aggro_2.webp','aggro_3.webp','aggro_4.webp'],
        attack: ['attack_1.webp','attack_2.webp','attack_3.webp','attack_4.webp'],
        hit: ['hit_1.webp','hit_2.webp','hit_3.webp','hit_4.webp'],
        death: ['death_1.webp','death_2.webp','death_3.webp','death_4.webp'] } } }
  ];
  function kindById(id) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i].id === id) return KINDS[i]; return null; }
  function traitFactor(kind, element) {
    if (!element || element === 'neutral' || !kind.element || kind.element === 'neutral') return 1;
    if (element === kind.element) return 0.5;
    if (kind.weak && element === kind.weak) return 1.5;
    return 1;
  }
  function bandAt(x, z) {
    var dx = x - GALLERY.x, dz = z - GALLERY.z, d = Math.sqrt(dx * dx + dz * dz);
    return d < R_TUTORIAL ? 'tutorial' : (d < R_LOW ? 'low' : (d < R_MID ? 'mid' : 'far'));
  }
  function inSafeZone(x, z) {
    var dx = x - SAFE_ZONE.x, dz = z - SAFE_ZONE.z;
    return (dx * dx + dz * dz) < SAFE_ZONE.r * SAFE_ZONE.r;
  }
  function blockedAt(x, z, r) {
    try { return !!(window.__espilPolyBlockedAt && window.__espilPolyBlockedAt(x, z, GROUND_Y, r)); }
    catch (e) { return false; }
  }
  function playerPose() {
    try { return (typeof window.__espilPlayerPose === 'function') ? window.__espilPlayerPose() : null; }
    catch (e) { return null; }
  }
  function inWorld() {
    return !!(document.body && document.body.classList.contains('in-map'))
      && !window.__espilInside
      && (!window.__espilCityKey || window.__espilCityKey === 'vancouver');
  }

  /* ---------------- three.js access (the old module's way) ---------------- */
  function climbToScene(obj) {
    var o = obj, guard = 0;
    while (o && guard++ < 40) { if (o.isScene) return o; o = o.parent; }
    return null;
  }
  function sceneRoot() {
    try {
      var cam = (typeof window.__espilMapCameraObj === 'function') ? window.__espilMapCameraObj() : null;
      if (cam) { var s0 = climbToScene(cam); if (s0) return s0; }
      var dm = window.__espilDistrictMeshes || [];
      for (var i = 0; i < dm.length; i++) { var s1 = climbToScene(dm[i]); if (s1) return s1; }
      return null;
    } catch (e) { return null; }
  }
  function cameraPos() {
    try {
      var cam = (typeof window.__espilMapCameraObj === 'function') ? window.__espilMapCameraObj() : null;
      return cam ? cam.position : null;
    } catch (e) { return null; }
  }

  /* ---------------- textures / sprites ---------------- */
  var TEXCACHE = {};
  function frameTexture(url) {
    if (TEXCACHE[url]) return TEXCACHE[url];
    var tex = null;
    try { tex = new THREE.TextureLoader().load(url); } catch (e) { tex = null; }
    TEXCACHE[url] = tex;
    return tex;
  }
  function framesFor(kind, key) {
    var f = kind.sprite.frames[key];
    if (f && f.length) return f;
    if (key === 'aggro') return kind.sprite.frames.walk || kind.sprite.frames.idle;
    if (key === 'attack') return kind.sprite.frames.aggro || kind.sprite.frames.idle;
    return kind.sprite.frames.idle;
  }
  function makePlate(kind) {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    var tex = new THREE.CanvasTexture(cv);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    var spr = new THREE.Sprite(mat);
    spr.scale.set(2.3, 0.575, 1);
    return { cv: cv, tex: tex, spr: spr };
  }
  function drawPlate(m) {
    var g = m.plate.cv.getContext('2d');
    g.clearRect(0, 0, 256, 64);
    g.font = 'bold 22px sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,0.55)';
    var label = m.kind.name;
    var wpx = Math.max(90, g.measureText(label).width + 22);
    g.fillRect((256 - wpx) / 2, 2, wpx, 30);
    g.fillStyle = '#f5e9c9';
    g.fillText(label, 128, 25);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(28, 42, 200, 13);
    var frac = Math.max(0, m.hp / m.kind.hp);
    g.fillStyle = frac > 0.35 ? '#7ed957' : '#e84b39';
    g.fillRect(30, 44, 196 * frac, 9);
    m.plate.tex.needsUpdate = true;
  }
  /* damage-number floaters: a small pool of canvas sprites */
  var floaters = [];
  function spawnFloater(x, y, z, text, crit, evaded) {
    var f = null, i;
    for (i = 0; i < floaters.length; i++) if (!floaters[i].live) { f = floaters[i]; break; }
    if (!f) {
      if (floaters.length >= 12) return;
      var cv = document.createElement('canvas'); cv.width = 160; cv.height = 80;
      var tex = new THREE.CanvasTexture(cv);
      var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      spr.scale.set(1.7, 0.85, 1);
      f = { cv: cv, tex: tex, spr: spr, live: false, t: 0 };
      floaters.push(f);
      var sc = sceneRoot(); if (sc) sc.add(spr);
    }
    var g = f.cv.getContext('2d');
    g.clearRect(0, 0, 160, 80);
    g.font = 'bold ' + (crit ? 44 : 34) + 'px sans-serif';
    g.textAlign = 'center';
    g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.8)';
    g.strokeText(text, 80, 50);
    g.fillStyle = evaded ? '#cfd8de' : (crit ? '#ffd23c' : '#ffffff');
    g.fillText(text, 80, 50);
    f.tex.needsUpdate = true;
    f.spr.position.set(x, y, z);
    f.spr.material.opacity = 1;
    f.spr.visible = true;
    f.live = true; f.t = 0;
  }

  /* ---------------- monster entities ---------------- */
  var monsters = [];
  var nextId = 1;
  function addMonster(kind, x, z) {
    var scene = sceneRoot();
    if (!scene) return null;
    var cfg = kind.sprite;
    var mat = new THREE.MeshBasicMaterial({ map: frameTexture(cfg.base + cfg.frames.idle[0]), transparent: true, alphaTest: 0.05, side: THREE.DoubleSide });
    var body = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), mat);
    body.position.set(x, GROUND_Y + cfg.h / 2, z);
    var shMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
    var shadow = new THREE.Mesh(new THREE.CircleGeometry(cfg.w * 0.42, 20), shMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, GROUND_Y + 0.02, z);
    var plate = makePlate(kind);
    plate.spr.position.set(x, GROUND_Y + cfg.h + 0.45, z);
    scene.add(body); scene.add(shadow); scene.add(plate.spr);
    var m = { id: nextId++, kind: kind, x: x, z: z, anchorX: x, anchorZ: z,
      hp: kind.hp, state: 'idle', body: body, shadow: shadow, plate: plate,
      frameKey: '', frameT: Math.random(), frameIdx: -1, stateT: 0,
      wanderX: x, wanderZ: z, wanderWait: 1 + Math.random() * 3,
      atkReadyAt: 0, windupAt: 0, hitT: 0, flashT: 0, deadT: 0,
      kvx: 0, kvz: 0, gone: false };
    drawPlate(m);
    monsters.push(m);
    return m;
  }
  function removeMonster(m) {
    var scene = sceneRoot();
    if (scene) { scene.remove(m.body); scene.remove(m.shadow); scene.remove(m.plate.spr); }
    try { m.body.geometry.dispose(); m.body.material.dispose(); } catch (e) {}
    m.gone = true;
  }
  function stepSprite(m, key) {
    var frames = framesFor(m.kind, key);
    if (!frames) return;
    if (m.frameKey !== key) { m.frameKey = key; m.frameT = 0; m.frameIdx = -1; }
    var fps = m.kind.sprite.fps || 8;
    var idx = Math.floor(m.frameT * fps) % frames.length;
    if (idx === m.frameIdx) return;
    m.frameIdx = idx;
    var tex = frameTexture(m.kind.sprite.base + frames[idx]);
    if (tex && m.body.material.map !== tex) { m.body.material.map = tex; m.body.material.needsUpdate = true; }
  }

  /* ---------------- spawning: band population near the player ---------------- */
  function trySpawnForBand(band, pose) {
    var kinds = KINDS.filter(function (k) { return k.band === band; });
    if (!kinds.length) return;
    for (var attempt = 0; attempt < 8; attempt++) {
      var ang = Math.random() * Math.PI * 2;
      var dist = 25 + Math.random() * 55;
      var x = pose.x + Math.cos(ang) * dist;
      var z = pose.z + Math.sin(ang) * dist;
      if (bandAt(x, z) !== band) continue;
      if (inSafeZone(x, z)) continue;
      if (blockedAt(x, z, 0.6)) continue;
      addMonster(kinds[Math.floor(Math.random() * kinds.length)], x, z);
      return;
    }
  }
  var spawnCheckT = 0;
  function populationTick(dt, pose) {
    spawnCheckT -= dt;
    if (spawnCheckT > 0) return;
    spawnCheckT = 1.0;
    if (monsters.length >= CAP) return;
    var counts = { tutorial: 0, low: 0, mid: 0 };
    for (var i = 0; i < monsters.length; i++) {
      var b = bandAt(monsters[i].x, monsters[i].z);
      if (counts[b] != null) counts[b]++;
    }
    var pb = bandAt(pose.x, pose.z);
    if (pb === 'tutorial' || pb === 'low' || pb === 'mid') {
      if (counts[pb] < BAND_TARGET[pb]) trySpawnForBand(pb, pose);
    }
    /* a player standing just outside a band still hunts its edge */
    if (pb === 'far' && counts.low < BAND_TARGET.low) {
      var dx = pose.x - GALLERY.x, dz = pose.z - GALLERY.z;
      if (Math.sqrt(dx * dx + dz * dz) < R_LOW + 120) trySpawnForBand('low', pose);
    }
  }

  /* ---------------- the DamageManager's monster-side handler ---------------- */
  window.__espilMonsterResolve = function (id, raw, opts) {
    opts = opts || {};
    var m = null, i;
    for (i = 0; i < monsters.length; i++) if (monsters[i].id === id && !monsters[i].gone) { m = monsters[i]; break; }
    if (!m || m.state === 'dead') return { applied: 0, ignored: true };
    if (!opts.scripted && m.kind.eva > 0 && Math.random() < m.kind.eva) {
      spawnFloater(m.x, GROUND_Y + m.kind.sprite.h + 0.9, m.z, 'MISS', false, true);
      return { applied: 0, evaded: true, kind: m.kind.id };
    }
    var applied = Math.max(0, Math.round(raw * traitFactor(m.kind, opts.element) * (1 - (m.kind.def || 0) / 100) * 100) / 100);
    m.hp -= applied;
    m.hitT = 0.25; m.flashT = 0.12;
    if (typeof opts.fromX === 'number' && typeof opts.fromZ === 'number') {
      var kx = m.x - opts.fromX, kz = m.z - opts.fromZ, kl = Math.sqrt(kx * kx + kz * kz) || 1;
      m.kvx = (kx / kl) * 2.4; m.kvz = (kz / kl) * 2.4;
    }
    if (m.state === 'idle' || m.state === 'wander') m.state = 'chase';
    spawnFloater(m.x, GROUND_Y + m.kind.sprite.h + 0.9, m.z,
      opts.crit ? String(Math.round(applied)) + '!' : String(Math.round(applied)), !!opts.crit, false);
    drawPlate(m);
    if (m.hp <= 0) {
      m.hp = 0; m.state = 'dead'; m.deadT = 1.4; m.frameKey = '';
      drawPlate(m);
      return { applied: applied, crit: !!opts.crit, killed: true, kind: m.kind.id, band: m.kind.band };
    }
    return { applied: applied, crit: !!opts.crit, killed: false, kind: m.kind.id, band: m.kind.band };
  };
  window.__espilMonsterTargets = function () {
    var out = [];
    for (var i = 0; i < monsters.length; i++) {
      var m = monsters[i];
      if (m.gone || m.state === 'dead') continue;
      out.push({ id: m.id, x: m.x, z: m.z, r: Math.max(0.55, m.kind.sprite.w * 0.45), cy: GROUND_Y + m.kind.sprite.h / 2 }); /* cy: the billboard centre height - the FPS camera-ray test (monolith) reads it; the 2D tests ignore it */
    }
    return out;
  };
  window.__espilMonsterState = function () {
    return { count: monsters.length, cap: CAP,
      monsters: monsters.map(function (m) {
        return { id: m.id, kind: m.kind.id, hp: Math.round(m.hp * 10) / 10, maxHp: m.kind.hp,
          x: Math.round(m.x * 10) / 10, z: Math.round(m.z * 10) / 10, state: m.state };
      }) };
  };
  window.__espilMonsterForceSpawn = function (kindId, x, z) {
    var kind = kindById(kindId);
    if (!kind) return null;
    var m = addMonster(kind, x, z);
    return m ? m.id : null;
  };

  /* ---------------- AI tick ---------------- */
  var lastTs = 0;
  function tick(ts) {
    requestAnimationFrame(tick);
    if (!lastTs) { lastTs = ts; return; }
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    /* floaters always animate out */
    for (var fi = 0; fi < floaters.length; fi++) {
      var f = floaters[fi];
      if (!f.live) continue;
      f.t += dt;
      f.spr.position.y += dt * 0.9;
      if (f.t > 0.9) { f.live = false; f.spr.visible = false; }
      else f.spr.material.opacity = 1 - f.t / 0.9;
    }
    if (!inWorld() || typeof THREE === 'undefined') return;
    var pose = playerPose();
    if (!pose) return;
    populationTick(dt, pose);
    var cam = cameraPos();
    var now = ts / 1000;
    for (var i = monsters.length - 1; i >= 0; i--) {
      var m = monsters[i];
      if (m.gone) { monsters.splice(i, 1); continue; }
      m.frameT += dt; m.stateT += dt;
      if (m.flashT > 0) { m.flashT -= dt; m.body.material.color.setRGB(1, 0.55, 0.55); }
      else m.body.material.color.setRGB(1, 1, 1);
      /* knockback slide */
      if (m.kvx || m.kvz) {
        var nx = m.x + m.kvx * dt, nz = m.z + m.kvz * dt;
        if (!blockedAt(nx, nz, 0.5) && !inSafeZone(nx, nz)) { m.x = nx; m.z = nz; }
        var decay = Math.max(0, 1 - dt * 6);
        m.kvx *= decay; m.kvz *= decay;
        if (Math.abs(m.kvx) < 0.05) m.kvx = 0;
        if (Math.abs(m.kvz) < 0.05) m.kvz = 0;
      }
      var dx = pose.x - m.x, dz = pose.z - m.z;
      var pd = Math.sqrt(dx * dx + dz * dz);
      var playerSafe = inSafeZone(pose.x, pose.z);
      if (m.state === 'dead') {
        stepSprite(m, 'death');
        m.deadT -= dt;
        m.body.material.opacity = Math.max(0, Math.min(1, m.deadT / 0.7));
        m.body.material.transparent = true;
        if (m.deadT <= 0) removeMonster(m);
      } else if (m.hitT > 0) {
        m.hitT -= dt;
        stepSprite(m, 'hit');
      } else if (m.state === 'windup') {
        stepSprite(m, 'attack');
        if (now >= m.windupAt) {
          m.state = 'recover';
          m.atkReadyAt = now + m.kind.atkCd;
          if (pd <= m.kind.reach * 1.5 && !playerSafe && typeof window.__espilPlayerDamage === 'function') {
            window.__espilPlayerDamage(m.kind.dmg, m.x, m.z);
          }
        }
      } else if (m.state === 'recover') {
        stepSprite(m, 'aggro');
        if (now >= m.atkReadyAt) m.state = 'chase';
      } else if (!playerSafe && pd <= m.kind.aggro) {
        m.state = 'chase';
        if (pd > m.kind.reach) {
          var mx = (dx / pd) * m.kind.speed * dt, mz = (dz / pd) * m.kind.speed * dt;
          var cx = m.x + mx, cz = m.z + mz;
          if (!blockedAt(cx, cz, 0.5) && !inSafeZone(cx, cz)) { m.x = cx; m.z = cz; }
          stepSprite(m, 'aggro');
        } else if (now >= m.atkReadyAt) {
          m.state = 'windup';
          m.windupAt = now + 0.34;
          stepSprite(m, 'attack');
        } else {
          stepSprite(m, 'aggro');
        }
      } else {
        /* idle / wander around the anchor */
        if (m.state === 'chase') { m.state = 'idle'; m.wanderWait = 0.5; }
        m.wanderWait -= dt;
        if (m.wanderWait <= 0) {
          var adx = m.x - m.anchorX, adz = m.z - m.anchorZ;
          if (Math.sqrt(adx * adx + adz * adz) > 14 || m.state !== 'wander') {
            var wa = Math.random() * Math.PI * 2, wd = 3 + Math.random() * 7;
            m.wanderX = m.anchorX + Math.cos(wa) * wd;
            m.wanderZ = m.anchorZ + Math.sin(wa) * wd;
            m.state = 'wander';
          }
          m.wanderWait = 2.5 + Math.random() * 3.5;
        }
        if (m.state === 'wander') {
          var wx = m.wanderX - m.x, wz = m.wanderZ - m.z, wl = Math.sqrt(wx * wx + wz * wz);
          if (wl < 0.4) { m.state = 'idle'; stepSprite(m, 'idle'); }
          else {
            var sx = m.x + (wx / wl) * m.kind.speed * 0.45 * dt;
            var sz = m.z + (wz / wl) * m.kind.speed * 0.45 * dt;
            if (!blockedAt(sx, sz, 0.5) && !inSafeZone(sx, sz)) { m.x = sx; m.z = sz; }
            stepSprite(m, 'walk');
          }
        } else {
          stepSprite(m, 'idle');
        }
      }
      /* place + yaw-only billboard */
      m.body.position.set(m.x, GROUND_Y + m.kind.sprite.h / 2, m.z);
      m.shadow.position.set(m.x, GROUND_Y + 0.02, m.z);
      m.plate.spr.position.set(m.x, GROUND_Y + m.kind.sprite.h + 0.45, m.z);
      if (cam) m.body.rotation.y = Math.atan2(cam.x - m.x, cam.z - m.z);
    }
  }
  requestAnimationFrame(tick);
})();
