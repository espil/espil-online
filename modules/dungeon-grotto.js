/* __espilDungeonGrotto v1 - Sunken Grotto dungeon (app-dungeons first
   build, staging). Street mode builds the portal at Canada Place
   pier (730,-730) in Vancouver and opens the run in a child window;
   child mode (session mark slug 'dungeon-grotto') builds the room
   chain at anchor (0,44000), drives monsters / run HP / drops, and
   settles through the result panel. Seam contract with monolith:
   __espilDungeonEnterSpace / __espilDungeonExitSpace /
   __espilDungeonAttack / __espilDungeonHit / __espilDungeonWarp and
   the published __espilDungeonRect / __espilDungeonWalls /
   __espilDungeonDoor. English UI text only. */
(function () {
  'use strict';
  var mark = null;
  try { mark = JSON.parse(sessionStorage.getItem('espil_store_space_v1') || 'null'); } catch (e) {}
  if (mark && mark.slug && !/^dungeon-/.test(mark.slug)) return; /* inert in other children */

  function el(id) { return document.getElementById(id); }
  function toast(msg) { if (window.__espilToast) window.__espilToast(msg); }
  function pose() { try { return window.__espilPlayerPose ? window.__espilPlayerPose() : null; } catch (e) { return null; } }
  function cityKey() {
    var k = window.__espilCityKey;
    return (typeof k === 'function') ? k() : k; /* production bytes: a string value, not a function */
  }
  function sceneOf() {
    try {
      var o = window.__espilMapCameraObj ? window.__espilMapCameraObj() : null;
      var guard = 0;
      while (o && !o.isScene && guard++ < 40) o = o.parent;
      return (o && o.isScene) ? o : null;
    } catch (e) { return null; }
  }
  function mkBtn(label, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.style.cssText = 'min-height:48px;min-width:48px;padding:10px 18px;border-radius:10px;border:1px solid #a97e46;background:#f7ecd4;color:#3a2a18;font:600 15px "Avenir Next","Segoe UI",sans-serif;cursor:pointer;';
    b.addEventListener('click', fn);
    return b;
  }
  function panelBox(id, title) {
    var old = el(id); if (old) old.remove();
    var d = document.createElement('div');
    d.id = id;
    d.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,8,5,.55);z-index:99990;';
    var card = document.createElement('div');
    card.style.cssText = 'background:#f7ecd4;color:#3a2a18;border:2px solid #a97e46;border-radius:14px;padding:22px 26px;max-width:340px;width:86vw;box-shadow:0 12px 40px rgba(0,0,0,.5);font-family:"Avenir Next","Segoe UI",sans-serif;';
    var h = document.createElement('div');
    h.textContent = title;
    h.style.cssText = 'font-weight:800;font-size:20px;letter-spacing:.04em;margin-bottom:10px;';
    card.appendChild(h);
    d.appendChild(card);
    document.body.appendChild(d);
    return { root: d, card: card };
  }
  function line(parent, text) {
    var p = document.createElement('div');
    p.textContent = text;
    p.style.cssText = 'font-size:14px;margin:4px 0;';
    parent.appendChild(p);
    return p;
  }

  /* ============================================================ STREET */
  if (!mark) {
    var portalBuilt = false, portalPos = { x: 730, z: -730 }, panelOpen = false;
    function buildPortal() {
      if (portalBuilt) return true;
      if (cityKey() !== 'vancouver') return false;
      var sc = sceneOf(); if (!sc) return false;
      var g = new THREE.Group();
      var rockMat = new THREE.MeshLambertMaterial({ color: 0x6b6259 });
      var rockMat2 = new THREE.MeshLambertMaterial({ color: 0x59503f });
      var rocks = [[0, 0.9, 0, 1.6], [-1.7, 0.6, 0.5, 1.1], [1.8, 0.7, -0.4, 1.2], [0.6, 1.9, -0.6, 1.0], [-1.0, 1.6, -0.9, 0.8]];
      for (var i = 0; i < rocks.length; i++) {
        var r = new THREE.Mesh(new THREE.IcosahedronGeometry(rocks[i][3], 0), i % 2 ? rockMat2 : rockMat);
        r.position.set(rocks[i][0], rocks[i][1], rocks[i][2]);
        r.rotation.set(i * 1.3, i * 2.1, i * 0.7);
        g.add(r);
      }
      var hole = new THREE.Mesh(new THREE.CircleGeometry(2.3, 24), new THREE.MeshBasicMaterial({ color: 0x0c0f14 }));
      hole.rotation.x = -Math.PI / 2 + 0.35;
      hole.position.set(0, 0.55, 1.6);
      g.add(hole);
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
      var cx = cv.getContext('2d');
      cx.fillStyle = 'rgba(20,16,10,0.72)'; cx.fillRect(0, 0, 512, 128);
      cx.strokeStyle = '#a97e46'; cx.lineWidth = 5; cx.strokeRect(6, 6, 500, 116);
      cx.fillStyle = '#f7ecd4'; cx.font = '700 52px "Avenir Next","Segoe UI",sans-serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('Sunken Grotto', 256, 66);
      var lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
      lab.scale.set(5.2, 1.3, 1);
      lab.position.set(0, 4.0, 0);
      g.add(lab);
      g.position.set(portalPos.x, 0, portalPos.z);
      sc.add(g);
      portalBuilt = true;
      return true;
    }
    var buildTimer = setInterval(function () { if (buildPortal()) clearInterval(buildTimer); }, 700);
    var chip = null;
    function ensureChip() {
      if (chip) return chip;
      chip = document.createElement('div');
      chip.id = 'espil-dungeon-chip';
      chip.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:99980;display:none;';
      chip.appendChild(mkBtn('Enter the Sunken Grotto', openPanel));
      document.body.appendChild(chip);
      return chip;
    }
    function openPanel() {
      panelOpen = true;
      var p = panelBox('espil-dungeon-panel', 'Sunken Grotto');
      line(p.card, 'Recommended level 1-4');
      line(p.card, 'Party: Solo');
      var cleared = false;
      try { cleared = window.localStorage.getItem('espil_dungeon_grotto') === '1'; } catch (e) {}
      if (cleared) {
        var badge = line(p.card, 'Cleared');
        badge.style.cssText += 'font-weight:800;color:#2e7d4f;';
      }
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;margin-top:14px;';
      row.appendChild(mkBtn('Enter', function () {
        var iid = (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).slice(0, 8);
        try { window.localStorage.setItem('espil_dungeon_handoff_v1', JSON.stringify({ dungeonId: 'grotto', instanceId: iid, members: ['self'], at: Date.now() })); } catch (e) {}
        window.open('/vancouver/dungeon-grotto/', '_blank');
        closePanel();
      }));
      row.appendChild(mkBtn('Close', closePanel));
      p.card.appendChild(row);
    }
    function closePanel() { panelOpen = false; var p = el('espil-dungeon-panel'); if (p) p.remove(); }
    setInterval(function () {
      var ps = pose(); if (!ps || !portalBuilt) { if (chip) chip.style.display = 'none'; return; }
      var d = Math.hypot(ps.x - portalPos.x, ps.z - portalPos.z);
      ensureChip().style.display = (d < 5 && !panelOpen) ? 'block' : 'none';
    }, 300);
    window.__espilDungeonGrotto = {
      mode: 'street',
      portalPos: portalPos,
      portalUse: function () { openPanel(); },
      state: function () {
        return { mode: 'street', portalBuilt: portalBuilt, portalPos: portalPos, panelOpen: panelOpen, pose: pose() };
      }
    };
    return;
  }

  /* ============================================================ CHILD */
  var A = { x: 0, z: 44000 };
  function W(lx, lz) { return { x: A.x + lx, z: A.z + lz }; }
  /* Room chain (LOCAL coords, anchor added). z negative = deeper. */
  var RECTS = [
    { n: 'R1', x0: -8, z0: 24, x1: 8, z1: 38, gaps: { z0: [[-2, 2]], z1: [[-1, 1]], x1: [[26, 30]] } },
    { n: 'C1', x0: -2, z0: 20, x1: 2, z1: 24, gaps: { z0: [[-2, 2]], z1: [[-2, 2]] } },
    { n: 'R2', x0: -9, z0: 4, x1: 9, z1: 20, gaps: { z1: [[-2, 2]], z0: [[-2, 2]] } },
    { n: 'C2', x0: -2, z0: 0, x1: 2, z1: 4, gaps: { z0: [[-2, 2]], z1: [[-2, 2]] } },
    { n: 'R3', x0: -7, z0: -16, x1: 7, z1: 0, gaps: { z1: [[-2, 2]], z0: [[-2, 2]] } },
    { n: 'C3', x0: -2, z0: -20, x1: 2, z1: -16, gaps: { z0: [[-2, 2]], z1: [[-2, 2]] } },
    { n: 'R4', x0: -7, z0: -36, x1: 7, z1: -20, gaps: { z1: [[-2, 2]], z0: [[-2, 2]] } },
    { n: 'C4', x0: -2, z0: -40, x1: 2, z1: -36, gaps: { z0: [[-2, 2]], z1: [[-2, 2]] } },
    { n: 'R5', x0: -9, z0: -56, x1: 9, z1: -40, gaps: { z1: [[-2, 2]], z0: [[-2, 2]], x1: [[-46, -42]] } },
    { n: 'C5', x0: -2, z0: -60, x1: 2, z1: -56, gaps: { z0: [[-2, 2]], z1: [[-2, 2]] } },
    { n: 'R6', x0: -10, z0: -76, x1: 10, z1: -60, gaps: { z1: [[-2, 2]], z0: [[-3, 3]] } },
    { n: 'C6', x0: -3, z0: -80, x1: 3, z1: -76, gaps: { z0: [[-3, 3]], z1: [[-3, 3]] } },
    { n: 'R7', x0: -11, z0: -96, x1: 11, z1: -80, gaps: { z1: [[-3, 3]], z0: [[-2, 2]] } },
    { n: 'C7', x0: -2, z0: -100, x1: 2, z1: -96, gaps: { z0: [[-2, 2]], z1: [[-2, 2]] } },
    { n: 'R8', x0: -8, z0: -114, x1: 8, z1: -100, gaps: { z1: [[-2, 2]] } },
    { n: 'S', x0: 11, z0: -48, x1: 15, z1: 30, gaps: { x0: [[-46, -42], [26, 30]] } },
    { n: 'E1', x0: 9, z0: -46, x1: 11, z1: -42, gaps: { x0: [[-46, -42]], x1: [[-46, -42]] } },
    { n: 'E2', x0: 9, z0: 26, x1: 11, z1: 30, gaps: { x0: [[26, 30]], x1: [[26, 30]] } }
  ];
  function roomOf(lx, lz) {
    for (var i = 0; i < RECTS.length; i++) {
      var r = RECTS[i];
      if (lx >= r.x0 && lx <= r.x1 && lz >= r.z0 && lz <= r.z1) return r;
    }
    return null;
  }
  /* Wall segments: for each rect side, the spans left after gaps. */
  function wallSegs() {
    var segs = [];
    RECTS.forEach(function (r) {
      function spans(lo, hi, gaps) {
        var out = [], cur = lo;
        (gaps || []).slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (gp) {
          if (gp[0] > cur) out.push([cur, gp[0]]);
          cur = Math.max(cur, gp[1]);
        });
        if (cur < hi) out.push([cur, hi]);
        return out;
      }
      spans(r.x0, r.x1, r.gaps.z0).forEach(function (s) { segs.push({ x0: s[0], x1: s[1], z0: r.z0 - 0.3, z1: r.z0 + 0.3, horiz: true, c: (s[0] + s[1]) / 2, w: s[1] - s[0], at: r.z0 }); });
      spans(r.x0, r.x1, r.gaps.z1).forEach(function (s) { segs.push({ x0: s[0], x1: s[1], z0: r.z1 - 0.3, z1: r.z1 + 0.3, horiz: true, c: (s[0] + s[1]) / 2, w: s[1] - s[0], at: r.z1 }); });
      spans(r.z0, r.z1, r.gaps.x0).forEach(function (s) { segs.push({ x0: r.x0 - 0.3, x1: r.x0 + 0.3, z0: s[0], z1: s[1], horiz: false, c: (s[0] + s[1]) / 2, w: s[1] - s[0], at: r.x0 }); });
      spans(r.z0, r.z1, r.gaps.x1).forEach(function (s) { segs.push({ x0: r.x1 - 0.3, x1: r.x1 + 0.3, z0: s[0], z1: s[1], horiz: false, c: (s[0] + s[1]) / 2, w: s[1] - s[0], at: r.x1 }); });
    });
    /* dedupe coincident segments (shared walls between neighbours) */
    var seen = {}, out = [];
    segs.forEach(function (s) {
      var k = s.x0 + ',' + s.z0 + ',' + s.x1 + ',' + s.z1;
      if (!seen[k]) { seen[k] = 1; out.push(s); }
    });
    return out;
  }
  var SLABS = {
    gateA: { x0: -2, z0: -38.6, x1: 2, z1: -37.4 },
    bossDoor: { x0: -3, z0: -78.6, x1: 3, z1: -77.4 },
    shortcutR5: { x0: 9, z0: -46, x1: 11, z1: -42 },
    shortcutR1: { x0: 9, z0: 26, x1: 11, z1: 30 }
  };
  var S = {
    built: false, inside: false, hp: 100, maxHp: 100,
    anchorRestored: false, guardiansDown: false, bossDown: false,
    cleared: false, drops: [], atkCd: 0, phase: 'anchor',
    monsters: [], projectiles: [], props: [], slabMeshes: {},
    currentOffer: null, startedAt: 0, repeatRun: false, dead: false
  };
  try { S.repeatRun = window.localStorage.getItem('espil_dungeon_grotto') === '1'; } catch (e) {}

  function gates() {
    return { gateA: S.anchorRestored, shortcut: S.anchorRestored, bossDoor: S.guardiansDown };
  }
  function publishWalls() {
    var solids = wallSegs().map(function (s) { var w = W(s.x0, s.z0); var w2 = W(s.x1, s.z1); return { x0: w.x, z0: w.z, x1: w2.x, z1: w2.z }; });
    var g = gates();
    if (!g.gateA) { var a = W(SLABS.gateA.x0, SLABS.gateA.z0), b = W(SLABS.gateA.x1, SLABS.gateA.z1); solids.push({ x0: a.x, z0: a.z, x1: b.x, z1: b.z }); }
    if (!g.bossDoor) { var c = W(SLABS.bossDoor.x0, SLABS.bossDoor.z0), d = W(SLABS.bossDoor.x1, SLABS.bossDoor.z1); solids.push({ x0: c.x, z0: c.z, x1: d.x, z1: d.z }); }
    if (!g.shortcut) {
      [SLABS.shortcutR5, SLABS.shortcutR1].forEach(function (sl) { var p = W(sl.x0, sl.z0), q = W(sl.x1, sl.z1); solids.push({ x0: p.x, z0: p.z, x1: q.x, z1: q.z }); });
    }
    window.__espilDungeonWalls = solids;
    if (S.slabMeshes.gateA) S.slabMeshes.gateA.visible = !g.gateA;
    if (S.slabMeshes.bossDoor) S.slabMeshes.bossDoor.visible = !g.bossDoor;
    if (S.slabMeshes.shortcutR5) S.slabMeshes.shortcutR5.visible = !g.shortcut;
    if (S.slabMeshes.shortcutR1) S.slabMeshes.shortcutR1.visible = !g.shortcut;
  }

  var CFG = {
    boar: { hp: 30, dmg: 5, range: 1.7, speed: 3.6, h: 1.35 },
    spitter: { hp: 45, dmg: 8, range: 9, hold: 5, speed: 2.6, ranged: true, h: 2.0 },
    /* Zealandia client brute height is 6.2 m (outdoor scale); the
       grotto rooms are 5.5 m tall, so brute kinds are capped here:
       guardian h=3.4, boss h=4.2. Recorded adaptation. */
    brute: { hp: 150, dmg: 18, range: 3.0, speed: 2.2, slam: true, h: 3.4 }
  };
  var SPAWNS = [
    { kind: 'boar', x: -4, z: 12 }, { kind: 'boar', x: 4, z: 10 },
    { kind: 'spitter', x: -5, z: -48 }, { kind: 'boar', x: 5, z: -50 },
    { kind: 'spitter', x: -6, z: -68, guardian: true }, { kind: 'spitter', x: 6, z: -68, guardian: true },
    { kind: 'brute', x: 0, z: -70, guardian: true },
    { kind: 'brute', x: 0, z: -88, boss: true, name: 'Grotto Warden', hp: 450, h: 4.2 }
  ];
  var manifest = null;
  function loadManifest(cb) {
    fetch('assets/dungeon/grotto/monsters/manifest.json').then(function (r) { return r.json(); }).then(function (j) { manifest = j; cb(); }).catch(function () { manifest = {}; cb(); });
  }
  function frameTex(kind, set, i) {
    var files = (manifest && manifest[kind] && manifest[kind][set]) || [];
    if (!files.length) return null;
    var f = files[Math.min(i, files.length - 1)];
    var key = kind + '/' + set + '/' + f;
    if (!frameTex.cache[key]) {
      var t = new THREE.TextureLoader().load('assets/dungeon/grotto/monsters/' + f);
      try { t.colorSpace = THREE.SRGBColorSpace; } catch (e) {}
      frameTex.cache[key] = t;
    }
    return frameTex.cache[key];
  }
  frameTex.cache = {};
  function frameCount(kind, set) { return (manifest && manifest[kind] && manifest[kind][set] || []).length; }

  function buildInterior(sc) {
    var g = new THREE.Group();
    var dirtTex = new THREE.TextureLoader().load('assets/dungeon/grotto/dirt.jpg');
    dirtTex.wrapS = dirtTex.wrapT = THREE.RepeatWrapping;
    dirtTex.repeat.set(10, 40);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 158), new THREE.MeshLambertMaterial({ map: dirtTex }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(A.x + 0, 0.02, A.z - 39);
    g.add(floor);
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(32, 158), new THREE.MeshBasicMaterial({ color: 0x14100d, side: THREE.DoubleSide }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(A.x + 0, 5.5, A.z - 39);
    g.add(ceil);
    var wallMat = new THREE.MeshLambertMaterial({ color: 0x4c4438 });
    wallSegs().forEach(function (s) {
      var w = s.x1 - s.x0, d = s.z1 - s.z0;
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, 5.5, d), wallMat);
      var c = W((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2);
      m.position.set(c.x, 2.75, c.z);
      g.add(m);
    });
    function slabMesh(key, sl, color) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(sl.x1 - sl.x0, 5.0, sl.z1 - sl.z0), new THREE.MeshLambertMaterial({ color: color }));
      var c = W((sl.x0 + sl.x1) / 2, (sl.z0 + sl.z1) / 2);
      m.position.set(c.x, 2.5, c.z);
      g.add(m);
      S.slabMeshes[key] = m;
    }
    slabMesh('gateA', SLABS.gateA, 0x5a5148);
    slabMesh('bossDoor', SLABS.bossDoor, 0x3c3630);
    slabMesh('shortcutR5', SLABS.shortcutR5, 0x5a5148);
    slabMesh('shortcutR1', SLABS.shortcutR1, 0x5a5148);
    /* simple rock ring around the outer boundary */
    var rockGeo = new THREE.IcosahedronGeometry(1.4, 0);
    var rockMat = new THREE.MeshLambertMaterial({ color: 0x575046 });
    var ring = new THREE.InstancedMesh(rockGeo, rockMat, 60);
    var mtx = new THREE.Matrix4();
    for (var i = 0; i < 60; i++) {
      var t = i / 60, px, pz;
      if (i % 2) { px = -16 + 32 * t; pz = (i % 4 < 2) ? 40 : -118; } else { px = (i % 4 < 2) ? -16 : 16; pz = -118 + 158 * t; }
      var wp = W(px, pz);
      mtx.makeTranslation(wp.x, 0.8, wp.z);
      ring.setMatrixAt(i, mtx);
    }
    g.add(ring);
    /* room lights (8 max) */
    var centres = [[0, 31], [0, 12], [0, -8], [0, -28], [0, -48], [0, -68], [0, -88], [0, -107]];
    centres.forEach(function (c) {
      var wp = W(c[0], c[1]);
      var li = new THREE.PointLight(0xffd9a0, 1.2, 26);
      li.position.set(wp.x, 4, wp.z);
      g.add(li);
    });
    var heart = W(0, -107);
    var tl = new THREE.PointLight(0x2affd8, 1.4, 18);
    tl.position.set(heart.x, 3, heart.z);
    g.add(tl);
    /* props (billboard cards) */
    function prop(file, lx, lz, h) {
      var tex = new THREE.TextureLoader().load('assets/dungeon/grotto/sprites/' + file);
      try { tex.colorSpace = THREE.SRGBColorSpace; } catch (e) {}
      var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
      var aspect = 1.0;
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), mat);
      var wp = W(lx, lz);
      mesh.position.set(wp.x, h / 2, wp.z);
      g.add(mesh);
      S.props.push(mesh);
      return mesh;
    }
    prop('a03_lore_stele.png', -5, 28, 2.6);
    prop('a07_grotto_chest.png', 5, -13, 1.4);
    prop('a05_key_stand.png', 0, -28, 1.9);
    function glow(lx, lz) {
      var wp = W(lx, lz);
      var d = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), new THREE.MeshBasicMaterial({ color: 0x1de9c3, transparent: true, opacity: 0.35 }));
      d.rotation.x = -Math.PI / 2; d.position.set(wp.x, 0.06, wp.z);
      g.add(d);
    }
    glow(0, -28); glow(0, -107);
    prop('a06_teal_crystals.png', -8, 18, 2.2); prop('a06_teal_crystals.png', 8, -54, 2.2); prop('a06_teal_crystals.png', -9, -74, 2.2);
    prop('a09_stalactites.png', -10, -82, 3); prop('a09_stalactites.png', 10, -94, 3);
    prop('a01_boss_door.png', 0, -78, 4.4);
    prop('a04_heart_pedestal.png', 0, -107, 3.2);
    S.exitPortalMesh = prop('a02_exit_portal.png', 0, -112, 3.4);
    S.exitPortalMesh.material.opacity = 0.25;
    sc.add(g);
    S.group = g;
  }

  function spawnMonsters() {
    SPAWNS.forEach(function (sp) {
      var cfg = CFG[sp.kind];
      var maxHp = sp.hp || cfg.hp;
      var h = sp.h || cfg.h;
      var idleFiles = (manifest && manifest[sp.kind] && manifest[sp.kind].idle) || [];
      var aspect = sp.kind === 'boar' ? (391 / 351) : sp.kind === 'brute' ? (437 / 363) : 1.0;
      var mat = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide });
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h), mat);
      var wp = W(sp.x, sp.z);
      mesh.position.set(wp.x, h / 2, wp.z);
      S.group.add(mesh);
      function barMat(color) { return new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide }); }
      var bg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.16), barMat(0x201a14));
      var fg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.12), barMat(0x7ee06a));
      bg.position.set(wp.x, h + 0.45, wp.z); fg.position.set(wp.x, h + 0.45, wp.z);
      S.group.add(bg); S.group.add(fg);
      S.monsters.push({
        kind: sp.kind, cfg: cfg, name: sp.name || sp.kind, boss: !!sp.boss, guardian: !!sp.guardian,
        x: wp.x, z: wp.z, spawnX: wp.x, spawnZ: wp.z, hp: maxHp, maxHp: maxHp,
        dead: false, mesh: mesh, mat: mat, bg: bg, fg: fg, h: h, aspect: aspect,
        anim: '', animT: 0, frame: -1, cd: 0, windup: -1, flashUntil: 0, deathAt: 0, room: roomOf(sp.x, sp.z)
      });
    });
  }
  function setAnim(m, name) {
    if (m.anim === name) return;
    m.anim = name; m.animT = 0; m.frame = -1;
  }
  function grant(name) {
    try {
      var a = JSON.parse(window.localStorage.getItem('espil_owned_items') || '[]');
      a.push(name);
      window.localStorage.setItem('espil_owned_items', JSON.stringify(a));
    } catch (e) {}
    S.drops.push(name);
    try { window.dispatchEvent(new CustomEvent('espil-guide', { detail: { type: 'monster-drop', items: [name] } })); } catch (e) {}
  }
  function playerDef() {
    var def = 0;
    try {
      var eq = JSON.parse(window.localStorage.getItem('espil_equipped') || 'null') || {};
      if (window.__espilGearWindow) {
        Object.keys(eq).forEach(function (k) {
          var it = window.__espilGearWindow.itemOf(eq[k]);
          if (it && it.def) def += it.def;
        });
      }
    } catch (e) {}
    return def;
  }
  function damagePlayer(dmg) {
    if (S.dead || !S.inside) return;
    var d = Math.max(1, dmg - playerDef());
    S.hp -= d;
    if (window.__espilDungeonHit) window.__espilDungeonHit();
    updateHud();
    if (S.hp <= 0) die();
  }
  function die() {
    S.dead = true;
    var ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .3s;z-index:99995;';
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.style.opacity = '1'; });
    setTimeout(function () {
      var cp = S.anchorRestored ? W(0, -28) : W(0, 34);
      if (window.__espilDungeonWarp) window.__espilDungeonWarp(cp.x, cp.z);
      S.hp = S.maxHp;
      S.monsters.forEach(function (m) {
        if (!m.dead) { m.x = m.spawnX; m.z = m.spawnZ; m.hp = m.maxHp; m.windup = -1; setAnim(m, 'idle'); }
      });
      S.projectiles.forEach(function (p) { S.group.remove(p.mesh); });
      S.projectiles = [];
      toast(S.anchorRestored ? 'You wake at the last anchor.' : 'You wake at the dungeon entrance.');
      ov.style.opacity = '0';
      setTimeout(function () { ov.remove(); S.dead = false; updateHud(); }, 350);
    }, 450);
  }
  function killMonster(m) {
    m.hp = 0; m.dead = true; m.deathAt = performance.now();
    setAnim(m, 'death');
    if (m.bg) m.bg.visible = false;
    if (m.fg) m.fg.visible = false;
    if (m.guardian) {
      var allDown = S.monsters.filter(function (x) { return x.guardian; }).every(function (x) { return x.dead; });
      if (allDown && !S.guardiansDown) {
        S.guardiansDown = true;
        grant('Copper Ring');
        publishWalls();
        toast('The guardians fall. A Copper Ring drops, and the boss door opens.');
        S.phase = 'boss';
      }
    }
    if (m.boss) {
      S.bossDown = true;
      grant('Iron Sword');
      toast('The Grotto Warden falls.');
      S.phase = 'heart';
    }
    updateHud();
  }
  function doAttack() {
    if (!S.inside || S.dead) return false;
    var now = performance.now();
    if (now < S.atkCd) return false;
    S.atkCd = now + 550;
    if (window.__espilDungeonAttack) window.__espilDungeonAttack();
    var ps = pose(); if (!ps) return true;
    var atk = [5, 5], reach = 2.6;
    try {
      var eq = JSON.parse(window.localStorage.getItem('espil_equipped') || 'null') || {};
      if (eq.weapon && window.__espilGearWindow) {
        var it = window.__espilGearWindow.itemOf(eq.weapon);
        if (it) {
          if (it.matk) atk = it.matk; else if (it.atk) atk = it.atk;
          if (it.app && (it.app.shape === 'bow' || it.app.shape === 'staff')) reach = 7;
        }
      }
    } catch (e) {}
    var best = null, bd = 1e9;
    S.monsters.forEach(function (m) {
      if (m.dead) return;
      var d = Math.hypot(m.x - ps.x, m.z - ps.z);
      if (d <= reach && d < bd) { bd = d; best = m; }
    });
    if (best) {
      var dmg = atk[0] + Math.floor(Math.random() * (atk[1] - atk[0] + 1));
      best.hp -= dmg;
      setAnim(best, 'hit');
      best.flashUntil = performance.now() + 120;
      best.mat.color.setHex(0xff6a5e);
      if (best.hp <= 0) killMonster(best);
    }
    return true;
  }

  /* ---------------- interactables ---------------- */
  function offers() {
    var ps = pose(); if (!ps) return null;
    var list = [];
    function add(id, label, lx, lz, r, fn) {
      var wp = W(lx, lz);
      var d = Math.hypot(ps.x - wp.x, ps.z - wp.z);
      if (d <= r) list.push({ id: id, label: label, fn: fn, d: d });
    }
    add('stele', 'Read the stele', -5, 28, 2.6, function () {
      toast(S.repeatRun ? 'The stele stands quiet. The grotto remembers you.' : 'A flooded shrine sleeps below. Restore its small anchor, and mind the guardians.');
    });
    if (!S.anchorRestored) add('anchor', 'Restore the small anchor', 0, -28, 2.6, function () {
      S.anchorRestored = true;
      publishWalls();
      S.phase = 'guardians';
      toast('The small anchor is restored. The way deeper opens.');
      updateHud();
    });
    if (S.bossDown && !S.cleared) add('heart', 'Touch the Ruin Heart', 0, -107, 2.6, function () {
      S.cleared = true;
      try { window.localStorage.setItem('espil_dungeon_grotto', '1'); } catch (e) {}
      if (S.exitPortalMesh) S.exitPortalMesh.material.opacity = 1;
      S.phase = 'leave';
      toast('The Ruin Heart wakes. The exit portal opens.');
      updateHud();
    });
    if (S.cleared) add('portal', 'Enter the exit portal', 0, -112, 2.6, function () { finish(true); });
    add('door', 'Leave the dungeon', 0, 38, 2.4, function () { finish(S.cleared); });
    list.sort(function (a, b) { return a.d - b.d; });
    return list[0] || null;
  }
  function doInteract() {
    var o = S.currentOffer || offers();
    if (o) { o.fn(); return true; }
    return false;
  }
  function finish(clearedFlag) {
    var p = panelBox('espil-dungeon-result', clearedFlag ? 'Cleared' : 'Run ended');
    line(p.card, clearedFlag ? 'The Sunken Grotto is cleared.' : 'The run ends here.');
    line(p.card, 'Drops: ' + (S.drops.length ? S.drops.join(', ') : 'None'));
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;margin-top:14px;';
    row.appendChild(mkBtn('Confirm', function () {
      if (window.opener) {
        try { window.opener.postMessage({ type: 'espil-dungeon-close' }, location.origin); } catch (e) {}
        window.close();
        /* if close() is blocked, fall back to the same-window exit */
        setTimeout(function () {
          if (window.__espilDungeonExitSpace) window.__espilDungeonExitSpace();
          S.inside = false;
          var r = el('espil-dungeon-result'); if (r) r.remove();
        }, 400);
      } else {
        if (window.__espilDungeonExitSpace) window.__espilDungeonExitSpace();
        S.inside = false;
        var r2 = el('espil-dungeon-result'); if (r2) r2.remove();
        toast('You step back onto the street.');
      }
    }));
    p.card.appendChild(row);
  }

  /* ---------------- HUD / chips ---------------- */
  var hudEl = null, hudFill = null, hudObj = null, useChip = null, useBtn = null, atkChip = null;
  function buildDom() {
    hudEl = document.createElement('div');
    hudEl.id = 'espil-dungeon-hud';
    hudEl.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99980;background:rgba(20,16,10,.82);color:#f7ecd4;border:1px solid #a97e46;border-radius:12px;padding:8px 16px;font-family:"Avenir Next","Segoe UI",sans-serif;text-align:center;min-width:240px;';
    var t = document.createElement('div'); t.textContent = 'Sunken Grotto'; t.style.cssText = 'font-weight:800;font-size:14px;';
    var barWrap = document.createElement('div');
    barWrap.style.cssText = 'height:10px;background:#3a2c1c;border-radius:5px;margin:6px 0;overflow:hidden;';
    hudFill = document.createElement('div');
    hudFill.style.cssText = 'height:100%;background:#7ee06a;width:100%;';
    barWrap.appendChild(hudFill);
    hudObj = document.createElement('div'); hudObj.style.cssText = 'font-size:12px;opacity:.9;';
    hudEl.appendChild(t); hudEl.appendChild(barWrap); hudEl.appendChild(hudObj);
    document.body.appendChild(hudEl);
    useChip = document.createElement('div');
    useChip.id = 'espil-dungeon-use';
    useChip.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:99980;display:none;';
    useBtn = mkBtn('Use', function () { doInteract(); });
    useChip.appendChild(useBtn);
    document.body.appendChild(useChip);
    atkChip = document.createElement('div');
    atkChip.id = 'espil-dungeon-atk';
    atkChip.style.cssText = 'position:fixed;right:22px;bottom:110px;z-index:99980;';
    atkChip.appendChild(mkBtn('ATK', function () { doAttack(); }));
    document.body.appendChild(atkChip);
    updateHud();
  }
  var OBJ = { anchor: 'Restore the small anchor', guardians: 'Defeat the guardians', boss: 'Face the Grotto Warden', heart: 'Touch the Ruin Heart', leave: 'Leave through the portal' };
  function updateHud() {
    if (!hudEl) return;
    hudFill.style.width = Math.max(0, (S.hp / S.maxHp) * 100) + '%';
    hudFill.style.background = S.hp <= 30 ? '#e05a4e' : '#7ee06a';
    hudObj.textContent = (OBJ[S.phase] || '') + '  ·  HP ' + Math.max(0, Math.ceil(S.hp)) + '/' + S.maxHp;
  }

  /* ---------------- main tick ---------------- */
  var lastT = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000 || 0));
    lastT = now;
    if (!S.built || !S.inside || dt <= 0) return;
    var ps = pose(); if (!ps) return;
    var cam = null;
    try { cam = window.__espilMapCameraObj ? window.__espilMapCameraObj() : null; } catch (e) {}
    var camX = cam ? cam.position.x : ps.x, camZ = cam ? cam.position.z : ps.z;
    /* billboard props */
    S.props.forEach(function (m) { m.rotation.y = Math.atan2(camX - m.position.x, camZ - m.position.z); });
    /* interact offer */
    var o = offers();
    S.currentOffer = o;
    if (o) { useBtn.textContent = o.label; useChip.style.display = 'block'; }
    else useChip.style.display = 'none';
    /* monsters */
    S.monsters.forEach(function (m) {
      if (m.dead) {
        if (m.deathAt && now - m.deathAt > 900) { m.mesh.visible = false; }
        else {
          var dn = frameCount(m.kind, 'death');
          var di = Math.min(dn - 1, Math.floor((now - m.deathAt) / 130));
          var dt2 = frameTex(m.kind, 'death', Math.max(0, di));
          if (dt2 && m.mat.map !== dt2) { m.mat.map = dt2; m.mat.needsUpdate = true; }
        }
        return;
      }
      var dx = ps.x - m.x, dz = ps.z - m.z;
      var dist = Math.hypot(dx, dz);
      var aggro = m.cfg.ranged ? 12 : 10;
      m.cd -= dt;
      if (m.flashUntil && now > m.flashUntil) { m.mat.color.setHex(0xffffff); m.flashUntil = 0; }
      if (m.windup >= 0) {
        m.windup -= dt;
        setAnim(m, m.cfg.slam ? 'aggro' : 'attack');
        if (m.windup < 0) {
          if (m.cfg.slam) { if (dist <= 3.4) damagePlayer(m.cfg.dmg); }
          else if (m.cfg.ranged) {
            var mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x9fe870 }));
            mesh.position.set(m.x, 1.4, m.z);
            S.group.add(mesh);
            S.projectiles.push({ mesh: mesh, x: m.x, z: m.z, tx: ps.x, tz: ps.z, dmg: m.cfg.dmg });
          } else if (dist <= m.cfg.range + 0.4) damagePlayer(m.cfg.dmg);
          m.cd = m.cfg.slam ? 2.2 : (m.cfg.ranged ? 1.8 : 1.2);
        }
      } else if (dist <= aggro) {
        var stopAt = m.cfg.ranged ? m.cfg.hold : m.cfg.range * 0.9;
        var moving = false;
        if (dist > stopAt) moving = true;
        else if (m.cfg.ranged && dist < 3.5) { dx = -dx; dz = -dz; moving = true; }
        if (moving) {
          var vx = dx / (dist || 1) * m.cfg.speed * dt, vz = dz / (dist || 1) * m.cfg.speed * dt;
          var nx = m.x + vx, nz = m.z + vz;
          if (m.room) {
            var wp = W(0, 0);
            var lx = nx - wp.x, lz = nz - wp.z;
            if (lx > m.room.x0 + 1 && lx < m.room.x1 - 1 && lz > m.room.z0 + 1 && lz < m.room.z1 - 1) { m.x = nx; m.z = nz; }
          } else { m.x = nx; m.z = nz; }
          setAnim(m, 'walk_front');
        } else {
          setAnim(m, dist <= (m.cfg.ranged ? m.cfg.range : m.cfg.range) ? 'idle' : 'idle');
          if (dist <= (m.cfg.ranged ? m.cfg.range : m.cfg.range) && m.cd <= 0) {
            m.windup = m.cfg.slam ? 0.8 : (m.cfg.ranged ? 0.35 : 0.35);
            setAnim(m, 'attack');
          }
        }
      } else setAnim(m, 'idle');
      /* animation frames */
      m.animT += dt;
      var setName = m.anim || 'idle';
      var n = frameCount(m.kind, setName);
      if (n > 0) {
        var fps = setName === 'idle' ? 4 : 8;
        var idx = Math.floor(m.animT * fps) % n;
        if (idx !== m.frame) {
          m.frame = idx;
          var tx = frameTex(m.kind, setName, idx);
          if (tx && m.mat.map !== tx) { m.mat.map = tx; m.mat.needsUpdate = true; }
        }
      }
      m.mesh.position.set(m.x, m.h / 2, m.z);
      m.mesh.rotation.y = Math.atan2(camX - m.x, camZ - m.z);
      var frac = Math.max(0, m.hp / m.maxHp);
      m.bg.position.set(m.x, m.h + 0.45, m.z); m.bg.rotation.y = m.mesh.rotation.y;
      m.fg.position.set(m.x, m.h + 0.45, m.z); m.fg.rotation.y = m.mesh.rotation.y;
      m.fg.scale.x = Math.max(0.001, frac);
    });
    /* projectiles */
    for (var i = S.projectiles.length - 1; i >= 0; i--) {
      var p = S.projectiles[i];
      var pdx = p.tx - p.x, pdz = p.tz - p.z;
      var pd = Math.hypot(pdx, pdz);
      var step = 14 * dt;
      if (pd <= step + 0.1) {
        if (Math.hypot(ps.x - p.x, ps.z - p.z) < 1.6 || Math.hypot(ps.x - p.tx, ps.z - p.tz) < 0.7) damagePlayer(p.dmg);
        S.group.remove(p.mesh); S.projectiles.splice(i, 1);
        continue;
      }
      p.x += pdx / pd * step; p.z += pdz / pd * step;
      p.mesh.position.set(p.x, 1.4, p.z);
      if (Math.hypot(ps.x - p.x, ps.z - p.z) < 0.7) { damagePlayer(p.dmg); S.group.remove(p.mesh); S.projectiles.splice(i, 1); }
    }
  }

  /* ---------------- boot ---------------- */
  window.__espilDungeonGrotto = {
    mode: 'child',
    state: function () {
      return {
        mode: 'child', phase: S.phase, inside: !!(window.__espilInside && window.__espilInside.dungeon),
        pose: pose(), hp: S.hp, anchorRestored: S.anchorRestored, guardiansDown: S.guardiansDown,
        bossDown: S.bossDown, cleared: S.cleared, drops: S.drops.slice(), gates: gates(),
        monsters: S.monsters.map(function (m) { return { kind: m.kind, name: m.name, hp: Math.max(0, m.hp), dead: m.dead, x: m.x, z: m.z }; })
      };
    },
    attack: function () { return doAttack(); },
    interact: function () { return doInteract(); },
    warpTo: function (lx, lz) { var wp = W(lx, lz); if (window.__espilDungeonWarp) window.__espilDungeonWarp(wp.x, wp.z); }
  };
  document.addEventListener('keydown', function (e) {
    if (!S.inside) return;
    if (e.key === 'j' || e.key === 'J') doAttack();
    if (e.key === 'e' || e.key === 'E') doInteract();
  });
  var bootTimer = setInterval(function () {
    var ps = pose();
    if (!ps || !document.body.classList.contains('in-map')) return;
    var sc = sceneOf(); if (!sc) return;
    clearInterval(bootTimer);
    loadManifest(function () {
      buildInterior(sc);
      spawnMonsters();
      publishWalls();
      var rectW = W(-16, -118), rectW2 = W(16, 40);
      window.__espilDungeonRect = { x0: rectW.x, z0: rectW.z, x1: rectW2.x, z1: rectW2.z };
      var spawn = W(0, 32), door = W(0, 36);
      window.__espilDungeonDoor = door;
      if (window.__espilDungeonEnterSpace) {
        window.__espilDungeonEnterSpace({ spawn: spawn, door: door, name: 'Sunken Grotto', street: { x: 730, z: -724 } });
      }
      S.built = true; S.inside = true; S.startedAt = Date.now();
      buildDom();
      requestAnimationFrame(tick);
    });
  }, 400);
})();
