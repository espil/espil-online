/* __espilDungeons v1 - Dungeons shortcut page (Han 2026-12-19:
   "I don't see any dungeons or anything, so maybe get a dungeons
   shortcut page where I can enter dungeons"). A game-style HUD
   button opens a centred page listing the named dungeons.
   Sunken Grotto has real web content (modules/dungeon-grotto.js,
   built in the app-dungeons staging package from Zealandia
   parts): its Enter writes the dungeon handoff and opens the
   dungeon child window at /vancouver/dungeon-grotto/, exactly
   like that module's own street panel. Emberdeep and Drowned
   Vault have no web content yet: they are listed by name with
   their Enter honestly disabled as "Not yet open" - no dead
   button, no fake scene. English UI text only. Street mode
   only: inert inside any place-space child window. */
(function () {
  'use strict';
  var mark = null;
  try { mark = JSON.parse(sessionStorage.getItem('espil_store_space_v1') || 'null'); } catch (e) {}
  if (mark && mark.slug) return; /* place-space children never get the shortcut */

  var DUNGEONS = [
    { id: 'grotto', name: 'Sunken Grotto', sub: 'Recommended level 1-4 · Solo', open: true, clearedKey: 'espil_dungeon_grotto' },
    { id: 'emberdeep', name: 'Emberdeep', sub: 'Not yet open', open: false },
    { id: 'drowned-vault', name: 'Drowned Vault', sub: 'Not yet open', open: false }
  ];

  function toast(msg) { if (window.__espilToast) window.__espilToast(msg); }
  function mkBtn(label, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.style.cssText = 'min-height:48px;min-width:48px;padding:10px 18px;border-radius:10px;border:1px solid #a97e46;background:#f7ecd4;color:#3a2a18;font:600 15px "Avenir Next","Segoe UI",sans-serif;cursor:pointer;';
    if (fn) b.addEventListener('click', fn);
    return b;
  }

  /* ---- HUD shortcut button ------------------------------------ */
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'espil-dungeons-btn';
  btn.setAttribute('aria-label', 'Dungeons');
  btn.innerHTML = '<span style="font-size:22px;line-height:1">⚔️</span><span style="font:800 9px/1.2 \'Manrope\',sans-serif;letter-spacing:.04em">DUNGEONS</span>';
  btn.style.cssText = 'position:fixed;left:12px;top:132px;z-index:99970;width:64px;height:64px;border-radius:50%;' +
    'border:2px solid rgba(255,233,168,.55);background:radial-gradient(circle at 35% 30%,rgba(96,66,28,.92),rgba(38,24,10,.94));' +
    'color:#ffe9a8;display:none;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.4);padding:0;';
  btn.addEventListener('click', function () { openPage(); });
  document.body.appendChild(btn);
  /* visible only in-map (the monolith owns body.in-map) */
  setInterval(function () {
    var inMap = document.body && document.body.classList.contains('in-map');
    btn.style.display = inMap ? 'flex' : 'none';
  }, 500);

  /* ---- the shortcut page --------------------------------------- */
  var pageOpen = false;
  function closePage() {
    pageOpen = false;
    var p = document.getElementById('espil-dungeons-page');
    if (p) p.remove();
  }
  function enterGrotto() {
    var iid = (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).slice(0, 8);
    try { window.localStorage.setItem('espil_dungeon_handoff_v1', JSON.stringify({ dungeonId: 'grotto', instanceId: iid, members: ['self'], at: Date.now() })); } catch (e) {}
    var w = window.open('/vancouver/dungeon-grotto/', '_blank');
    closePage();
    if (!w) toast('Your browser blocked the dungeon window. Allow popups for this site and try again.');
  }
  function openPage() {
    if (pageOpen) { closePage(); return; }
    pageOpen = true;
    var root = document.createElement('div');
    root.id = 'espil-dungeons-page';
    root.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(10,8,5,.55);z-index:99990;';
    var card = document.createElement('div');
    card.style.cssText = 'background:#f7ecd4;color:#3a2a18;border:2px solid #a97e46;border-radius:14px;padding:22px 26px;max-width:380px;width:88vw;box-shadow:0 12px 40px rgba(0,0,0,.5);font-family:"Avenir Next","Segoe UI",sans-serif;max-height:86vh;overflow:auto;';
    var h = document.createElement('div');
    h.textContent = 'Dungeons';
    h.style.cssText = 'font-weight:800;font-size:22px;letter-spacing:.04em;margin-bottom:12px;text-align:center;';
    card.appendChild(h);
    DUNGEONS.forEach(function (d) {
      var row = document.createElement('div');
      row.setAttribute('data-dungeon', d.id);
      row.style.cssText = 'border:1px solid #c9a86a;border-radius:10px;padding:12px 14px;margin:10px 0;background:rgba(255,251,240,.65);';
      var nm = document.createElement('div');
      nm.textContent = d.name;
      nm.style.cssText = 'font-weight:800;font-size:17px;';
      row.appendChild(nm);
      var sub = document.createElement('div');
      sub.textContent = d.sub;
      sub.style.cssText = 'font-size:13px;margin:3px 0 10px;opacity:.85;';
      row.appendChild(sub);
      if (d.open && d.clearedKey) {
        var cleared = false;
        try { cleared = window.localStorage.getItem(d.clearedKey) === '1'; } catch (e) {}
        if (cleared) {
          var badge = document.createElement('div');
          badge.textContent = 'Cleared';
          badge.style.cssText = 'font-size:13px;font-weight:800;color:#2e7d4f;margin:-4px 0 8px;';
          row.appendChild(badge);
        }
      }
      if (d.open) {
        row.appendChild(mkBtn('Enter', function () { if (d.id === 'grotto') enterGrotto(); }));
      } else {
        var dis = mkBtn('Not yet open', null);
        dis.disabled = true;
        dis.setAttribute('aria-disabled', 'true');
        dis.style.cssText += 'opacity:.45;cursor:not-allowed;filter:grayscale(.6);';
        row.appendChild(dis);
      }
      card.appendChild(row);
    });
    var closeRow = document.createElement('div');
    closeRow.style.cssText = 'display:flex;justify-content:center;margin-top:14px;';
    closeRow.appendChild(mkBtn('Close', closePage));
    card.appendChild(closeRow);
    root.appendChild(card);
    root.addEventListener('pointerdown', function (e) { if (e.target === root) closePage(); });
    document.body.appendChild(root);
  }
  document.addEventListener('keydown', function (e) {
    if (pageOpen && (e.key === 'Escape' || e.key === 'Esc')) closePage();
  });

  window.__espilDungeons = {
    open: openPage,
    close: closePage,
    state: function () {
      return {
        open: pageOpen,
        buttonVisible: btn.style.display !== 'none',
        list: DUNGEONS.map(function (d) { return { id: d.id, name: d.name, open: d.open }; })
      };
    }
  };
})();
