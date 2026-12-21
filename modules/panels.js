/* __espilGearWindow v3 - EverPlanet-style character window + bag.
   Successor of __espilPanels v1 (same storage keys, purchase
   mirror, P-key ownership and window.__espilGear surface): the
   profile (P) carries 13 equipment slots around the character,
   a separate fashion (치장) layer, and the EverPlanet stat
   blocks (기본 능력치 / 주요 능력치); the inventory (I) is a
   bag with category tabs, an icon grid and an item detail pane.
   v2 (Han, UI room 2026-11-04): the preview was the EP
   customizer's 2D part-frame composite. v3 (Han decision,
   2026-11-18, option A first): the preview is the player's REAL
   avatar - the verified gate-preview pattern transplanted (own
   small stage, game builders for chibi / KayKit, own loaders for
   master / Lunaris, saved-character selection, RAF only while
   open); the stat box shows only numbers the combat code really
   consumes. Both windows wear the brown-gradient concept
   (logwood image removed 2026-12-05 on Han's order).
   Spec: ~/workspace/ui-room/gear/SPEC.md.
   __espilGearWindow END */
(function () {
  'use strict';

  /* ---------------- storage (v1-compatible keys) ---------------- */
  var LS_OWN = 'espil_owned_items';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function getJSON(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function setJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function ownedList() { var a = getJSON(LS_OWN, []); return Array.isArray(a) ? a : []; }
  function saveOwned(a) { setJSON(LS_OWN, a); }
  function ownedCounts() { var m = {}, order = []; ownedList().forEach(function (n) { if (!(n in m)) order.push(n); m[n] = (m[n] || 0) + 1; }); return order.map(function (n) { return { name: n, n: m[n] }; }); }

  /* ---------------- slots ---------------- */
  var SLOT_DEFS = [
    { key: 'head',     kr: 'Hat',   col: 'L' },
    { key: 'earring',  kr: 'Earring', col: 'L' },
    { key: 'necklace', kr: 'Necklace', col: 'L' },
    { key: 'glove',    kr: 'Gloves',   col: 'L' },
    { key: 'cape',     kr: 'Cape',   col: 'L' },
    { key: 'top',      kr: 'Top',   col: 'R' },
    { key: 'bottom',   kr: 'Bottom',   col: 'R' },
    { key: 'shoes',    kr: 'Shoes',   col: 'R' },
    { key: 'belt',     kr: 'Belt',   col: 'R' },
    { key: 'pet',      kr: 'Pet',     col: 'R' },
    { key: 'weapon',   kr: 'Weapon',   col: 'B' },
    { key: 'ring1',    kr: 'Ring',   col: 'B' },
    { key: 'ring2',    kr: 'Ring',   col: 'B' }
  ];
  var SLOT_KR = {}; SLOT_DEFS.forEach(function (s) { SLOT_KR[s.key] = s.kr; });
  var SLOT_RE = [
    ['weapon', /sword|blade|bow|staff|wand|axe|dagger|spear|hammer|mace|gun|pistol|검|지팡이|활|단검/i],
    ['head', /hat|helm|hood|cap|crown|circlet|모자|투구|후드/i],
    ['top', /armor|armour|robe|coat|shirt|vest|outfit|suit|tunic|상의|갑옷|로브/i],
    ['bottom', /pants|trousers|skirt|하의|바지/i],
    ['shoes', /shoes|boots|boots|신발|부츠/i],
    ['glove', /glove|gauntlet|장갑/i],
    ['cape', /cape|cloak|망토/i],
    ['earring', /earring|귀걸이/i],
    ['necklace', /necklace|amulet|pendant|목걸이/i],
    ['belt', /belt|벨트/i],
    ['pet', /pet|펫/i],
    ['ring', /ring|반지/i],
    ['accessory', /charm|bracelet|gem/i]
  ];
  function slotOf(name) {
    var it = DB_LOOKUP[String(name).toLowerCase()];
    if (it) return it.slot;
    for (var i = 0; i < SLOT_RE.length; i++) if (SLOT_RE[i][1].test(name)) return SLOT_RE[i][0];
    return null;
  }

  /* ---------------- item DB ----------------
     app: {shape, c1, c2} - appearance descriptor for the preview
     painter and the bag icons. stats fields: str acc int dex vit
     wil; atk / matk are [min, max] ranges on weapons. */
  var GRADES = { 'Common': '#b8c4c9', 'Fine': '#79c26a', 'Rare': '#5ea9e6', 'Epic': '#b07fe8', 'Legend': '#f2a93b' };
  var DB = [
    { name: 'Worn Wooden Sword', kr: '낡은 목검', slot: 'weapon', kind: 'equip', element: 'neutral', grade: 'Common', atk: [3, 7], def: 0, mdef: 0, price: 30, ep: { weapon: 'greatsword' }, app: { shape: 'sword', c1: '#b08954', c2: '#7a5a34' }, desc: 'A wooden sword carved for practice. Light and easy in the hand.' },
    { name: 'Practice Staff', kr: '연습용 지팡이', slot: 'weapon', kind: 'equip', element: 'neutral', grade: 'Common', matk: [4, 9], int: 2, def: 0, mdef: 0, price: 35, ep: { weapon: 'staff' }, app: { shape: 'staff', c1: '#8a6844', c2: '#57a7e8' }, desc: 'A practice staff with a small mana stone set into its tip.' },
    { name: 'Iron Sword', kr: '철검', slot: 'weapon', kind: 'equip', element: 'neutral', grade: 'Fine', atk: [9, 15], str: 2, def: 0, mdef: 0, price: 140, ep: { weapon: 'greatsword' }, app: { shape: 'sword', c1: '#cfd8de', c2: '#5d6d78' }, desc: 'A sturdily forged iron sword. Well balanced.' },
    { name: 'Hunter Bow', kr: '사냥꾼 활', slot: 'weapon', kind: 'equip', element: 'neutral', grade: 'Fine', atk: [7, 13], acc: 4, dex: 2, def: 0, mdef: 0, price: 130, ep: { weapon: 'bow' }, app: { shape: 'bow', c1: '#8a6844', c2: '#e8e0cc' }, desc: 'A sturdy bow favored by hunters.' },
    { name: 'Silver Dagger', kr: '은 단검', slot: 'weapon', kind: 'equip', element: 'neutral', grade: 'Rare', atk: [11, 17], dex: 3, acc: 3, def: 0, mdef: 0, price: 320, ep: { weapon: 'dagger' }, app: { shape: 'dagger', c1: '#e8eef2', c2: '#7a4a8c' }, desc: 'A dagger edged in silver. Fast and quiet.' },
    { name: 'Ember Saber', kr: '불꽃 세이버', slot: 'weapon', kind: 'equip', element: 'fire', grade: 'Rare', atk: [13, 19], str: 2, def: 0, mdef: 0, price: 520, ep: { weapon: 'greatsword' }, app: { shape: 'sword', c1: '#e86a3a', c2: '#8f2f1a' }, desc: 'A saber wreathed in flame along its edge. It burns red, true to its name.' },
    { name: 'Frostbrand', kr: '서리검 프로스트브랜드', slot: 'weapon', kind: 'equip', element: 'water', grade: 'Rare', atk: [12, 18], int: 2, def: 0, mdef: 0, price: 540, ep: { weapon: 'ice_sword' }, app: { shape: 'sword', c1: '#bfe9ff', c2: '#4f9cf2' }, desc: 'A frost-edged sword that freezes whatever it touches.' },
    { name: 'Storm Bow', kr: '폭풍 활', slot: 'weapon', kind: 'equip', element: 'wind', grade: 'Epic', atk: [15, 22], dex: 4, acc: 4, def: 0, mdef: 0, price: 890, ep: { weapon: 'bow' }, app: { shape: 'bow', c1: '#7dfce6', c2: '#2e8b74' }, desc: 'A bow said to make the wind sing when its string is drawn.' },
    { name: 'Thorn Staff', kr: '가시 지팡이', slot: 'weapon', kind: 'equip', element: 'earth', grade: 'Fine', matk: [10, 16], int: 4, def: 0, mdef: 0, price: 460, ep: { weapon: 'staff' }, app: { shape: 'staff', c1: '#6a8a4a', c2: '#58c96b' }, desc: 'A staff entwined with thorny vines. The energy of the earth dwells in it.' },
    { name: 'Moon Dagger', kr: '달빛 단검', slot: 'weapon', kind: 'equip', element: 'dark', grade: 'Epic', atk: [16, 23], dex: 5, acc: 3, def: 0, mdef: 0, price: 920, ep: { weapon: 'dagger' }, app: { shape: 'dagger', c1: '#8f6fc9', c2: '#3a2a5e' }, desc: 'A dagger forged from gathered moonlight. It shines brighter in the dark.' },
    { name: 'Dawn Blade', kr: '새벽검', slot: 'weapon', kind: 'equip', element: 'light', grade: 'Legend', atk: [19, 27], str: 4, wil: 2, def: 0, mdef: 0, price: 1600, ep: { weapon: 'greatsword' }, app: { shape: 'sword', c1: '#ffd23c', c2: '#f28ad0' }, desc: 'A sword holding the light of dawn. Its majesty befits its legendary grade.' },
    { name: 'Service Pistol', kr: '서비스 피스톨', slot: 'weapon', kind: 'equip', element: 'neutral', grade: 'Fine', atk: [8, 13], def: 0, mdef: 0, price: 900, app: { shape: 'gun', c1: '#cfd8de', c2: '#3a3f45' }, desc: 'A plain, dependable sidearm. It answers fast and asks for nothing in return.' },
    { name: 'Cloth Cap', kr: '천 모자', slot: 'head', kind: 'equip', grade: 'Common', def: 2, mdef: 0, price: 20, app: { shape: 'cap', c1: '#c95f4f', c2: '#8f3a30' }, desc: 'A cap made of soft cloth.' },
    { name: 'Leather Hood', kr: '가죽 후드', slot: 'head', kind: 'equip', grade: 'Fine', def: 4, mdef: 1, dex: 1, price: 90, app: { shape: 'hood', c1: '#7a5a34', c2: '#54401f' }, desc: 'A leather hood that keeps out wind and rain.' },
    { name: 'Knight Helm', kr: '기사단 투구', slot: 'head', kind: 'equip', grade: 'Rare', def: 8, mdef: 2, vit: 2, price: 300, app: { shape: 'helm', c1: '#c7d0d6', c2: '#8f2f2f' }, desc: 'A helm engraved with the knight order’s emblem.' },
    { name: 'Traveler Top', kr: '여행자 상의', slot: 'top', kind: 'equip', grade: 'Common', def: 4, mdef: 1, price: 40, ep: { upper: 'leather' }, app: { shape: 'shirt', c1: '#57a773', c2: '#3c7a52' }, desc: 'A traveler’s top that holds up on long roads.' },
    { name: 'Padded Armor', kr: '누비 갑옷', slot: 'top', kind: 'equip', grade: 'Fine', def: 9, mdef: 2, vit: 2, price: 180, ep: { upper: 'plate' }, app: { shape: 'armor', c1: '#7d8a94', c2: '#4d565e' }, desc: 'Thickly padded armor. It absorbs impacts well.' },
    { name: 'Mage Robe', kr: '마법 로브', slot: 'top', kind: 'equip', grade: 'Rare', def: 6, mdef: 6, int: 5, price: 340, ep: { upper: 'default' }, app: { shape: 'robe', c1: '#6a4a9e', c2: '#422a6e' }, desc: 'A robe woven with threads of mana.' },
    { name: 'Traveler Bottom', kr: '여행자 하의', slot: 'bottom', kind: 'equip', grade: 'Common', def: 3, mdef: 0, price: 35, app: { shape: 'pants', c1: '#5d6d78', c2: '#3e4a52' }, desc: 'Traveler’s bottoms with sturdy knees.' },
    { name: 'Leather Pants', kr: '가죽 바지', slot: 'bottom', kind: 'equip', grade: 'Fine', def: 6, mdef: 1, dex: 1, price: 120, app: { shape: 'pants', c1: '#7a5a34', c2: '#54401f' }, desc: 'Pants made of tough leather.' },
    { name: 'Leather Shoes', kr: '가죽 신발', slot: 'shoes', kind: 'equip', grade: 'Common', def: 2, mdef: 0, dex: 1, price: 25, app: { shape: 'boots', c1: '#8a6844', c2: '#5d4630' }, desc: 'Leather shoes that fit your feet well.' },
    { name: 'Swift Boots', kr: '신속의 부츠', slot: 'shoes', kind: 'equip', grade: 'Rare', def: 5, mdef: 2, dex: 5, acc: 2, price: 310, app: { shape: 'boots', c1: '#3f7fbf', c2: '#274d75' }, desc: 'Boots that make your steps lighter.' },
    { name: 'Work Gloves', kr: '작업 장갑', slot: 'glove', kind: 'equip', grade: 'Common', def: 1, mdef: 0, str: 1, price: 15, app: { shape: 'glove', c1: '#a8a29a', c2: '#6e6a63' }, desc: 'Work gloves with thick palms.' },
    { name: 'Old Cape', kr: '낡은 망토', slot: 'cape', kind: 'equip', grade: 'Common', def: 2, mdef: 1, price: 45, app: { shape: 'cape', c1: '#7a6a58', c2: '#54483a' }, desc: 'An old cape you have grown fond of.' },
    { name: 'Copper Ring', kr: '구리 반지', slot: 'ring', kind: 'equip', grade: 'Common', def: 0, mdef: 0, acc: 2, price: 25, app: { shape: 'ring', c1: '#c47b4a', c2: '#8f5630' }, desc: 'A plain copper ring.' },
    { name: 'Silver Ring', kr: '은 반지', slot: 'ring', kind: 'equip', grade: 'Fine', def: 0, mdef: 2, int: 3, wil: 1, price: 150, app: { shape: 'ring', c1: '#dfe6ea', c2: '#57a7e8' }, desc: 'A silver ring with a soft shine.' },
    { name: 'Shell Necklace', kr: '조개 목걸이', slot: 'necklace', kind: 'equip', grade: 'Common', def: 0, mdef: 1, wil: 2, price: 30, app: { shape: 'necklace', c1: '#e8dcc8', c2: '#e88ca0' }, desc: 'A necklace strung from seaside shells.' },
    { name: 'Pearl Earring', kr: '진주 귀걸이', slot: 'earring', kind: 'equip', grade: 'Fine', def: 0, mdef: 1, acc: 2, int: 1, price: 110, app: { shape: 'earring', c1: '#f2ead8', c2: '#cfc4a8' }, desc: 'An earring set with a small pearl.' },
    { name: 'Leather Belt', kr: '가죽 벨트', slot: 'belt', kind: 'equip', grade: 'Common', def: 2, mdef: 0, vit: 1, price: 20, app: { shape: 'belt', c1: '#7a5a34', c2: '#c9a227' }, desc: 'A leather belt with a sturdy buckle.' },
    { name: 'Mochi Pet', kr: '모찌 펫', slot: 'pet', kind: 'equip', grade: 'Rare', def: 0, mdef: 0, wil: 3, price: 500, app: { shape: 'pet', c1: '#f2b8c6', c2: '#e88ca0' }, desc: 'A soft little friend. It always follows at your side.' },
    { name: 'Worn Iron Shard', kr: '낡은 철 파편', slot: null, kind: 'mat', grade: 'Common', matLine: 'weapon', matGrade: 'white', def: 0, mdef: 0, price: 10, app: { shape: 'shard', c1: '#e8e8e8', c2: '#4a4238' }, desc: 'Weapon crafting material (white).' },
    { name: 'Brass Shard', kr: '황동 파편', slot: null, kind: 'mat', grade: 'Common', matLine: 'weapon', matGrade: 'yellow', def: 0, mdef: 0, price: 15, app: { shape: 'shard', c1: '#f2d54b', c2: '#4a4238' }, desc: 'Weapon crafting material (yellow).' },
    { name: 'Copper Ingot', kr: '구리 주괴', slot: null, kind: 'mat', grade: 'Fine', matLine: 'weapon', matGrade: 'green', def: 0, mdef: 0, price: 25, app: { shape: 'shard', c1: '#58c96b', c2: '#4a4238' }, desc: 'Weapon crafting material (green).' },
    { name: 'Steel Ingot', kr: '강철 주괴', slot: null, kind: 'mat', grade: 'Rare', matLine: 'weapon', matGrade: 'blue', def: 0, mdef: 0, price: 45, app: { shape: 'shard', c1: '#4f9cf2', c2: '#4a4238' }, desc: 'Weapon crafting material (blue).' },
    { name: 'Mithril Shard', kr: '미스릴 파편', slot: null, kind: 'mat', grade: 'Epic', matLine: 'weapon', matGrade: 'purple', def: 0, mdef: 0, price: 85, app: { shape: 'shard', c1: '#a86fe0', c2: '#4a4238' }, desc: 'Weapon crafting material (purple).' },
    { name: 'Dragonsteel Shard', kr: '용강 파편', slot: null, kind: 'mat', grade: 'Epic', matLine: 'weapon', matGrade: 'red', def: 0, mdef: 0, price: 140, app: { shape: 'shard', c1: '#e04b4b', c2: '#4a4238' }, desc: 'Weapon crafting material (red).' },
    { name: 'Sunsteel Shard', kr: '태양강 파편', slot: null, kind: 'mat', grade: 'Legend', matLine: 'weapon', matGrade: 'gold', def: 0, mdef: 0, price: 220, app: { shape: 'shard', c1: '#f2b63c', c2: '#4a4238' }, desc: 'Weapon crafting material (gold).' },
    { name: 'Lunaris Shard', kr: '루나리스 파편', slot: null, kind: 'mat', grade: 'Legend', matLine: 'weapon', matGrade: 'pink', def: 0, mdef: 0, price: 350, app: { shape: 'shard', c1: '#f28ad0', c2: '#4a4238' }, desc: 'Weapon crafting material (pink).' },
    { name: 'Worn Hide Scrap', kr: '낡은 가죽 조각', slot: null, kind: 'mat', grade: 'Common', matLine: 'armour', matGrade: 'white', def: 0, mdef: 0, price: 10, app: { shape: 'plate', c1: '#e8e8e8', c2: '#4a4238' }, desc: 'Armor crafting material (white).' },
    { name: 'Brass Stud', kr: '황동 징', slot: null, kind: 'mat', grade: 'Common', matLine: 'armour', matGrade: 'yellow', def: 0, mdef: 0, price: 15, app: { shape: 'plate', c1: '#f2d54b', c2: '#4a4238' }, desc: 'Armor crafting material (yellow).' },
    { name: 'Copper Plate', kr: '구리 판', slot: null, kind: 'mat', grade: 'Fine', matLine: 'armour', matGrade: 'green', def: 0, mdef: 0, price: 25, app: { shape: 'plate', c1: '#58c96b', c2: '#4a4238' }, desc: 'Armor crafting material (green).' },
    { name: 'Steel Plate', kr: '강철 판', slot: null, kind: 'mat', grade: 'Rare', matLine: 'armour', matGrade: 'blue', def: 0, mdef: 0, price: 45, app: { shape: 'plate', c1: '#4f9cf2', c2: '#4a4238' }, desc: 'Armor crafting material (blue).' },
    { name: 'Mithril Plate', kr: '미스릴 판', slot: null, kind: 'mat', grade: 'Epic', matLine: 'armour', matGrade: 'purple', def: 0, mdef: 0, price: 85, app: { shape: 'plate', c1: '#a86fe0', c2: '#4a4238' }, desc: 'Armor crafting material (purple).' },
    { name: 'Dragon Scale', kr: '용 비늘', slot: null, kind: 'mat', grade: 'Epic', matLine: 'armour', matGrade: 'red', def: 0, mdef: 0, price: 140, app: { shape: 'plate', c1: '#e04b4b', c2: '#4a4238' }, desc: 'Armor crafting material (red).' },
    { name: 'Sunsteel Plate', kr: '태양강 판', slot: null, kind: 'mat', grade: 'Legend', matLine: 'armour', matGrade: 'gold', def: 0, mdef: 0, price: 220, app: { shape: 'plate', c1: '#f2b63c', c2: '#4a4238' }, desc: 'Armor crafting material (gold).' },
    { name: 'Lunaris Silk', kr: '루나리스 실크', slot: null, kind: 'mat', grade: 'Legend', matLine: 'armour', matGrade: 'pink', def: 0, mdef: 0, price: 350, app: { shape: 'plate', c1: '#f28ad0', c2: '#4a4238' }, desc: 'Armor crafting material (pink).' },
    { name: 'Cracked Bead', kr: '금이 간 구슬', slot: null, kind: 'mat', grade: 'Common', matLine: 'accessory', matGrade: 'white', def: 0, mdef: 0, price: 10, app: { shape: 'bead', c1: '#e8e8e8', c2: '#4a4238' }, desc: 'Accessory crafting material (white).' },
    { name: 'Brass Charm', kr: '황동 부적', slot: null, kind: 'mat', grade: 'Common', matLine: 'accessory', matGrade: 'yellow', def: 0, mdef: 0, price: 15, app: { shape: 'bead', c1: '#f2d54b', c2: '#4a4238' }, desc: 'Accessory crafting material (yellow).' },
    { name: 'Jade Bead', kr: '비취 구슬', slot: null, kind: 'mat', grade: 'Fine', matLine: 'accessory', matGrade: 'green', def: 0, mdef: 0, price: 25, app: { shape: 'bead', c1: '#58c96b', c2: '#4a4238' }, desc: 'Accessory crafting material (green).' },
    { name: 'Sapphire Bead', kr: '사파이어 구슬', slot: null, kind: 'mat', grade: 'Rare', matLine: 'accessory', matGrade: 'blue', def: 0, mdef: 0, price: 45, app: { shape: 'bead', c1: '#4f9cf2', c2: '#4a4238' }, desc: 'Accessory crafting material (blue).' },
    { name: 'Amethyst Bead', kr: '자수정 구슬', slot: null, kind: 'mat', grade: 'Epic', matLine: 'accessory', matGrade: 'purple', def: 0, mdef: 0, price: 85, app: { shape: 'bead', c1: '#a86fe0', c2: '#4a4238' }, desc: 'Accessory crafting material (purple).' },
    { name: 'Ruby Bead', kr: '루비 구슬', slot: null, kind: 'mat', grade: 'Epic', matLine: 'accessory', matGrade: 'red', def: 0, mdef: 0, price: 140, app: { shape: 'bead', c1: '#e04b4b', c2: '#4a4238' }, desc: 'Accessory crafting material (red).' },
    { name: 'Topaz Bead', kr: '토파즈 구슬', slot: null, kind: 'mat', grade: 'Legend', matLine: 'accessory', matGrade: 'gold', def: 0, mdef: 0, price: 220, app: { shape: 'bead', c1: '#f2b63c', c2: '#4a4238' }, desc: 'Accessory crafting material (gold).' },
    { name: 'Lunaris Bead', kr: '루나리스 구슬', slot: null, kind: 'mat', grade: 'Legend', matLine: 'accessory', matGrade: 'pink', def: 0, mdef: 0, price: 350, app: { shape: 'bead', c1: '#f28ad0', c2: '#4a4238' }, desc: 'Accessory crafting material (pink).' },
    { name: 'Revival Potion', kr: '부활 포션', slot: null, kind: 'use', grade: 'Cash', cash: true, def: 0, mdef: 0, price: 0, app: { shape: 'drink', c1: '#e86a8a', c2: '#ffd23c' }, desc: 'Cash item ($1 for 10). Revives you on the spot at 50% HP/MP when you fall. Available at the Cash Shop.' }
  ];
  var DB_LOOKUP = {};
  DB.forEach(function (it) { DB_LOOKUP[it.name.toLowerCase()] = it; });
  var FOOD_PRICE = { 'Kimbap': 120, 'Triangle Kimbap': 100, 'Cup Ramen': 130, 'Hotteok': 150, 'Tteokbokki': 220, 'Fish Cake Skewer': 90, 'Banana Milk': 110, 'Canned Coffee': 100, 'Orange Juice': 120, 'Water': 50, 'Burger': 350, 'Fries': 180, 'Cola': 120, 'Fried Chicken': 420, 'Pizza Slice': 300, 'Hot Dog': 260, 'Milkshake': 240, 'Salad': 200 };
  /* RECOVERY - HP/MP restored when a kind:'use' item is consumed
     from the bag. DRAFT VALUES ONLY (Han decision D4 pending):
     tuned for review, not final. Foods lean HP, drinks lean MP,
     magnitude roughly scales with FOOD_PRICE. Covers every
     FOOD_PRICE name plus the shop's Onigiri. Exposed as
     window.__espilFoodRestore - the table the S1 combat core's
     'espil-item-used' listener (monolith.js) reads to apply the
     restores; this module's own listener below uses it too. */
  var RECOVERY = {
    'Onigiri': { hp: 30 },
    'Triangle Kimbap': { hp: 25 },
    'Kimbap': { hp: 40 },
    'Cup Ramen': { hp: 35, mp: 5 },
    'Banana Milk': { hp: 10, mp: 20 },
    'Canned Coffee': { mp: 25 },
    'Orange Juice': { hp: 5, mp: 15 },
    'Water': { mp: 10 },
    'Hotteok': { hp: 20 },
    'Tteokbokki': { hp: 45 },
    'Fish Cake Skewer': { hp: 15 },
    'Cola': { mp: 12 },
    'Burger': { hp: 55 },
    'Fries': { hp: 18 },
    'Fried Chicken': { hp: 65 },
    'Pizza Slice': { hp: 48 },
    'Hot Dog': { hp: 38 },
    'Milkshake': { hp: 22, mp: 10 },
    'Salad': { hp: 28 }
  };
  /* DRAFT - Han decision D4 pending. */
  window.__espilFoodRestore = RECOVERY;
  function itemOf(name) {
    var it = DB_LOOKUP[String(name).toLowerCase()];
    if (it) return it;
    var slot = null; for (var i = 0; i < SLOT_RE.length; i++) if (SLOT_RE[i][1].test(name)) { slot = SLOT_RE[i][0]; break; }
    if (slot === 'accessory') slot = 'necklace';
    /* Foods/drinks are anything in FOOD_PRICE or in the restore
       table - the latter also catches Onigiri (shop price Leo 2,
       not a FOOD_PRICE entry), so a bought Onigiri lands in the
       bag's use tab like every other consumable. */
    var isFood = Object.prototype.hasOwnProperty.call(FOOD_PRICE, name) ||
      Object.prototype.hasOwnProperty.call(RECOVERY, name);
    var buyPrice = Object.prototype.hasOwnProperty.call(FOOD_PRICE, name) ? FOOD_PRICE[name] : (name === 'Onigiri' ? 2 : 0);
    var foodShape = /ramen/i.test(name) ? 'cup' : (/milk|cola|coffee|juice|water|shake/i.test(name) ? 'drink' : 'food');
    return { name: name, kr: name, slot: slot, kind: slot ? 'equip' : (isFood ? 'use' : 'etc'),
      grade: 'Common', def: 0, mdef: 0, price: isFood ? Math.max(1, Math.floor(buyPrice / 3)) : 10,
      app: { shape: slot || (isFood ? foodShape : 'box'), c1: '#9aa7ad', c2: '#5d6d78' },
      desc: isFood ? 'Food that restores your energy when eaten.' : '' };
  }

  /* COMM-WIDGET seam (Han 2026-11-25 17:27 item 2, comm-widget/
     DESIGN.md section 5): the market card image's tier-1 lookup.
     A listing title that EXACTLY matches a DB item (the English
     name first, then kr) resolves to that item's real icon - the
     same SVG the bag paints - plus its colour pair so the caller
     can tint the tile. Anything else returns null and the caller
     falls back to its category tile: a near-name guess is never
     painted, because a wrong picture is a false listing. The DB
     stays here; callers never carry a copy of it. */
  function iconLookup(title) {
    if (!title) return null;
    var t = String(title), it = null, i;
    for (i = 0; i < DB.length; i++) { if (DB[i].name === t) { it = DB[i]; break; } }
    if (!it) for (i = 0; i < DB.length; i++) { if (DB[i].kr && DB[i].kr === t) { it = DB[i]; break; } }
    if (!it || !it.app) return null;
    return { svg: iconSVG(it, 96), c1: it.app.c1 || '', c2: it.app.c2 || '', name: it.name };
  }
  window.__espilGear = { owned: ownedCounts, slotOf: slotOf, iconLookup: iconLookup };



  /* purchase mirror (v1 semantics): the shop fires espil-guide
     'bought' - record the item so the bag shows it */
  /* Batch 6 Item B: monster drops land in the bag - the combat
     module fires espil-guide 'monster-drop' with items on the
     three separated lines (weapon / armour / accessory materials);
     items is authoritative, parts is the legacy weapon-line
     fallback for older emitters. */
  window.addEventListener('espil-guide', function (e) {
    var d = e.detail || {}; if (d.__fromGuide) return;
    if (d.type === 'bought' && d.item) { var a = ownedList(); a.push(String(d.item)); saveOwned(a); if (bagOpen()) renderBag(); }
  });

  /* S4 recovery listener: the bag's 'use' action has already
     removed the item when this fires. Recovery goes through the
     S1 hook __espilApplyRecovery(hp, mp) when present; when the
     hook is absent the consumption still completes and only a
     neutral toast shows - no numbers are claimed. The RECOVERY
     values are DRAFTS pending Han's D4 decision. */
  window.addEventListener('espil-item-used', function (e) {
    var d = e.detail || {}; var name = d.item ? String(d.item) : '';
    if (name === 'Revival Potion') {
      /* cash item: its only use is the death choice in the combat
         core. The bag's generic use path has already removed it -
         hand it back and say why. */
      var back = ownedList(); back.push(name); saveOwned(back); renderAll();
      if (window.__espilToast) window.__espilToast('Revival Potion is used when you fall');
      return;
    }
    var rec = RECOVERY[name]; if (!rec) return;
    var applied = false;
    if (typeof window.__espilApplyRecovery === 'function') {
      try { window.__espilApplyRecovery(rec.hp, rec.mp); applied = true; } catch (err) {}
    }
    if (!window.__espilToast) return;
    if (!applied) { window.__espilToast(name + ' used'); return; }
    var parts = [];
    if (rec.hp) parts.push('+' + rec.hp + ' HP');
    if (rec.mp) parts.push('+' + rec.mp + ' MP');
    window.__espilToast(parts.length ? name + ': ' + parts.join(' · ') : name + ' used');
  });

  /* ---------------- character info + stats ---------------- */
  function myInfo() {
    var name = 'Guest'; try { name = localStorage.getItem('espil_username') || 'Guest'; } catch (e) {}
    var rec = getJSON('espil_character', null);
    var gender = rec && rec.gender === 'female' ? 'f' : 'm';
    var look = rec && rec.look ? rec.look : null;
    var leo = 1000; try { var v = parseInt(localStorage.getItem('espil_leo_balance'), 10); if (!isNaN(v)) leo = v; } catch (e) {}
    var city = null;
    try { var st = window.__espilChatState && window.__espilChatState(); if (st && st.room) city = st.room.charAt(0).toUpperCase() + st.room.slice(1); } catch (e) {}
    return { name: name, gender: gender, look: look, leo: leo, city: city };
  }
  var STAT_KEYS = ['str', 'acc', 'int', 'dex', 'vit', 'wil'];
  var STAT_KR = { str: 'Strength', acc: 'Accuracy', int: 'Intelligence', dex: 'Dexterity', vit: 'Vitality', wil: 'Will' };

  /* ---------------- icons (SVG, one painter per shape) ---------------- */
  function iconSVG(it, size) {
    var a = (it && it.app) || { shape: 'box', c1: '#9aa7ad', c2: '#5d6d78' };
    var c1 = a.c1, c2 = a.c2, s = size || 36, b = '';
    function P(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }
    switch (a.shape) {
      case 'sword': b = P('M20 4 L24 6 L14 26 L11 33 L8 30 L15 27 Z', c1) + P('M6 26 L12 32', 'none', ' stroke="' + c2 + '" stroke-width="3" stroke-linecap="round"'); break;
      case 'dagger': b = P('M22 8 L25 10 L16 24 L12 30 L9 27 L14 22 Z', c1) + '<circle cx="9" cy="29" r="2.6" fill="' + c2 + '"/>'; break;
      case 'staff': b = '<rect x="15" y="12" width="3.4" height="20" rx="1.6" fill="' + c1 + '" transform="rotate(18 17 22)"/><circle cx="21" cy="9" r="5.4" fill="' + c2 + '"/><circle cx="21" cy="9" r="2.4" fill="#eaf6ff"/>'; break;
      case 'bow': b = P('M10 4 Q26 18 10 32 Q17 18 10 4 Z', 'none', ' stroke="' + c1 + '" stroke-width="3" fill="none"') + '<line x1="10" y1="4" x2="10" y2="32" stroke="' + c2 + '" stroke-width="1.4"/>'; break;
      case 'gun': b = P('M3 11 L27 11 L27 16 L15 16 L16.5 29 L9 29 L7.5 16 L3 16 Z', c1) + P('M27 12.6 L33 12.6 L33 15 L27 15 Z', c2) + P('M15.4 19.5 L21 19.5 L21 23 L16 23 Z', 'none', ' stroke="' + c2 + '" stroke-width="1.3"'); break;
      case 'cap': b = P('M6 22 Q6 10 18 10 Q30 10 30 22 Z', c1) + P('M4 22 L32 22 L32 26 L4 26 Z', c2); break;
      case 'hood': b = P('M18 4 Q30 6 30 20 L30 30 L24 30 L24 20 Q24 13 18 13 Q12 13 12 20 L12 30 L6 30 L6 20 Q6 6 18 4 Z', c1); break;
      case 'helm': b = P('M7 26 L7 16 Q7 6 18 6 Q29 6 29 16 L29 26 L23 26 L23 18 L13 18 L13 26 Z', c1) + P('M18 2 L21 8 L15 8 Z', c2); break;
      case 'shirt': b = P('M12 6 L6 10 L9 17 L12 15 L12 30 L24 30 L24 15 L27 17 L30 10 L24 6 Q21 9 18 9 Q15 9 12 6 Z', c1) + '<rect x="12" y="24" width="12" height="3" fill="' + c2 + '"/>'; break;
      case 'armor': b = P('M12 5 L6 9 L9 16 L12 14 L12 30 L24 30 L24 14 L27 16 L30 9 L24 5 Q21 8 18 8 Q15 8 12 5 Z', c1) + P('M12 14 L24 14 L24 17 L12 17 Z', c2) + '<circle cx="18" cy="22" r="2.6" fill="' + c2 + '"/>'; break;
      case 'robe': b = P('M13 5 L7 9 L10 15 L12 13 L10 31 L26 31 L24 13 L26 15 L29 9 L23 5 Q20 8 18 8 Q16 8 13 5 Z', c1) + '<rect x="16.6" y="12" width="2.8" height="19" fill="' + c2 + '"/>'; break;
      case 'pants': b = P('M11 5 L25 5 L26 31 L20 31 L18 15 L16 31 L10 31 Z', c1) + '<rect x="11" y="5" width="14" height="3.4" fill="' + c2 + '"/>'; break;
      case 'boots': b = P('M9 5 L16 5 L16 20 L24 24 L24 29 L9 29 Z', c1) + P('M22 5 L29 5 L29 20 L33 24 L33 29 L22 29 Z', c1) + '<rect x="9" y="26" width="15" height="3" fill="' + c2 + '"/><rect x="22" y="26" width="11" height="3" fill="' + c2 + '"/>'; break;
      case 'glove': b = P('M13 30 L13 14 Q13 9 16 9 L16 5 L19 5 L19 10 L21 5 L24 6 L23 12 Q27 14 26 19 L24 30 Z', c1) + '<rect x="13" y="26" width="11" height="4" fill="' + c2 + '"/>'; break;
      case 'cape': b = P('M12 5 L24 5 L28 30 Q18 26 8 30 Z', c1) + P('M12 5 L24 5 L25 10 L11 10 Z', c2); break;
      case 'ring': b = '<circle cx="18" cy="21" r="8" fill="none" stroke="' + c1 + '" stroke-width="3.4"/><path d="M13 9 L23 9 L20.4 14 L15.6 14 Z" fill="' + c2 + '"/>'; break;
      case 'necklace': b = P('M8 6 Q18 22 28 6', 'none', ' stroke="' + c1 + '" stroke-width="2.4" fill="none"') + '<circle cx="18" cy="19" r="4" fill="' + c2 + '"/>'; break;
      case 'earring': b = '<circle cx="14" cy="12" r="3" fill="' + c1 + '"/><circle cx="14" cy="22" r="4" fill="' + c2 + '"/><circle cx="24" cy="12" r="3" fill="' + c1 + '"/><circle cx="24" cy="22" r="4" fill="' + c2 + '"/>'; break;
      case 'belt': b = '<rect x="4" y="14" width="28" height="7" rx="2" fill="' + c1 + '"/><rect x="15" y="12.6" width="6.4" height="9.6" rx="1.4" fill="none" stroke="' + c2 + '" stroke-width="2.2"/>'; break;
      case 'pet': b = '<ellipse cx="18" cy="21" rx="10" ry="8.4" fill="' + c1 + '"/><circle cx="14.6" cy="19" r="1.7" fill="#33302c"/><circle cx="21.4" cy="19" r="1.7" fill="#33302c"/><path d="M15.6 24 Q18 26 20.4 24" stroke="#33302c" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="11" cy="23" r="2.2" fill="' + c2 + '" opacity=".65"/><circle cx="25" cy="23" r="2.2" fill="' + c2 + '" opacity=".65"/>'; break;
      case 'food': b = '<path d="M18 5 L29 27 L7 27 Z" fill="#f2e3c2"/><path d="M18 5 L29 27 L7 27 Z" fill="none" stroke="' + c2 + '" stroke-width="2"/><circle cx="18" cy="19" r="3.4" fill="' + c1 + '"/>'; break;
      case 'drink': b = '<rect x="14" y="12" width="9" height="18" rx="2.4" fill="#f2e3c2"/><rect x="16" y="6" width="5" height="6" fill="' + c2 + '"/><rect x="14" y="18" width="9" height="5" fill="' + c1 + '"/>'; break;
      case 'cup': b = '<path d="M9 13 L27 13 L24.6 29 L11.4 29 Z" fill="#e8e0cc"/><rect x="9" y="10" width="18" height="3.6" rx="1.6" fill="' + c1 + '"/><path d="M13 7 Q14.6 4.6 13 2.6 M19 7 Q20.6 4.6 19 2.6" stroke="' + c2 + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>'; break;
      case 'shard': b = P('M18 3 L24 14 L20 30 L13 26 L10 12 Z', c1) + P('M18 3 L20 30', 'none', ' stroke="' + c2 + '" stroke-width="1.6"'); break;
      case 'plate': b = P('M8 7 L28 7 L26 29 L10 29 Z', c1) + '<rect x="12" y="12" width="12" height="3" fill="' + c2 + '"/><rect x="12" y="19" width="12" height="3" fill="' + c2 + '"/>'; break;
      case 'bead': b = '<circle cx="18" cy="18" r="10" fill="' + c1 + '"/><circle cx="14.6" cy="14" r="3.2" fill="#ffffff" opacity=".55"/><circle cx="18" cy="18" r="3.4" fill="' + c2 + '"/>'; break;
      default: b = '<rect x="8" y="9" width="20" height="18" rx="2.6" fill="' + c1 + '"/><rect x="8" y="15" width="20" height="3" fill="' + c2 + '"/>';
    }
    return '<svg viewBox="0 0 36 36" width="' + s + '" height="' + s + '" aria-hidden="true">' + b + '</svg>';
  }


  /* ---------------- styles ---------------- */
  var WOOD_BG = 'background-image:linear-gradient(rgba(26,17,9,.86),rgba(26,17,9,.90));background-size:cover;';
  var WOOD_PANEL = 'background-image:linear-gradient(rgba(30,20,11,.90),rgba(30,20,11,.93));background-size:cover;';
  var CSS = [
    '.espil-gear{grid-column:1/-1;color:#f5e6c8;font:12px Manrope,system-ui,sans-serif;padding:10px;border:2px solid #6b4a2f;border-radius:15px}',
    '.espil-gear *{box-sizing:border-box}',
    '.eg-head{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:5px}',
    '.eg-name{font-size:16px;font-weight:800;color:#ffd97a;letter-spacing:.02em}',
    '.eg-lv{font-size:12px;opacity:.92}',
    '.eg-title{font-size:12px;color:#e8b04b;font-weight:700}',
    '.eg-titlebtn{margin-left:auto;padding:4px 11px;border-radius:6px;border:1px solid #a97e46;background:linear-gradient(#8a2f23,#6e241b);color:#ffe9b0;font:700 11.5px Manrope,sans-serif;cursor:pointer;min-width:50px;min-height:50px;display:inline-flex;align-items:center;justify-content:center}',
    '.eg-tabs{display:flex;gap:5px;margin:4px 0 7px}',
    '.eg-tab{padding:5px 10px;border-radius:8px 8px 0 0;border:1px solid rgba(169,126,70,.55);border-bottom:none;background:rgba(59,42,28,.55);color:#d8c49a;font:700 11.5px Manrope,sans-serif;cursor:pointer;min-width:50px;min-height:50px;display:inline-flex;align-items:center;justify-content:center}',
    '.eg-tab.on{background:#8a2f23;color:#ffe9b0;border-color:#a97e46}',
    '.eg-main{display:flex;gap:7px;justify-content:center;align-items:flex-start}',
    '.eg-col{display:flex;flex-direction:column;gap:4px}',
    '.eg-slot{width:48px;min-height:50px;padding:2px 1px 1px;border-radius:8px;border:1.6px solid rgba(169,126,70,.5);background:rgba(30,20,12,.66);text-align:center;color:#d8c49a}',
    '.eg-slot.filled{cursor:pointer;background:rgba(59,42,28,.9)}',
    '.eg-slot .eg-slotlab{display:block;font-size:9px;letter-spacing:.05em;opacity:.75;margin-top:0;line-height:1}',
    '.eg-slot .eg-itemlab{display:block;font-size:8.5px;line-height:1;color:#ffe9b0;min-height:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.eg-stage{flex:none;border:1.6px solid rgba(169,126,70,.5);border-radius:10px;overflow:hidden;background:#1a120b}',
    '.eg-stage3d{position:relative;background:radial-gradient(120% 95% at 50% 0%,#2e2013 0%,#1a120b 80%)}',
    '.eg-stage3d-cv{display:block;width:100%;height:220px}',
    'body.espil-book-open .eg-stage3d-cv{height:34dvh}',
    '.eg-stage-label{padding:4px 8px 6px;text-align:center;font:700 11px Manrope,sans-serif;color:#e8cf9f;letter-spacing:.04em}',
    '.eg-stage-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:12px;font:600 12px Manrope,sans-serif;color:#cbb27f}',
    '.eg-bottom{display:flex;gap:6px;justify-content:center;margin-top:5px}',
    '.eg-stats{display:flex;gap:10px;margin-top:7px;flex-wrap:wrap}',
    '.eg-statbox{flex:1;min-width:128px;border:1px solid rgba(169,126,70,.5);border-radius:10px;background:rgba(30,20,12,.55);padding:6px 8px}',
    '.eg-statbox h4{margin:0 0 4px;font-size:11px;letter-spacing:.1em;color:#e8b04b}',
    '.eg-statrow{display:flex;justify-content:space-between;padding:1.2px 0;border-bottom:1px dashed rgba(216,196,154,.14)}',
    '.eg-statrow:last-child{border-bottom:none}',
    '.eg-statrow b{color:#fff3d6;font-variant-numeric:tabular-nums}',
    '.eg-foot{margin:7px 0 0;font-size:11px;opacity:.85}',
    '.eg-custom{margin-left:8px;padding:4px 11px;border-radius:999px;border:1px solid rgba(201,168,106,.85);background:rgba(201,168,106,.16);color:#ffd97a;font:700 11.5px Manrope,sans-serif;cursor:pointer;min-width:50px;min-height:50px;display:inline-flex;align-items:center;justify-content:center}',
    '.eg-portal{margin-left:6px;padding:4px 11px;border-radius:999px;border:1px solid rgba(201,168,106,.85);background:rgba(201,168,106,.16);color:#ffd97a;font:700 11.5px Manrope,sans-serif;cursor:pointer;min-width:50px;min-height:50px;display:inline-flex;align-items:center;justify-content:center}',
    '.eg-mount{padding:18px 6px;text-align:center;opacity:.8}',
    /* bag */
    '.espil-bag{grid-column:1/-1;color:#f5e6c8;font:12px Manrope,system-ui,sans-serif}',
    '.espil-bag *{box-sizing:border-box}',
    '.bag-tabs{display:flex;gap:5px;margin-bottom:4px;flex-wrap:wrap}',
    '.bag-tab{padding:5px 11px;border-radius:8px;border:1px solid rgba(169,126,70,.55);background:rgba(59,42,28,.55);color:#d8c49a;font:700 11.5px Manrope,sans-serif;cursor:pointer;min-width:50px;min-height:50px;display:inline-flex;align-items:center;justify-content:center}',
    '.bag-tab.on{background:#8a2f23;color:#ffe9b0}',
    '.bag-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;max-height:124px;overflow-y:auto;scrollbar-width:thin}',
    '.bag-cell{position:relative;border:1.6px solid rgba(169,126,70,.45);border-radius:7px;background:rgba(30,20,12,.66);aspect-ratio:1;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.bag-cell.sel{outline:2px solid #ffd97a}',
    '.bag-cell .bag-n{position:absolute;right:2px;bottom:1px;font-size:9.5px;font-weight:800;color:#fff3d6;text-shadow:0 1px 2px #000}',
    '.bag-cell .bag-e{position:absolute;left:2px;top:1px;font-size:8.5px;font-weight:800;color:#ffd97a}',
    '.bag-cell.empty{cursor:default;opacity:.35}',
    '.bag-detail{display:flex;gap:10px;margin-top:9px;border:1px solid rgba(169,126,70,.5);border-radius:10px;background:rgba(30,20,12,.55);padding:8px 10px;min-height:74px}',
    '.bag-dicon{flex:none;width:48px;height:48px;border-radius:8px;border:1.6px solid rgba(169,126,70,.5);display:flex;align-items:center;justify-content:center;background:rgba(59,42,28,.8)}',
    '.bag-dbody{flex:1;min-width:0}',
    '.bag-dname{font-size:13.5px;font-weight:800;color:#fff3d6}',
    '.bag-dmeta{font-size:11px;opacity:.85;margin:2px 0 3px}',
    '.bag-dstats{font-size:11.5px;color:#ffd97a}',
    '.bag-ddesc{font-size:11.5px;opacity:.9;margin-top:2px}',
    '.bag-dbtns{flex:none;display:flex;flex-direction:column;gap:5px;justify-content:center}',
    '.bag-dbtn{padding:5px 11px;border-radius:7px;border:1px solid #a97e46;background:linear-gradient(#8a5a2b,#6e4520);color:#ffe9b0;font:700 11.5px Manrope,sans-serif;cursor:pointer;min-width:50px;min-height:50px;display:inline-flex;align-items:center;justify-content:center}',
    '#eg-craft-target{min-width:50px;min-height:50px}',
    '#character-panel .st-close,#inventory-panel .st-close{width:50px;height:50px;min-width:50px;min-height:50px}',
    '.bag-dbtn.sub{background:rgba(59,42,28,.8);color:#d8c49a}',
    /* Han button standard (2026-11-24) item 5: visible press feedback on every gear/bag control (CSS-only addition at splice verification; no layout or behaviour change) */
    '.eg-tab:active,.bag-tab:active,.bag-dbtn:active,.eg-titlebtn:active,.eg-portal:active,.eg-custom:active{filter:brightness(1.3)}',
    '.bag-cell:active,.eg-slot.filled:active{filter:brightness(1.22)}',
    '.bag-foot{margin:7px 0 0;font-size:11px;opacity:.85;display:flex;justify-content:space-between}',
    /* Item 5 (Han 2026-11-04): smaller cards, and when the profile
       and the bag are open together they sit side by side (each
       overlay takes one half) instead of stacking full-screen;
       under 1020px they split top/bottom so neither is hidden. */
    /* Han 2026-11-11: both windows smaller (profile 408 -> 356,
       bag 440 -> 384) and draggable with saved positions - the
       drag wiring lives further below (carried from production). */
    '.skill-tree#character-panel .st-card{width:min(356px,calc(100% - 20px));padding:13px 15px}',
    '.skill-tree#character-panel .st-head{margin-bottom:7px;padding-bottom:7px}',
    '.skill-tree#inventory-panel .st-card{width:min(384px,calc(100% - 20px))}',
    /* Drag affordance for ONLY these two windows: the header is
       the drag handle (grab cursor, no touch scrolling hijack). */
    '#character-panel .st-head,#inventory-panel .st-head{cursor:grab;touch-action:none}',
    'body.espil-panel-dragging,body.espil-panel-dragging *{cursor:grabbing!important;user-select:none!important;-webkit-user-select:none!important}',
    'body.espil-panels-both #character-panel{left:0;right:auto;width:50%}',
    'body.espil-panels-both #inventory-panel{left:auto;right:0;width:50%}',
    'body.espil-panels-both #character-panel .st-card,body.espil-panels-both #inventory-panel .st-card{max-width:calc(100% - 14px)}',
    '@media (max-width:1020px){' +
      'body.espil-panels-both #character-panel{left:0;right:0;width:auto;top:0;bottom:auto;height:50%}' +
      'body.espil-panels-both #inventory-panel{left:0;right:0;width:auto;top:auto;bottom:0;height:50%}' +
      'body.espil-panels-both .st-card{max-height:calc(100% - 10px)}' +
      'body.espil-panels-both #character-panel .st-grid{overflow-y:auto;scrollbar-width:thin}}',
    /* BAG WINDOW REWORK (Han 2026-11-26, directive 10): the bag
       and the equipment (profile) windows no longer open like a
       new window over a blurred, dimmed scene - referencing
       general MMORPG panels, the overlay paints NOTHING (no
       backdrop blur, no dim gradient) and the card floats over
       the live world. The overlay keeps its shipped click role
       (a click outside the card still closes the window); only
       its paint is removed. Each card also keeps ONE fixed size
       on every tab and at every item count: the heights below
       are the largest footprints measured on the production
       bytes (bag 688 = the equip tab with a weapon selected and
       its craft strip open; gear 752 = the profile skeleton,
       already constant across its tabs), so no content loses
       room and the card's own scroll absorbs outliers. Scoped
       to these two panels only - the skill tree, friends, stall
       and shop overlays keep the shared .skill-tree paint. */
    '#inventory-panel.skill-tree,#character-panel.skill-tree{background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}',
    '.skill-tree#inventory-panel .st-card{height:688px}',
    '.skill-tree#character-panel .st-card{height:752px}'
  ].join('\n');
  var WOOD_CSS = [
    '.espil-gear,.espil-bag{' + WOOD_BG + '}',
    '.espil-bag{padding:10px;border:2px solid #6b4a2f;border-radius:15px}',
    '.eg-slot{background:radial-gradient(circle at 50% 40%,rgba(146,102,56,.5),rgba(43,29,17,.94) 70%);box-shadow:inset 0 0 0 2px #54381f,inset 0 0 0 4px rgba(170,124,70,.45),inset 0 0 16px rgba(0,0,0,.55)}',
    '.eg-slot.filled{background:radial-gradient(circle at 50% 40%,rgba(178,128,70,.62),rgba(56,38,20,.95) 72%);box-shadow:inset 0 0 0 2px #6e4c2a,inset 0 0 0 4px rgba(190,142,84,.5),inset 0 0 16px rgba(0,0,0,.5)}',
    '.eg-tab,.bag-tab{background-image:linear-gradient(rgba(96,64,34,.88),rgba(70,47,24,.92));background-size:cover}',
    '.eg-tab.on,.bag-tab.on{background-image:linear-gradient(rgba(122,44,32,.9),rgba(94,32,22,.93));background-size:cover}',
    '.eg-statbox,.bag-detail,.bag-dicon{' + WOOD_PANEL + '}',
    '.bag-cell{background-image:linear-gradient(rgba(38,26,14,.9),rgba(38,26,14,.93));background-size:cover}',
    '.bag-cell.empty{background-image:linear-gradient(rgba(24,16,9,.94),rgba(24,16,9,.96));background-size:cover}',
    '.eg-stage{border:3px solid #6b4a2f;box-shadow:inset 0 0 0 2px #38260f,inset 0 0 34px rgba(0,0,0,.65)}',
    '.eg-titlebtn,.bag-dbtn{background-image:linear-gradient(rgba(122,79,40,.94),rgba(92,58,27,.96));background-size:cover}',
    '.bag-dbtn.sub{background-image:linear-gradient(rgba(56,38,20,.94),rgba(43,29,17,.96));background-size:cover}'
  ].join('\n');
  function ensureStyle() {
    if (!document.getElementById('espil-gear-style')) {
      var s = document.createElement('style'); s.id = 'espil-gear-style'; s.textContent = CSS;
      document.head.appendChild(s);
    }
    if (!document.getElementById('espil-gear-wood')) {
      var w = document.createElement('style'); w.id = 'espil-gear-wood'; w.textContent = WOOD_CSS;
      document.head.appendChild(w);
    }
  }

  function charPanel() { return document.getElementById('character-panel'); }
  function invPanel() { return document.getElementById('inventory-panel'); }
  function profileOpen() { var p = charPanel(); return !!p && p.getAttribute('aria-hidden') === 'false'; }
  function bagOpen() { var p = invPanel(); return !!p && p.getAttribute('aria-hidden') === 'false'; }

  /* ---------------- bag ---------------- */
  var bagTab = 'equip', bagSel = null;
  var BAG_TABS = [['equip', 'Equipment'], ['use', 'Consumables'], ['mat', 'Materials'], ['quest', 'Quest'], ['etc', 'Etc']];
  function itemStatLines(it) {
    var out = [];
    var ta = it.atk || null, tm = it.matk || null;
    if (ta) out.push('Weapon ATK ' + ta[0] + ' ~ ' + ta[1]);
    if (tm) out.push('Magic ATK ' + tm[0] + ' ~ ' + tm[1]);
    if (it.def) out.push('DEF +' + it.def);
    if (it.mdef) out.push('Magic DEF +' + it.mdef);
    STAT_KEYS.forEach(function (k) { if (typeof it[k] === 'number' && it[k]) out.push(STAT_KR[k] + ' +' + it[k]); });
    var rec = RECOVERY[it.name];
    if (rec && (rec.hp || rec.mp)) {
      var rp = [];
      if (rec.hp) rp.push('HP +' + rec.hp);
      if (rec.mp) rp.push('MP +' + rec.mp);
      out.push('Restores ' + rp.join(' · '));
    }
    return out;
  }
  function renderBag() {
    var g = document.getElementById('inv-grid'); if (!g) return;
    ensureStyle();
    var panel = invPanel();
    if (panel) { var h2 = panel.querySelector('.st-head h2'); if (h2) h2.textContent = 'Bag'; }
    var counts = ownedCounts();
    /* kind 'tool' (the Harbour Boat, the fishing rod) renders
       in the etc tab - the bag gains no new tab in v1
       (fishing/DESIGN.md section 7's build detail, set here
       by the build that introduces the kind). */
    var items = counts.filter(function (c) { var k = itemOf(c.name).kind; return (k === 'tool' ? 'etc' : k) === bagTab; });
    if (bagSel && !items.some(function (c) { return c.name === bagSel; })) bagSel = null;
    if (!bagSel && items.length) bagSel = items[0].name;
    var wrap = document.createElement('div');
    wrap.className = 'espil-bag';
    var cells = items.map(function (c) {
      var it = itemOf(c.name);
      var badge = '';
      return '<div class="bag-cell' + (bagSel === c.name ? ' sel' : '') + '" data-bag-item="' + esc(c.name) + '" title="' + esc(it.name) + '" style="border-color:' + (GRADES[it.grade] || 'rgba(169,126,70,.45)') + '">' +
        iconSVG(it, 26) + badge + (c.n > 1 ? '<span class="bag-n">' + c.n + '</span>' : '') + '</div>';
    });
    var total = Math.max(40, Math.ceil(items.length / 5) * 5);
    for (var i = items.length; i < total; i++) cells.push('<div class="bag-cell empty"></div>');
    var detail = '<div class="bag-dbody"><div class="bag-dname">Select an item</div><div class="bag-ddesc">Tap an item in your bag to see its details.</div></div>';
    var btns = '';
    if (bagSel) {
      var sit = itemOf(bagSel);
      var lines = itemStatLines(sit);
      var meta = (sit.kind === 'equip' ? (SLOT_KR[slotOf(bagSel)] || 'Ring') + ' · ' : '') +
        BAG_TABS.filter(function (t) { return t[0] === (sit.kind === 'tool' ? 'etc' : sit.kind); }).map(function (t) { return t[1]; })[0] + ' · ' + sit.grade;
      detail = '<div class="bag-dicon">' + iconSVG(sit, 38) + '</div><div class="bag-dbody">' +
        '<div class="bag-dname">' + esc(sit.name) + '</div>' +
        '<div class="bag-dmeta">' + esc(meta) + ' · Sell price: ' + sit.price + ' Leo</div>' +
        (lines.length ? '<div class="bag-dstats">' + esc(lines.join(' · ')) + '</div>' : '') +
        (sit.desc ? '<div class="bag-ddesc">' + esc(sit.desc) + '</div>' : '') + '</div>';
      if (sit.kind === 'use') {
        btns = '<div class="bag-dbtns"><button class="bag-dbtn" data-bag-act="use" type="button">Use</button></div>';
      }
    }
    var info = myInfo();
    wrap.innerHTML =
      '<div class="bag-tabs">' + BAG_TABS.map(function (t) { return '<button class="bag-tab' + (bagTab === t[0] ? ' on' : '') + '" data-bagtab="' + t[0] + '" type="button">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="bag-grid">' + cells.join('') + '</div>' +
      '<div class="bag-detail">' + detail + btns + '</div>' +
      '<p class="bag-foot"><span>Bag ' + counts.reduce(function (a, c) { return a + c.n; }, 0) + ' / 96</span><span>Leo Coin: ' + info.leo + '</span></p>';
    g.innerHTML = ''; g.appendChild(wrap);
    wrap.querySelectorAll('[data-bagtab]').forEach(function (b) {
      b.addEventListener('click', function () { bagTab = b.getAttribute('data-bagtab'); bagSel = null; renderBag(); });
    });
    wrap.querySelectorAll('[data-bag-item]').forEach(function (el) {
      el.addEventListener('click', function () { bagSel = el.getAttribute('data-bag-item'); renderBag(); });
    });
    wrap.querySelectorAll('[data-bag-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-bag-act'); if (!bagSel) return;
        if (act === 'use') {
          var a = ownedList(), ix = a.indexOf(bagSel);
          if (ix >= 0) { a.splice(ix, 1); saveOwned(a); try { window.dispatchEvent(new CustomEvent('espil-item-used', { detail: { item: bagSel } })); } catch (e) {} }
          renderAll();
        }
      });
    });
  }

  /* ---------------- wiring ---------------- */
  function renderAll() { if (bagOpen()) renderBag(); }
  /* Item 5 (Han 2026-11-04): the profile and the bag are INDEPENDENT -
     opening one no longer closes the other. When both are open the
     body carries .espil-panels-both and the CSS above lays the two
     overlays side by side. */
  function syncBoth() {
    if (document.body) document.body.classList.toggle('espil-panels-both', profileOpen() && bagOpen());
  }
  function watch(panelId, fn) {
    var p = document.getElementById(panelId); if (!p) return;
    new MutationObserver(function () { syncBoth(); if (p.getAttribute('aria-hidden') === 'false') fn(); })
      .observe(p, { attributes: true, attributeFilter: ['aria-hidden'] });
  }
  watch('inventory-panel', renderBag);
  /* ---------------- draggable windows (Han 2026-11-11) ----------------
     The profile and the bag no longer sit fixed at screen centre:
     each can be dragged by its header (mouse or touch) and the
     position it was left in is saved across sessions (localStorage
     espil_panel_pos_v1 = { profile: {x,y}, bag: {x,y} }, offsets
     in px from the centred spawn). The shell centres the card with
     flexbox, so a translate() offset composes cleanly on top of
     the centred spawn - but the pair's own .st-card carries a 3D
     tilt (pair.css: perspective(1000px) rotateX(2deg)), so the
     offset is applied as translate() IN FRONT OF the card's base
     transform (captured live from getComputedStyle): the tilt -
     the production look - is preserved exactly, the projected
     size never changes, and the visible box shifts by precisely
     the offset. A first-ever open has no saved offset and spawns
     centred exactly as before; saved offsets are clamped so the
     card always lands fully inside the viewport (a position saved
     on a desktop monitor replays clamped on a phone). ONLY these
     two windows: the stall, friends and skill-tree windows keep
     the shared fixed-centre behaviour. These observers are
     registered after the watch() pair above, so on open the
     render lands first and the saved position is applied to the
     final card box. */
  var LS_POS = 'espil_panel_pos_v1';
  /* Flip-book guard (Han 2026-11-16): while the mobile book is
     open a hosted panel's position is the book page's, so saved
     offsets are neither read nor written. The body class can
     only be set by the coarse-pointer book, so desktop drag and
     persistence are unreachable-unchanged. */
  function panelBooked() { return !!(document.body && document.body.classList.contains('espil-book-open')); }
  function panelPosAll() { var o = getJSON(LS_POS, {}); return o && typeof o === 'object' ? o : {}; }
  function panelPosGet(key) {
    var p = panelPosAll()[key];
    return p && isFinite(+p.x) && isFinite(+p.y) ? { x: +p.x, y: +p.y } : { x: 0, y: 0 };
  }
  function panelPosSave(key, pos) {
    var m = panelPosAll(); m[key] = { x: Math.round(pos.x), y: Math.round(pos.y) }; setJSON(LS_POS, m);
  }
  function panelCard(panel) { return panel ? panel.querySelector('.st-card') : null; }
  /* The card's own base transform (the pair's 3D tilt), captured
     once with no inline transform set; the drag offset is layered
     in front of it so the shell's look is never replaced. */
  function panelBaseTf(card) {
    if (card._egBaseTf !== undefined) return card._egBaseTf;
    var prev = card.style.transform, tf = '';
    card.style.transform = '';
    try { tf = window.getComputedStyle(card).transform || ''; } catch (e) {}
    card.style.transform = prev;
    if (!tf || tf === 'none') tf = 'perspective(1000px) rotateX(2deg)';  /* pair.css .st-card tilt */
    card._egBaseTf = tf;
    return tf;
  }
  function panelSetTf(card, pos) {
    card.style.transform = (pos.x || pos.y) ? 'translate(' + pos.x + 'px,' + pos.y + 'px) ' + panelBaseTf(card) : '';
  }
  /* Clamp an offset so the card's box stays inside the viewport
     (6px margin). The box is measured with ONLY the base tilt
     applied - exactly the box the player sees at offset zero - so
     the clamp is right in single-window and both-windows mode
     alike. */
  function panelClamp(panel, card, pos) {
    var prev = card.style.transform;
    card.style.transform = panelBaseTf(card);
    var r = card.getBoundingClientRect();
    card.style.transform = prev;
    var M = 6;
    var minX = M - r.left, maxX = window.innerWidth - M - r.right;
    var minY = M - r.top, maxY = window.innerHeight - M - r.bottom;
    var x = minX > maxX ? minX : Math.min(maxX, Math.max(minX, pos.x));
    var y = minY > maxY ? minY : Math.min(maxY, Math.max(minY, pos.y));
    return { x: x, y: y };
  }
  function panelApplyPos(panel, key) {
    var card = panelCard(panel); if (!card) return;
    if (panelBooked()) return;
    if (panel.getAttribute('aria-hidden') !== 'false') return;
    var pos = panelClamp(panel, card, panelPosGet(key));
    card._egPos = pos;
    panelSetTf(card, pos);
  }
  function panelDragWire(panel, key) {
    var card = panelCard(panel), head = panel.querySelector('.st-head');
    if (!card || !head || head._egDragWired) return;
    head._egDragWired = true;
    head.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;                        /* primary button / touch contact only */
      if (e.target.closest('button, a, input, select, textarea, label')) return;  /* header controls stay clickable */
      if (panelBooked()) return;                       /* booked: the page owns the position */
      var start = card._egPos || panelPosGet(key);
      var sx = e.clientX, sy = e.clientY, moved = false;
      try { head.setPointerCapture(e.pointerId); } catch (err) {}
      document.body.classList.add('espil-panel-dragging');
      function mv(ev) {
        var pos = panelClamp(panel, card, { x: start.x + ev.clientX - sx, y: start.y + ev.clientY - sy });
        card._egPos = pos; moved = true;
        panelSetTf(card, pos);
      }
      function up() {
        head.removeEventListener('pointermove', mv);
        head.removeEventListener('pointerup', up);
        head.removeEventListener('pointercancel', up);
        document.body.classList.remove('espil-panel-dragging');
        if (moved && card._egPos) panelPosSave(key, card._egPos);
      }
      head.addEventListener('pointermove', mv);
      head.addEventListener('pointerup', up);
      head.addEventListener('pointercancel', up);
      e.preventDefault();
    });
    /* Content re-renders (tab switches, item selects) can change
       the card's height while it sits at a saved offset - re-clamp
       after clicks inside the panel so it never slips off-screen. */
    panel.addEventListener('click', function () {
      requestAnimationFrame(function () { panelApplyPos(panel, key); });
    }, true);
    new MutationObserver(function () {
      if (panel.getAttribute('aria-hidden') === 'false') panelApplyPos(panel, key);
    }).observe(panel, { attributes: true, attributeFilter: ['aria-hidden'] });
  }
  var PANEL_DRAG = [['inventory-panel', 'bag']];
  PANEL_DRAG.forEach(function (cfg) {
    var p = document.getElementById(cfg[0]); if (p) panelDragWire(p, cfg[1]);
  });
  /* Both-windows mode re-halves the overlays - re-clamp both cards
     when it toggles, and on viewport resize, so a saved position
     never strands a window off-screen. */
  function panelReclampAll() {
    PANEL_DRAG.forEach(function (cfg) {
      var p = document.getElementById(cfg[0]); if (p) panelApplyPos(p, cfg[1]);
    });
  }
  if (document.body) new MutationObserver(panelReclampAll).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', panelReclampAll);

  window.__espilGearWindow = {
    itemOf: itemOf,
    openBag: function () { var ip = invPanel(); if (ip) { ip.setAttribute('aria-hidden', 'false'); renderBag(); } }
  };
})();
