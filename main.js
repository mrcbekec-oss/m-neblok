import * as THREE from 'three';
import { firebaseConfig } from './firebase-config.js';

// ================= Ayarlar & eşyalar =================
const SIZE = 256;   // dünya genişliği (x,z). Eski harita 128'di; eski alan aynen duruyor, etrafına yeni arazi eklendi
const HEIGHT = 64;
const CH = 16;      // chunk boyu: dünya 16×16 sütunlar halinde çizilir
const SEED = 20261211; // herkes aynı dünyayı görsün diye sabit

// block: yerleştirilebilir mi · h: elle kırma süresi (sn) · tool: doğru alet
// need: düşmesi için gereken kazma seviyesi (1 tahta, 2 taş, 3 demir)
const ITEMS = {
  1: { name: 'Çimen', color: 0x5fae3c, block: true, h: 0.9, tool: 'shovel', drop: () => 2 },
  2: { name: 'Toprak', color: 0x8b5a2b, block: true, h: 0.75, tool: 'shovel' },
  3: { name: 'Taş', color: 0x888888, block: true, h: 1.6, tool: 'pick', need: 1 },
  4: { name: 'Odun', color: 0x6b4423, block: true, h: 2, tool: 'axe' },
  5: { name: 'Yaprak', color: 0x2e8b3a, block: true, h: 0.3, tool: 'axe',
       drop: () => { const r = Math.random(); return r < 0.06 ? 103 : r < 0.18 ? 100 : r < 0.45 ? 5 : 0; } },
  6: { name: 'Kum', color: 0xe3d18a, block: true, h: 0.75, tool: 'shovel' },
  7: { name: 'Tahta', color: 0xc19a6b, block: true, h: 1.5, tool: 'axe' },
  8: { name: 'Tuğla', color: 0xa0432f, block: true, h: 2.5, tool: 'pick', need: 1 },
  9: { name: 'Cam', color: 0xbfe6f5, block: true, glass: true, h: 0.5, tool: 'pick' },
  10: { name: 'Çalışma Masası', color: 0x9c6b3c, block: true, h: 2, tool: 'axe' },
  11: { name: 'Kömür Cevheri', color: 0x888888, speck: 0x1a1a1a, block: true, h: 2.5, tool: 'pick', need: 1, drop: () => 101 },
  12: { name: 'Demir Cevheri', color: 0x888888, speck: 0xd9a066, block: true, h: 3, tool: 'pick', need: 2 },
  13: { name: 'Fırın', color: 0x6e6e6e, block: true, h: 2.5, tool: 'pick', need: 1 },
  14: { name: 'Altın Cevheri', color: 0x888888, speck: 0xf5d442, block: true, h: 3, tool: 'pick', need: 3 },
  15: { name: 'Elmas Cevheri', color: 0x888888, speck: 0x5ee8e0, block: true, h: 3.5, tool: 'pick', need: 3, drop: () => 107 },
  16: { name: 'Ana Kaya', color: 0x333333, block: true, h: Infinity, tool: 'pick', need: 99 },
  17: { name: 'Altın Blok', color: 0xf5d442, block: true, h: 3, tool: 'pick', need: 2 },
  18: { name: 'Elmas Blok', color: 0x5ee8e0, block: true, h: 3.5, tool: 'pick', need: 3 },
  19: { name: 'Yün', color: 0xf2f2f2, block: true, h: 0.8, tool: 'axe' },
  20: { name: 'Taş Tuğla', color: 0x7a7a7a, block: true, h: 2, tool: 'pick', need: 1 },
  21: { name: 'Kumtaşı', color: 0xd8c27a, block: true, h: 1.2, tool: 'pick', need: 1 },
  22: { name: 'Demir Blok', color: 0xd8d8d8, block: true, h: 3, tool: 'pick', need: 2 },
  23: { name: 'Kömür Blok', color: 0x2a2a2a, block: true, h: 2.5, tool: 'pick', need: 1 },
  24: { name: 'Düz Taş', color: 0x9a9a9a, block: true, h: 2, tool: 'pick', need: 1 },
  25: { name: 'Kırmızı Yün', color: 0xc03030, block: true, h: 0.8, tool: 'axe' },
  26: { name: 'Mavi Yün', color: 0x3050c0, block: true, h: 0.8, tool: 'axe' },
  27: { name: 'Sarı Yün', color: 0xe0c020, block: true, h: 0.8, tool: 'axe' },
  28: { name: 'Siyah Yün', color: 0x222222, block: true, h: 0.8, tool: 'axe' },
  29: { name: 'Sandık', color: 0x9c6b3c, block: true, h: 2, tool: 'axe' },
  // Kapı: ince panel; 30 kapalı (içinden geçilmez), 31 açık (geçilir). Envanterde sadece 30 olur.
  30: { name: 'Kapı', color: 0xa07850, block: true, thin: true, h: 2, tool: 'axe' },
  31: { name: 'Kapı', color: 0xa07850, block: true, thin: true, pass: true, h: 2, tool: 'axe', drop: () => 30, hidden: true },
  33: { name: 'Meşale', color: 0xffc040, block: true, thin: true, pass: true, h: 0.05 },
  32: { name: 'Tabela', color: 0xb08a58, block: true, thin: true, pass: true, h: 1, tool: 'axe' },
  150: { name: 'Golem', color: 0x9a9a8e, golemItem: true },
  151: { name: 'İşçi', color: 0x8a5a2a },
  100: { name: 'Çubuk', color: 0x9c7a4a },
  101: { name: 'Kömür', color: 0x222222 },
  102: { name: 'Demir Külçe', color: 0xdedede },
  // food: açlık barını kaç puan doldurur (20 = tam)
  103: { name: 'Elma', color: 0xd8282a, food: 4 },
  104: { name: 'Çiğ Et', color: 0xe8848a, food: 2 },
  105: { name: 'Pişmiş Et', color: 0x9a5a2e, food: 8 },
  106: { name: 'Altın Külçe', color: 0xf5d442 },
  107: { name: 'Elmas', color: 0x5ee8e0 },
  108: { name: 'Deri', color: 0x9a6a3a },
  109: { name: 'Altın Elma', color: 0xf5d442, food: 10, heal: 8 },
};
// Zırh setleri: 4 seviye × 4 parça. def = koruma puanı (toplam 20 puan = %80 daha az hasar)
const ARMOR_TIERS = [['Deri', 108, 0x9a6a3a, [1, 3, 2, 1]], ['Altın', 106, 0xf5d442, [2, 5, 3, 1]],
                     ['Demir', 102, 0xdedede, [2, 6, 5, 2]], ['Elmas', 107, 0x5ee8e0, [3, 8, 6, 3]]];
const ARMOR_PARTS = [['Kask', 'head', 5], ['Göğüslük', 'chest', 8], ['Pantolon', 'legs', 7], ['Bot', 'feet', 4]];
ARMOR_TIERS.forEach(([tn, , col, defs], ti) => ARMOR_PARTS.forEach(([pn, slot], pi) => {
  ITEMS[130 + ti * 4 + pi] = { name: `${tn} ${pn}`, color: col, armor: slot, def: defs[pi] };
}));
const BLOCK_IDS = Object.keys(ITEMS).map(Number).filter(i => ITEMS[i].block);

// Aletler: 3 seviye × 4 tür, otomatik üretilir
const TIERS = [['Tahta', 1, 0xc19a6b, 7], ['Taş', 2, 0x8a8a8a, 3], ['Demir', 3, 0xe8e8e8, 102], ['Elmas', 4, 0x5ee8e0, 107]];
const KINDS = [['Kazma', 'pick', 3], ['Balta', 'axe', 3], ['Kürek', 'shovel', 1], ['Kılıç', 'sword', 2]];
const RECIPES = [
  { in: { 4: 1 }, out: [7, 4] },
  { in: { 7: 2 }, out: [100, 4] },
  { in: { 7: 4 }, out: [10, 1] },
  { in: { 3: 8 }, out: [13, 1], st: 'table' },
  { in: { 2: 1, 5: 1 }, out: [1, 1], st: 'table' },
];
TIERS.forEach(([tn, tier, col, mat], ti) => KINDS.forEach(([kn, kind, n], ki) => {
  const id = 110 + ti * 4 + ki;
  ITEMS[id] = { name: `${tn} ${kn}`, color: col, toolKind: kind, tier };
  RECIPES.push({ in: { [mat]: n, 100: kind === 'sword' ? 1 : 2 }, out: [id, 1], st: 'table' });
}));
RECIPES.push(
  { in: { 12: 1, 101: 1 }, out: [102, 1], st: 'furnace' },
  { in: { 6: 2, 101: 1 }, out: [9, 2], st: 'furnace' },
  { in: { 2: 2, 101: 1 }, out: [8, 2], st: 'furnace' },
  { in: { 4: 2 }, out: [101, 1], st: 'furnace' },
  { in: { 104: 2, 101: 1 }, out: [105, 2], st: 'furnace' },
  { in: { 14: 1, 101: 1 }, out: [106, 1], st: 'furnace' },
  { in: { 106: 9 }, out: [17, 1], st: 'table' },
  { in: { 107: 9 }, out: [18, 1], st: 'table' },
  { in: { 18: 1 }, out: [107, 9], st: 'table' },
  { in: { 17: 1 }, out: [106, 9], st: 'table' },
  { in: { 102: 9 }, out: [22, 1], st: 'table' },
  { in: { 22: 1 }, out: [102, 9], st: 'table' },
  { in: { 101: 9 }, out: [23, 1], st: 'table' },
  { in: { 23: 1 }, out: [101, 9], st: 'table' },
  { in: { 3: 4 }, out: [20, 4], st: 'table' },
  { in: { 6: 4 }, out: [21, 1], st: 'table' },
  { in: { 3: 1, 101: 1 }, out: [24, 2], st: 'furnace' },
  { in: { 19: 1, 8: 1 }, out: [25, 1], st: 'table' },
  { in: { 19: 1, 107: 1 }, out: [26, 4], st: 'table' },
  { in: { 19: 1, 106: 1 }, out: [27, 4], st: 'table' },
  { in: { 19: 1, 101: 1 }, out: [28, 1], st: 'table' },
  { in: { 19: 2 }, out: [108, 1], st: 'table' },
  { in: { 103: 1, 106: 8 }, out: [109, 1], st: 'table' },
  { in: { 4: 1, 7: 1 }, out: [101, 1], st: 'furnace' },
  { in: { 7: 8 }, out: [29, 1], st: 'table' },
  { in: { 7: 6 }, out: [30, 3], st: 'table' },
  { in: { 7: 6, 100: 1 }, out: [32, 3], st: 'table' },
  { in: { 4: 3, 3: 5 }, out: [150, 1], st: 'table' },
  { in: { 107: 10, 3: 10, 106: 10, 4: 120, 102: 10 }, out: [151, 1], st: 'table' },
  { in: { 101: 1, 100: 1 }, out: [33, 4] },
);
ARMOR_TIERS.forEach(([, mat], ti) => ARMOR_PARTS.forEach(([, , n], pi) =>
  RECIPES.push({ in: { [mat]: n }, out: [130 + ti * 4 + pi, 1], st: 'table' })));

// ================= Doku / ikon çizimi =================
const canvasCache = {};
function itemCanvas(id) {
  if (canvasCache[id]) return canvasCache[id];
  const it = ITEMS[id];
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  const px = (x, y, col) => { g.fillStyle = '#' + col.getHexString(); g.fillRect(x, y, 1, 1); };
  const base = new THREE.Color(it.color);
  if (it.block) {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
      let k = 0.85 + Math.random() * 0.3, col = base;
      if (id === 7 && y % 4 === 0) k = 0.7;
      if (id === 8 && (y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0)) k = 1.5;
      if (id === 4 && x % 5 === 0) k = 0.7;
      if (id === 10 && (x % 8 === 0 || y % 8 === 0 || y < 3)) k = 0.6;
      if (id === 13 && x > 3 && x < 12 && y > 7 && y < 13) k = 0.25;
      if (id === 9) k = (x === 0 || y === 0 || x === 15 || y === 15) ? 0.8 : 1;
      if (id === 20 && (y % 8 === 0 || (x + (Math.floor(y / 8) % 2) * 8) % 16 === 0)) k = 0.55;
      if (id === 21 && (y === 3 || y === 12)) k = 0.75;
      if ([17, 18, 22, 23, 24].includes(id) && (x === 0 || y === 0 || x === 15 || y === 15)) k = 0.7;
      if (id >= 25 && id <= 28 || id === 19) k = 0.92 + Math.random() * 0.12;
      if (id === 29) {                                 // sandık: koyu çerçeve, ortada kilit
        if (x === 0 || y === 0 || x === 15 || y === 15 || y === 6) k = 0.55;
        if (x >= 7 && x <= 8 && y >= 5 && y <= 8) col = new THREE.Color(0xd8c040), k = 1;
      }
      if (id === 33) { col = new THREE.Color(y < 5 ? (x % 3 ? 0xffd040 : 0xff8020) : 0x7a5530); k = 1; }   // meşale: üstte alev
      if (id === 30 || id === 31) {                    // kapı: dikey tahtalar, üstte iki pencere
        if (x % 4 === 0 || x === 15) k = 0.7;
        if (y >= 2 && y <= 6 && ((x >= 2 && x <= 6) || (x >= 9 && x <= 13))) k = 0.4;
        if (x === 12 && y === 9) col = new THREE.Color(0x333333), k = 1;
      }
      if (it.speck && ((x * 7 + y * 13) % 11 === 0 || (x * 3 + y * 5) % 17 === 0)) col = new THREE.Color(it.speck);
      px(x, y, col.clone().multiplyScalar(k));
    }
  } else if (it.toolKind) {
    const stick = new THREE.Color(0x7a5a33);
    for (let i = 3; i < 15; i++) px(i - 2, 17 - i, stick), px(i - 1, 17 - i, stick); // çapraz sap
    const head = base;
    const shapes = {
      pick: [[3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 3], [11, 4], [12, 5], [13, 6], [13, 7], [13, 8], [13, 9]],
      axe: [[8, 2], [9, 2], [10, 2], [11, 3], [12, 4], [12, 5], [11, 6], [10, 6], [9, 5], [9, 4], [10, 3], [10, 4], [11, 4], [11, 5], [10, 5]],
      shovel: [[11, 2], [12, 2], [13, 3], [13, 4], [12, 5], [11, 5], [10, 4], [10, 3], [11, 3], [12, 3], [11, 4], [12, 4]],
      sword: [[13, 2], [12, 3], [11, 4], [10, 5], [9, 6], [8, 7], [7, 8], [12, 2], [13, 3], [6, 8], [7, 9], [5, 9], [7, 11]],
    };
    for (const [x, y] of shapes[it.toolKind]) px(x, y, head), px(x, y + 1, head.clone().multiplyScalar(0.75));
  } else if (it.armor) {
    const dark = base.clone().multiplyScalar(0.7);
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
      let on = false;
      if (it.armor === 'head') on = y >= 3 && y <= 10 && x >= 3 && x <= 12 && !(y > 6 && x > 5 && x < 10);
      if (it.armor === 'chest') on = y >= 2 && y <= 14 && x >= 1 && x <= 14 && !(y < 6 && x > 4 && x < 11) && !(y > 6 && (x < 4 || x > 11));
      if (it.armor === 'legs') on = y >= 2 && y <= 14 && x >= 3 && x <= 12 && !(y > 5 && x > 6 && x < 9);
      if (it.armor === 'feet') on = y >= 8 && y <= 13 && ((x >= 1 && x <= 6) || (x >= 9 && x <= 14));
      if (on) px(x, y, (x + y) % 5 === 0 ? dark : base);
    }
  } else if (it.food) {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++)
      if ((x - 8) ** 2 + (y - 9) ** 2 < 26) px(x, y, base.clone().multiplyScalar(0.8 + Math.random() * 0.4));
    if (id === 103) px(8, 2, new THREE.Color(0x5a3a1a)), px(8, 3, new THREE.Color(0x5a3a1a)), px(9, 3, new THREE.Color(0x3a8a2a));
    if (id !== 103) for (let y = 11; y < 15; y++) px(3, y, new THREE.Color(0xf4ecd8)), px(4, y, new THREE.Color(0xf4ecd8));
  } else if (id === 100) {
    for (let i = 3; i < 14; i++) px(i, 16 - i, base), px(i + 1, 16 - i, base.clone().multiplyScalar(0.7));
  } else {
    for (let x = 3; x < 13; x++) for (let y = 5; y < 12; y++)
      if (!(id === 102 && ((y === 5 && (x < 5 || x > 10))))) px(x, y, base.clone().multiplyScalar(0.8 + Math.random() * 0.4));
  }
  canvasCache[id] = c;
  return c;
}
const iconURL = {};
const icon = id => iconURL[id] || (iconURL[id] = itemCanvas(id).toDataURL());
const texCache = {};
function itemTexture(id) {
  if (texCache[id]) return texCache[id];
  const tex = new THREE.CanvasTexture(itemCanvas(id));
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  return texCache[id] = tex;
}

// ================= Sahne =================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
// Performans: telefonda daha kısa görüş mesafesi ve düşük çözünürlük. Haritanın tamamı yine var,
// sadece uzaktaki chunk'lar çizilmiyor (sise karışıyorlar zaten).
const LOW = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 || /[?&]mobil/.test(location.search);
const VIEW = LOW ? 4 : 6;                                  // görüş mesafesi (chunk = 16 blok)
scene.fog = new THREE.Fog(0x87ceeb, VIEW * 16 * 0.45, VIEW * 16 - 6);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, VIEW * 16 + 8);
const renderer = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LOW ? 1 : 1.25));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const hemi = new THREE.HemisphereLight(0xffffff, 0x556655, 0.8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0.7);
sun.position.set(50, 100, 30); scene.add(sun);
// Birinci şahıs el: elindeki eşya ekranın sağ altında görünür
scene.add(camera);
const fpHand = new THREE.Group(); fpHand.position.set(0.42, -0.36, -0.62); camera.add(fpHand);
const fpArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.5), new THREE.MeshLambertMaterial({ color: 0xe0b080 }));
fpArm.position.set(0.06, -0.06, 0.12); fpHand.add(fpArm);
const fpItem = new THREE.Group(); fpHand.add(fpItem);
let handSwing = 0;
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ================= Dünya =================
// Bloklar düz bir dizide: 128×128×64 ≈ 1 milyon bayt
const world = new Uint8Array(SIZE * SIZE * HEIGHT);
const key = (x, y, z) => `${x},${y},${z}`;
const inside = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < SIZE && z < SIZE && y < HEIGHT;
const idx = (x, y, z) => (y * SIZE + z) * SIZE + x;
const getBlock = (x, y, z) => inside(x, y, z) ? world[idx(x, y, z)] : 0;
const putBlock = (x, y, z, t) => { if (inside(x, y, z)) world[idx(x, y, z)] = t; };

// Tohumlu "value noise": aynı SEED = aynı dünya
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ SEED;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const smooth = t => t * t * (3 - 2 * t);
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const noise2 = (x, z) => noise3(x, 0.5, z);
const rand = (x, y, z) => hash(x * 7 + 3, y * 13 + 5, z * 11 + 7);

function generate() {
  const heights = new Int16Array(SIZE * SIZE);
  for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
    // Tepeler + dağlar
    const f = noise2(x / 40, z / 40) + noise2(x / 18, z / 18) * 0.5 + noise2(x / 8, z / 8) * 0.2;
    const m = noise2(x / 70 + 50, z / 70 + 50);
    let h = 26 + Math.floor((f - 0.85) * 20) + (m > 0.6 ? Math.floor((m - 0.6) * 60) : 0);
    h = Math.max(8, Math.min(HEIGHT - 10, h));
    heights[x * SIZE + z] = h;
    for (let y = 0; y <= h; y++) {
      let t;
      if (y === 0 || (y === 1 && rand(x, y, z) < 0.5)) t = 16;            // ana kaya
      else if (y === h) t = h <= 22 ? 6 : h > 40 ? 3 : 1;                 // alçak yer kum, dağ tepesi taş
      else if (y > h - 4) t = h <= 22 ? 6 : 2;
      else {
        t = 3;
        // Maden damarları: derine indikçe nadir madenler
        if (y < 8 && noise3(x / 2.5 + 300, y / 2.5, z / 2.5) > 0.92) t = 15;      // elmas: çok nadir, en dipte
        else if (y < 16 && noise3(x / 2.5 + 200, y / 2.5, z / 2.5) > 0.9) t = 14;  // altın: nadir
        else if (y < 36 && noise3(x / 3 + 100, y / 3, z / 3) > 0.83) t = 12;      // demir: biraz azaldı
        else if (noise3(x / 3, y / 3 + 50, z / 3) > 0.76) t = 11;
      }
      // Mağaralar: iki gürültünün kesiştiği "solucan" tüneller + derinde büyük oyuklar
      if (t !== 16 && y > 1) {
        const a = noise3(x / 14, y / 10, z / 14), b = noise3(x / 14 + 500, y / 10, z / 14);
        const tunnel = Math.abs(a - 0.5) < 0.045 && Math.abs(b - 0.5) < 0.045;
        const cavern = y < 22 && noise3(x / 22 + 900, y / 14, z / 22) > 0.74;
        if (tunnel || cavern) t = 0;
      }
      if (t) world[idx(x, y, z)] = t;
    }
  }
  // Ağaçlar
  for (let x = 3; x < SIZE - 3; x++) for (let z = 3; z < SIZE - 3; z++) {
    const h = heights[x * SIZE + z];
    if (getBlock(x, h, z) !== 1 || rand(x, 0, z) < 0.982) continue;
    const th = 4 + Math.floor(rand(x, 1, z) * 3);
    for (let t = 1; t <= th; t++) putBlock(x, h + t, z, 4);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = th - 1; dy <= th + 1; dy++)
      if (Math.abs(dx) + Math.abs(dz) + (dy - th + 1) < 4 && !getBlock(x + dx, h + dy, z + dz)) putBlock(x + dx, h + dy, z + dz, 5);
  }
}
generate();

// ---------- Chunk çizimi: her 16×16 sütun kendi mesh'lerine sahip, sadece değişen chunk yeniden çizilir
const geo = new THREE.BoxGeometry(1, 1, 1);
const materials = {};
for (const t of BLOCK_IDS) {
  const glass = ITEMS[t].glass;
  materials[t] = new THREE.MeshLambertMaterial({ map: itemTexture(t), transparent: !!glass, opacity: glass ? 0.45 : 1, depthWrite: !glass });
}
const opaque = (x, y, z) => { const t = getBlock(x, y, z); return t && ITEMS[t] && !ITEMS[t].glass && !ITEMS[t].thin; };
// Kapılar ince panel olarak çizilir: kapalı = blok ortasında, açık = bir kenara yaslanmış
const doorClosedGeo = new THREE.BoxGeometry(1, 1, 0.15), doorOpenGeo = new THREE.BoxGeometry(0.15, 1, 1).translate(-0.425, 0, 0);
const signGeo = new THREE.BoxGeometry(0.9, 0.55, 0.08).translate(0, 0.1, 0);
const torchGeo = new THREE.BoxGeometry(0.14, 0.6, 0.14).translate(0, -0.2, 0);
const geoFor = t => t === 30 ? doorClosedGeo : t === 31 ? doorOpenGeo : t === 32 ? signGeo : t === 33 ? torchGeo : geo;
// Meşaleler: en yakın 8 tanesine gerçek ışık verilir (çok ışık oyunu yavaşlatır)
const torches = new Set();
const torchLights = Array.from({ length: 8 }, () => { const l = new THREE.PointLight(0xffaa44, 0, 11, 1); scene.add(l); return l; });
function updateTorchLights() {
  const p = player.pos, near = [];
  for (const k of torches) { const [x, y, z] = k.split(',').map(Number); const d = (x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2; if (d < 900) near.push([d, x, y, z]); }
  near.sort((a, b) => a[0] - b[0]);
  torchLights.forEach((l, i) => { const n = near[i]; if (n) { l.position.set(n[1] + 0.5, n[2] + 0.75, n[3] + 0.5); l.intensity = 2.2 + Math.sin(performance.now() / 90 + i) * 0.15; } else l.intensity = 0; });
}

// ================= Tabelalar =================
// Yazı tabelanın üstünde, her zaman sana dönük bir etiket olarak görünür.
// Online'da "players/sign_x_y_z" altında saklanır, herkes aynı yazıyı görür.
const signs = {};                                         // "x_y_z" -> sprite
const localSigns = JSON.parse(localStorage.getItem('signs') || '{}');
function showSign(k, txt) {
  if (signs[k]) { scene.remove(signs[k]); delete signs[k]; }
  if (!txt) return;
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#c9a26b'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#6b4a24'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 150);
  g.fillStyle = '#2a1a08'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = String(txt).split(' '), lines = [''];      // basit satır kaydırma (en fazla 3 satır)
  for (const w of words) { const t = (lines[lines.length - 1] + ' ' + w).trim(); if (g.measureText(t).width > 470 && lines.length < 3) lines.push(w); else lines[lines.length - 1] = t; }
  lines.forEach((l, i) => g.fillText(l, 256, 80 + (i - (lines.length - 1) / 2) * 44));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  const [x, y, z] = k.split('_').map(Number);
  s.scale.set(1.6, 0.5, 1); s.position.set(x + 0.5, y + 1.15, z + 0.5);
  s.userData.txt = txt;
  scene.add(s); signs[k] = s;
}
function writeSign(x, y, z, txt) {
  const k = `${x}_${y}_${z}`; txt = String(txt || '').slice(0, 60);
  showSign(k, txt);
  if (net.online) net.setSign(k, txt);
  else { if (txt) localSigns[k] = txt; else delete localSigns[k]; localStorage.setItem('signs', JSON.stringify(localSigns)); }
}
function askSign(x, y, z) {
  const k = `${x}_${y}_${z}`;
  const old = signs[k] ? signs[k].userData.txt : '';
  mining = false; for (const kk in keys) keys[kk] = false;
  const t = prompt('Tabelaya ne yazılsın? (en fazla 60 harf)', old || '');
  if (t !== null) writeSign(x, y, z, t);
}
for (const k in localSigns) setTimeout(() => showSign(k, localSigns[k]));
const exposed = (x, y, z) =>
  !opaque(x + 1, y, z) || !opaque(x - 1, y, z) || !opaque(x, y + 1, z) ||
  (y > 0 && !opaque(x, y - 1, z)) || !opaque(x, y, z + 1) || !opaque(x, y, z - 1);

const NC = SIZE / CH;
const chunks = [];                 // chunks[cx*NC+cz] = [mesh, ...]
const dirtyChunks = new Set();
for (let i = 0; i < NC * NC; i++) { chunks.push([]); dirtyChunks.add(i); }
const mat4 = new THREE.Matrix4();
function buildChunk(ci) {
  for (const m of chunks[ci]) { scene.remove(m); m.dispose(); }
  const cx = Math.floor(ci / NC) * CH, cz = (ci % NC) * CH;
  const lists = {};
  for (let y = 0; y < HEIGHT; y++) for (let z = cz; z < cz + CH; z++) for (let x = cx; x < cx + CH; x++) {
    const t = world[idx(x, y, z)];
    if (!t || !exposed(x, y, z)) continue;
    (lists[t] || (lists[t] = [])).push(x, y, z);
  }
  chunks[ci] = [];
  for (const t in lists) {
    const L = lists[t], n = L.length / 3;
    const m = new THREE.InstancedMesh(geoFor(+t), materials[t], n);
    for (let i = 0; i < n; i++) { mat4.makeTranslation(L[i * 3] + 0.5, L[i * 3 + 1] + 0.5, L[i * 3 + 2] + 0.5); m.setMatrixAt(i, mat4); }
    m.computeBoundingSphere();
    scene.add(m); chunks[ci].push(m);
  }
}
const chunkOf = (x, z) => Math.floor(x / CH) * NC + Math.floor(z / CH);
function markDirty(x, z) {
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, nz = z + dz;
    if (nx >= 0 && nz >= 0 && nx < SIZE && nz < SIZE) dirtyChunks.add(chunkOf(nx, nz));
  }
}
// Kare başına en fazla birkaç chunk çiz (takılmasın); yakındakiler önce
function rebuildSome(limit) {
  if (!dirtyChunks.size) return;
  const pcx = Math.floor(camera.position.x / CH), pcz = Math.floor(camera.position.z / CH);
  const near = ci => Math.hypot(Math.floor(ci / NC) - pcx, ci % NC - pcz) <= VIEW + 1;
  const list = [...dirtyChunks].filter(near).sort((a, b) =>
    Math.hypot(Math.floor(a / NC) - pcx, a % NC - pcz) - Math.hypot(Math.floor(b / NC) - pcx, b % NC - pcz));
  for (const ci of list.slice(0, limit)) { dirtyChunks.delete(ci); buildChunk(ci); }
}
// Yarım saniyede bir: görüş mesafesi dışındaki chunk'ları gizle, çok uzaktakilerin belleğini boşalt,
// uzaktaki hayvan/asker/oyuncu modellerini de çizme
let cullT = 0;
function cullFar(dt) {
  if ((cullT -= dt) > 0) return; cullT = 0.5;
  const pcx = Math.floor(camera.position.x / CH), pcz = Math.floor(camera.position.z / CH);
  for (let ci = 0; ci < chunks.length; ci++) {
    const d = Math.hypot(Math.floor(ci / NC) - pcx, ci % NC - pcz), ms = chunks[ci];
    if (d > VIEW + 3 && ms.length) { for (const m of ms) { scene.remove(m); m.dispose(); } chunks[ci] = []; dirtyChunks.add(ci); }
    else for (const m of ms) m.visible = d <= VIEW + 0.8;
  }
  const far2 = (VIEW * 16 * 0.75) ** 2, cp = camera.position;
  for (const a of animals) { const p = a.g.position; a.g.visible = (p.x - cp.x) ** 2 + (p.z - cp.z) ** 2 < far2; }
  for (const pid in others) { const p = others[pid].position; others[pid].visible = (p.x - cp.x) ** 2 + (p.z - cp.z) ** 2 < far2 * 1.5; }
}
function setBlock(x, y, z, t, fromNet = false) {
  if (!inside(x, y, z) || (t && !materials[t])) return;   // bilinmeyen blok (daha yeni sürümden) yok sayılır
  world[idx(x, y, z)] = t;
  if (t === 33) torches.add(key(x, y, z)); else torches.delete(key(x, y, z));
  if (t !== 32 && signs[`${x}_${y}_${z}`]) showSign(`${x}_${y}_${z}`, '');   // tabela kırıldıysa yazısı da gitsin
  markDirty(x, z);
  if (!fromNet) net.sendBlock(x, y, z, t);
}

// Voxel ışın takibi (DDA): nişangahın baktığı ilk blok + hangi yüzüne bakıldığı
function voxelRay(origin, dir, maxDist) {
  let x = Math.floor(origin.x), y = Math.floor(origin.y), z = Math.floor(origin.z);
  const sx = Math.sign(dir.x), sy = Math.sign(dir.y), sz = Math.sign(dir.z);
  const tdx = Math.abs(1 / dir.x), tdy = Math.abs(1 / dir.y), tdz = Math.abs(1 / dir.z);
  let tx = (sx > 0 ? x + 1 - origin.x : origin.x - x) * tdx;
  let ty = (sy > 0 ? y + 1 - origin.y : origin.y - y) * tdy;
  let tz = (sz > 0 ? z + 1 - origin.z : origin.z - z) * tdz;
  let n = [0, 0, 0], dist = 0;
  while (dist <= maxDist) {
    const t = getBlock(x, y, z);
    if (t) return { x, y, z, t, normal: n, distance: dist };
    if (tx < ty && tx < tz) { x += sx; dist = tx; tx += tdx; n = [-sx, 0, 0]; }
    else if (ty < tz) { y += sy; dist = ty; ty += tdy; n = [0, -sy, 0]; }
    else { z += sz; dist = tz; tz += tdz; n = [0, 0, -sz]; }
  }
  return null;
}

// ================= Oyuncu =================
// Doğma noktası: haritanın ortasında en üstteki bloğun üstü (düşme hasarı almamak için)
function spawnPoint() {
  const c = 64;                                    // eski haritanın ortası: herkesin yapıları burada
  for (let r = 0; r < 40; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
    const y = surfaceY(c + dx, c + dz);        // açıkta bir çimen bul (ağaç tepesi değil)
    if (y > 0) return new THREE.Vector3(c + dx + 0.5, y + 0.01, c + dz + 0.5);
  }
  let y = HEIGHT - 1; while (y > 0 && !getBlock(c, y, c)) y--;
  return new THREE.Vector3(c + 0.5, y + 1.01, c + 0.5);
}
const player = { pos: spawnPoint(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: false };
{ // son kaldığın yerden devam et
  const sp = JSON.parse(localStorage.getItem('pos2') || 'null');
  if (sp && sp.x > 0 && sp.z > 0 && sp.x < SIZE && sp.z < SIZE && sp.y > 0) { player.pos.set(sp.x, sp.y + 0.05, sp.z); player.yaw = sp.r || 0; }
}
const keys = {};
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0 || location.search.includes('mobil');
let touchPlay = false;
const isLocked = () => document.pointerLockElement === renderer.domElement || touchPlay;
const joy = { x: 0, y: 0 };
// Masaüstünde fareyi kilitler; telefonda tam ekrana geçip oyunu başlatır
function lockOrPlay() {
  if (!touch) { renderer.domElement.requestPointerLock(); return; }
  touchPlay = true; menu.style.display = 'none';
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen)
    el.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
}
addEventListener('mousemove', e => {
  if (!isLocked()) return;
  player.yaw -= e.movementX * 0.002;
  player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch - e.movementY * 0.002));
});
const solid = (x, y, z) => { const t = getBlock(Math.floor(x), Math.floor(y), Math.floor(z)); return t !== 0 && !ITEMS[t]?.pass; };
function collides(p) {
  const r = 0.3;
  for (const dx of [-r, r]) for (const dz of [-r, r]) for (const dy of [0, 0.9, 1.7])
    if (solid(p.x + dx, p.y + dy, p.z + dz)) return true;
  return false;
}
function physics(dt) {
  const speed = keys.ShiftLeft ? 8 : 5;
  const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)), r = new THREE.Vector3(-f.z, 0, f.x);
  const move = new THREE.Vector3();
  if (keys.KeyW) move.add(f); if (keys.KeyS) move.sub(f);
  if (keys.KeyD) move.add(r); if (keys.KeyA) move.sub(r);
  if (joy.x || joy.y) move.addScaledVector(f, -joy.y).addScaledVector(r, joy.x);
  move.normalize().multiplyScalar(speed);
  player.vel.x = move.x; player.vel.z = move.z;
  player.vel.y -= 25 * dt;
  if (keys.Space && player.onGround) player.vel.y = 8.5;
  for (const axis of ['x', 'y', 'z']) {
    const old = player.pos[axis];
    player.pos[axis] += player.vel[axis] * dt;
    if (collides(player.pos)) {
      player.pos[axis] = old;
      if (axis === 'y' && player.vel.y < -15) damage(Math.floor((-player.vel.y - 13) / 1.5)); // düşme hasarı
      if (axis === 'y') { player.onGround = player.vel.y < 0; player.vel.y = 0; }
    } else if (axis === 'y') player.onGround = false;
  }
  if (player.pos.y < -20) { player.pos.copy(spawnPoint()); player.vel.set(0, 0, 0); }
  camera.position.set(player.pos.x, player.pos.y + 1.6, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
}

// ================= Envanter & hotbar =================
const inv = JSON.parse(localStorage.getItem('inv2') || '{}');   // id -> adet
const hot = JSON.parse(localStorage.getItem('hot2') || '[0,0,0,0,0,0,0,0,0]'); // 9 slot
let slot = 0, invOpen = false;
const held = () => (inv[hot[slot]] ? hot[slot] : 0);
// Giyilen zırh: yuva -> eşya id
const armor = Object.assign({ head: 0, chest: 0, legs: 0, feet: 0 }, JSON.parse(localStorage.getItem('armor') || '{}'));
const armorDef = () => Object.values(armor).reduce((s, id) => s + (ITEMS[id]?.def || 0), 0);
// Dayanıklılık (eşyanın canı): aletler ve zırhlar kullandıkça yıpranır, 0 olunca kırılır.
// Aynı türden birden fazla aletin varsa sadece kullanılan yıpranır; kırılınca sıradaki tam canla gelir.
const TOOL_DUR = [60, 130, 250, 1560], ARMOR_DUR = [80, 110, 240, 500];
const maxDur = id => {
  const it = ITEMS[id]; if (!it) return 0;
  if (it.toolKind) return TOOL_DUR[it.tier - 1] || 0;
  if (it.armor) return ARMOR_DUR[Math.floor((id - 130) / 4)] || 100;
  return 0;
};
const dur = JSON.parse(localStorage.getItem('dur') || '{}');          // alet id -> kalan can
const armorDur = JSON.parse(localStorage.getItem('armorDur') || '{}'); // yuva -> kalan can
const durOf = id => dur[id] ?? maxDur(id);
function wearTool(n = 1) {
  const id = held(); if (!maxDur(id)) return;
  dur[id] = durOf(id) - n;
  if (dur[id] <= 0) { delete dur[id]; inv[id]--; addChat('', `💥 ${ITEMS[id].name} kırıldı!`, true); }
  save();
}
function wearArmor() {
  for (const s in armor) {
    const id = armor[s]; if (!id) continue;
    armorDur[s] = (armorDur[s] ?? maxDur(id)) - 1;
    if (armorDur[s] <= 0) { delete armorDur[s]; armor[s] = 0; addChat('', `💥 ${ITEMS[id].name} kırıldı!`, true); }
  }
  save();
}
const bar = document.getElementById('bar');
for (let i = 0; i < 9; i++) bar.appendChild(document.createElement('div'));
function save() {
  for (let i = 0; i < 9; i++) if (!inv[hot[i]]) hot[i] = 0;
  for (const id in inv) if (inv[id] <= 0) delete inv[id];
  localStorage.setItem('inv2', JSON.stringify(inv)); localStorage.setItem('hot2', JSON.stringify(hot));
  localStorage.setItem('armor', JSON.stringify(armor));
  localStorage.setItem('dur', JSON.stringify(dur)); localStorage.setItem('armorDur', JSON.stringify(armorDur));
  const ab = document.querySelector('#stats .ar b'); if (ab) ab.style.width = (armorDef() / 20) * 100 + '%';
  [...bar.children].forEach((d, i) => {
    const id = hot[i];
    d.style.backgroundImage = id ? `url(${icon(id)})` : 'none';
    d.textContent = id && inv[id] > 1 ? inv[id] : '';
    d.title = id ? ITEMS[id].name : '';
    d.classList.toggle('sel', i === slot);
    const md = maxDur(id), r = md ? durOf(id) / md : 1;      // yıpranmışsa altta renkli can çizgisi
    d.style.boxShadow = md && r < 1 ? `inset 0 -4px 0 0 hsl(${r * 120},90%,45%)` : '';
  });
  if (invOpen) renderInv();
}
function addItem(id, n = 1) {
  inv[id] = (inv[id] || 0) + n;
  if (!hot.includes(id)) { const free = hot.indexOf(0); if (free >= 0) hot[free] = id; }
  save();
}
function selectSlot(i) {
  slot = i; save();
  const nm = document.getElementById('itemname');
  nm.textContent = held() ? ITEMS[held()].name : '';
  nm.style.opacity = 1; clearTimeout(nm._t); nm._t = setTimeout(() => nm.style.opacity = 0, 1500);
}
save();
addEventListener('wheel', e => { if (isLocked()) selectSlot((slot + (e.deltaY > 0 ? 1 : 8)) % 9); });

const invEl = document.getElementById('inv');
function nearBlock(type) {
  const p = player.pos.clone().floor();
  for (let x = -4; x <= 4; x++) for (let y = -2; y <= 3; y++) for (let z = -4; z <= 4; z++)
    if (getBlock(p.x + x, p.y + y, p.z + z) === type) return true;
  return false;
}
const ic = id => `<img src="${icon(id)}">`;
let onlyCraftable = false;
function renderInv() {
  if (openWorkerId) { renderWorker(); return; }
  if (openChestKey) {                                 // sandık ekranı
    let h = '<h2>📦 Sandık <small>(tıkla → al)</small></h2><div class="grid">';
    const cids = Object.keys(chestView).filter(k => chestView[k] > 0 && ITEMS[k]);
    if (!cids.length) h += '<p>Boş.</p>';
    for (const id of cids) h += `<div class="slot cslot" data-cid="${id}">${ic(id)}${ITEMS[id].name}<b>${chestView[id]}</b></div>`;
    h += '</div><h2>Envanter <small>(tıkla → sandığa koy)</small></h2><div class="grid">';
    for (const id of Object.keys(inv)) h += `<div class="slot pslot" data-pid="${id}">${ic(id)}${ITEMS[id].name}<b>${inv[id]}</b></div>`;
    invEl.innerHTML = h + '</div><p><button id="invClose">Kapat</button> (veya E)</p>';
    return;
  }
  const st = { table: nearBlock(10), furnace: nearBlock(13) };
  const q = invSearch.trim().toLocaleLowerCase('tr');
  const hit = id => !q || ITEMS[id].name.toLocaleLowerCase('tr').includes(q);
  let h = `<div class="tabs"><button data-tab="inv" class="${invTab === 'inv' ? 'on' : ''}">🎒 Envanter</button>` +
          `<button data-tab="book" class="${invTab === 'book' ? 'on' : ''}">📖 Tarif Kitabı</button>` +
          `<input id="invSearch" placeholder="🔍 Eşya ara..." value="${esc(invSearch)}" autocomplete="off"></div>`;
  if (invTab === 'book') {                            // bütün eşyalar ve nasıl elde edildikleri
    const ids = Object.keys(ITEMS).map(Number).filter(id => !ITEMS[id].hidden && hit(id));
    h += `<p class="st">${ids.length} eşya · 🪵 = çalışma masası gerekir · 🔥 = fırın gerekir</p>`;
    if (!ids.length) h += '<p>Bulunamadı.</p>';
    for (const id of ids) {
      const recs = RECIPES.filter(r => r.out[0] === id);
      const used = [...new Set(RECIPES.filter(r => r.in[id]).map(r => ITEMS[r.out[0]].name))];
      h += `<div class="book">${ic(id)}<b>${ITEMS[id].name}</b> <small>(sende: ${inv[id] || 0})</small>`;
      for (const r of recs) h += `<div>🔨 ${Object.entries(r.in).map(([t, n]) => `${n}${ic(t)}${ITEMS[t].name}`).join(' + ')} → ${r.out[1]} tane${r.st === 'table' ? ' 🪵' : r.st === 'furnace' ? ' 🔥' : ''}</div>`;
      const src = howGet(id); if (src) h += `<div>🌍 ${src}</div>`;
      if (!recs.length && !src) h += '<div>🌍 Dünyada bulunur, kırarak toplanır.</div>';
      if (used.length) h += `<div><small>Kullanıldığı yer: ${used.slice(0, 8).join(', ')}${used.length > 8 ? '…' : ''}</small></div>`;
      h += '</div>';
    }
    invEl.innerHTML = h + '<p><button id="invClose">Kapat</button> (veya E)</p>';
    keepSearchFocus(); return;
  }
  const SLOT_NAMES = { head: 'Kask', chest: 'Göğüslük', legs: 'Pantolon', feet: 'Bot' };
  h += `<h2>Zırh <small>(🛡 ${armorDef()}/20 · tıkla → çıkar)</small></h2><div class="grid">`;
  for (const s in armor) h += armor[s]
    ? `<div class="slot worn" data-slot="${s}">${ic(armor[s])}${ITEMS[armor[s]].name} <small>❤${armorDur[s] ?? maxDur(armor[s])}/${maxDur(armor[s])}</small></div>`
    : `<div class="slot empty">${SLOT_NAMES[s]}: boş</div>`;
  h += '</div><h2>Envanter <small>(tıkla → hotbar\'a koy · zırhsa giy)</small></h2><div class="grid">';
  const ids = Object.keys(inv).filter(hit);
  if (!ids.length) h += q ? '<p>Çantanda bu isimde eşya yok.</p>' : '<p>Boş. Blok kır, düşenleri topla!</p>';
  for (const id of ids) h += `<div class="slot" data-id="${id}">${ic(id)}${ITEMS[id].name}${maxDur(id) ? ` <small>❤${durOf(id)}/${maxDur(id)}</small>` : ''}<b>${inv[id]}</b></div>`;
  h += '</div><h2>Üretim</h2><p class="st">Çalışma masası: ' + (st.table ? '✅' : '❌') + ' · Fırın: ' + (st.furnace ? '✅' : '❌') +
       ' · <label><input type="checkbox" id="onlyOk" ' + (onlyCraftable ? 'checked' : '') + '> sadece yapabileceklerim</label></p><div class="grid">';
  // Yapılabilenler önce
  const list = RECIPES.map((r, i) => ({ r, i, ok: (!r.st || st[r.st]) && Object.entries(r.in).every(([t, n]) => (inv[t] || 0) >= n) }))
    .sort((a, b) => b.ok - a.ok);
  for (const { r, i, ok } of list) {
    if (onlyCraftable && !ok) continue;
    if (q && !hit(r.out[0]) && !Object.keys(r.in).some(hit)) continue;   // aramaya uyan tarifler
    const need = Object.entries(r.in).map(([t, n]) => `${n}${ic(t)}`).join(' + ');
    h += `<button class="rec" data-i="${i}" ${ok ? '' : 'disabled'} title="${r.st === 'table' ? 'Çalışma masası gerekir' : r.st === 'furnace' ? 'Fırın gerekir' : ''}">${need} → ${r.out[1]}${ic(r.out[0])} ${ITEMS[r.out[0]].name}${r.st === 'table' ? ' 🪵' : r.st === 'furnace' ? ' 🔥' : ''}</button>`;
  }
  invEl.innerHTML = h + '</div><p><button id="invClose">Kapat</button> (veya E)</p>';
  keepSearchFocus();
}
let invSearch = '', invTab = 'inv', searchFocused = false;
// Yeniden çizince arama kutusu odağını ve imleç yerini kaybetmesin
function keepSearchFocus() {
  const s = document.getElementById('invSearch');
  if (s && searchFocused) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
}
invEl.addEventListener('input', e => { if (e.target.id === 'invSearch') { invSearch = e.target.value; searchFocused = true; renderInv(); } });
invEl.addEventListener('focusin', e => { if (e.target.id === 'invSearch') searchFocused = true; });
invEl.addEventListener('focusout', e => { if (e.target.id === 'invSearch') setTimeout(() => { if (document.activeElement?.id !== 'invSearch') searchFocused = false; }); });
invEl.addEventListener('keydown', e => {             // arama kutusuna yazarken oyun tuşları çalışmasın
  if (e.target.id !== 'invSearch') return;
  e.stopPropagation();
  if (e.key === 'Escape') { e.target.blur(); searchFocused = false; }
});
// Tarifle yapılamayan (ya da başka yoldan da gelen) eşyaların nereden bulunduğu
function howGet(id) {
  const tier = n => ['', 'tahta', 'taş', 'demir'][n] || 'demir';
  const S = {
    1: 'Yerin üstünde. Kırınca Toprak düşer.', 5: 'Ağaçlarda. Kırınca bazen Elma, Çubuk ya da Yaprak düşer.',
    16: 'Dünyanın en dibinde. Kırılamaz.', 100: 'Yaprak kırınca da düşer.', 101: 'Kömür Cevheri kırınca düşer.',
    102: 'Askerleri yenince de düşer.', 103: 'Yaprak kırınca (az ihtimalle) ve askerlerden düşer.', 104: 'Koyun, inek ve tavuklardan düşer.',
    107: 'Elmas Cevheri kırınca düşer (en dipte, çok nadir).', 108: 'İneklerden ve askerlerden düşer.', 19: 'Koyunlardan düşer.',
  };
  if (S[id]) return S[id];
  const it = ITEMS[id];
  if ([2, 3, 4, 6, 11, 12, 14, 15].includes(id)) return 'Dünyada bulunur, kırarak toplanır' + (it.need ? ` (en az ${tier(it.need)} kazma gerekir).` : '.');
  return '';
}
invEl.addEventListener('click', e => {
  if (e.target.id === 'invClose') { toggleInv(); return; }
  const tb = e.target.closest('[data-tab]'); if (tb) { invTab = tb.dataset.tab; renderInv(); return; }
  const wb = e.target.closest('[data-wk]'); if (wb) { workerAction(wb.dataset.wk); return; }
  const cs = e.target.closest('.cslot'); if (cs) { chestTake(+cs.dataset.cid); return; }
  const ps = e.target.closest('.pslot'); if (ps) { chestPut(+ps.dataset.pid); return; }
  if (e.target.id === 'onlyOk') { onlyCraftable = e.target.checked; renderInv(); return; }
  const w = e.target.closest('.worn');
  if (w) { const s = w.dataset.slot; addItem(armor[s]); armor[s] = 0; save(); return; }   // zırhı çıkar
  const s = e.target.closest('.slot[data-id]');
  if (s) {
    const id = +s.dataset.id, it = ITEMS[id];
    if (it.armor) {                                   // zırhı giy (eskisi envantere döner)
      const old = armor[it.armor]; armor[it.armor] = id; inv[id]--;
      if (old) addItem(old); else save();
      return;
    }
    const j = hot.indexOf(id); if (j >= 0) hot[j] = 0; hot[slot] = id; save(); return;
  }
  const b = e.target.closest('.rec'); if (!b || b.disabled) return;
  const r = RECIPES[b.dataset.i];
  for (const [t, n] of Object.entries(r.in)) inv[t] -= n;
  addItem(r.out[0], r.out[1]);
});
function toggleInv() {
  invOpen = !invOpen;
  invEl.style.display = invOpen ? 'block' : 'none';
  if (invOpen) { renderInv(); menu.style.display = 'none'; document.exitPointerLock(); }
  else { closeChest(); openWorkerId = null; if (!touch) menu.style.display = 'flex'; lockOrPlay(); }
}

// ================= Sandık =================
// Online'da içerik Firebase'de "players/chest_x_y_z" altında durur (herkes aynı sandığı görür)
let openChestKey = null, chestView = {}, chestUnsub = null;
const localChests = JSON.parse(localStorage.getItem('chests') || '{}');
const saveChests = () => localStorage.setItem('chests', JSON.stringify(localChests));
function openChest(x, y, z) {
  closeChest();
  openChestKey = `${x}_${y}_${z}`;
  chestView = net.online ? {} : (localChests[openChestKey] || (localChests[openChestKey] = {}));
  if (net.online) chestUnsub = net.watchChest(openChestKey, v => { chestView = v; if (invOpen) renderInv(); });
  if (!invOpen) toggleInv(); else renderInv();
}
function closeChest() { if (chestUnsub) chestUnsub(); chestUnsub = null; openChestKey = null; }
function chestTake(id) {
  const k = openChestKey; if (!k) return;
  if (net.online) { net.chestTake(k, id).then(n => { if (n) addItem(id, n); }); return; }
  const n = chestView[id] || 0; if (!n) return;
  delete chestView[id]; saveChests(); addItem(id, n);
}
function chestPut(id) {
  const k = openChestKey, n = inv[id] || 0; if (!k || !n) return;
  inv[id] = 0; save();
  if (net.online) { net.chestPut(k, id, n).then(ok => { if (!ok) addItem(id, n); }); return; }
  chestView[id] = (chestView[id] || 0) + n; saveChests(); renderInv();
}
function breakChest(x, y, z) {
  const k = `${x}_${y}_${z}`;
  const spill = c => { for (const id in c || {}) if (ITEMS[id] && c[id] > 0) spawnDrop(+id, x + 0.5, y + 0.5, z + 0.5, undefined, undefined, 0.4, c[id]); };
  if (net.online) net.chestClear(k).then(spill);
  else { spill(localChests[k]); delete localChests[k]; saveChests(); }
  if (openChestKey === k && invOpen) toggleInv();
}

// ================= Yere düşen eşyalar =================
const drops = [];
const dropGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
const dropMats = {};
// Online'da eşya Firebase'e yazılır, herkes görür; ilk dokunan alır
function spawnDrop(id, x, y, z, vx = (Math.random() - 0.5) * 2, vz = (Math.random() - 0.5) * 2, wait = 0.4, n = 1) {
  const d = { id, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), vx: +vx.toFixed(2), vz: +vz.toFixed(2), w: wait, t: Date.now(), n };
  if (net.online) net.sendDrop(d); else addDropLocal(null, d);
}
function addDropLocal(k, d) {
  const id = d.id; if (!ITEMS[id]) return;
  const mat = dropMats[id] || (dropMats[id] = new THREE.MeshLambertMaterial({ map: itemTexture(id), transparent: !ITEMS[id].block, alphaTest: 0.1 }));
  const m = new THREE.Mesh(dropGeo, mat);
  m.position.set(d.x, d.y, d.z); scene.add(m);
  drops.push({ m, id, k, n: Math.max(1, Math.min(999, +d.n || 1)), vy: 3, vx: d.vx, vz: d.vz, wait: d.w ?? 0.4, t: 0 });
}
function removeDropLocal(k) {
  const i = drops.findIndex(d => d.k === k);
  if (i >= 0) { scene.remove(drops[i].m); drops.splice(i, 1); }
}
// Elindeki eşyadan birini ileri fırlat
function throwItem() {
  const id = held(); if (!id || dead) return;
  inv[id]--; save();
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const c = camera.position;
  spawnDrop(id, c.x + dir.x * 0.5, c.y - 0.3, c.z + dir.z * 0.5, dir.x * 7, dir.z * 7, 1.5);
}
function updateDrops(dt) {
  const me = player.pos.clone(); me.y += 0.8;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i], p = d.m.position;
    d.t += dt; d.vy -= 20 * dt;
    const nx = p.x + d.vx * dt, nz = p.z + d.vz * dt;
    if (!solid(nx, p.y, nz)) { p.x = nx; p.z = nz; }
    const fr = Math.exp(-2.5 * dt); d.vx *= fr; d.vz *= fr;
    const ny = p.y + d.vy * dt;
    if (solid(p.x, ny - 0.15, p.z)) { p.y = Math.floor(ny - 0.15) + 1.15; d.vy = 0; } else p.y = ny;
    d.m.rotation.y += dt * 2;
    const dist = p.distanceTo(me);
    if (d.t > d.wait && dist < 2.2 && !dead && !d.claiming) {   // mıknatıs gibi çek
      p.lerp(me, Math.min(1, dt * 10));
      if (dist < 0.6) {
        if (!d.k) { addItem(d.id, d.n); scene.remove(d.m); drops.splice(i, 1); continue; }
        d.claiming = true;                           // online: aynı anda iki kişi alamasın
        net.claimDrop(d.k).then(ok => { if (ok) addItem(d.id, d.n); removeDropLocal(d.k); });
      }
    }
    if (d.t > 300 || p.y < -10) { if (d.k) net.removeDrop(d.k); scene.remove(d.m); drops.splice(i, 1); }
  }
}

// ================= Kırma & koyma =================
const ray = new THREE.Raycaster(); ray.far = 6;
const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0x000000 }));
outline.visible = false; scene.add(outline);
const camDir = new THREE.Vector3();
function aim() {
  camera.getWorldDirection(camDir);
  const hit = voxelRay(camera.position, camDir, 6);
  if (hit) { outline.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5); outline.visible = true; }
  else outline.visible = false;
  return hit;
}
// Kırma süresi ve düşüp düşmeyeceği
function mineInfo(t) {
  const b = ITEMS[t], tool = ITEMS[held()] || {};
  const right = tool.toolKind === b.tool;
  const tier = right ? tool.tier : 0;
  const canDrop = !b.need || tier >= b.need;
  let time = b.h / (right ? 1 + tool.tier * 1.5 : 1);
  if (!canDrop) time *= 3;
  return { time, canDrop };
}

let mining = false, mineKey = '', mineTime = 0;
const prog = document.getElementById('prog');
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousedown', e => {
  if (!isLocked()) return;
  if (dead) return;
  if (e.button === 0) { if (!tryAttack()) mining = true; return; }
  if (e.button === 2) useItem();
});
// Elde yiyecek varsa ye, yoksa blok koy
function useItem() {
  // Önce baktığın bloğa bak: sandıksa aç, kapıysa aç/kapa
  const hit = aim();
  const gl = golemAt(); if (gl) { if (gl.worker) openWorker(gl.name); else editGolem(gl.name); return; }
  if (held() === 151 && hit) {                       // işçiyi baktığın bloğun üstüne koy
    const nx = hit.x + hit.normal[0], ny = hit.y + hit.normal[1], nz = hit.z + hit.normal[2];
    if (!getBlock(nx, ny, nz) && !getBlock(nx, ny + 1, nz)) { inv[151]--; save(); placeWorker(nx, ny, nz); }
    return;
  }      // golemine sağ tık → dostları düzenle
  if (held() === 150 && hit) {                       // golemi baktığın bloğun üstüne kur
    const nx = hit.x + hit.normal[0], ny = hit.y + hit.normal[1], nz = hit.z + hit.normal[2];
    if (!getBlock(nx, ny, nz) && !getBlock(nx, ny + 1, nz)) { inv[150]--; save(); placeGolem(nx, ny, nz); }
    return;
  }
  if (hit && hit.t === 29) { openChest(hit.x, hit.y, hit.z); return; }
  if (hit && hit.t === 32) { askSign(hit.x, hit.y, hit.z); return; }   // tabelaya sağ tık → yazıyı değiştir
  if (hit && (hit.t === 30 || hit.t === 31)) { toggleDoor(hit.x, hit.y, hit.z); handSwing = 0.25; return; }
  const id = held();
  if (id && ITEMS[id].food) eat(id); else place();
}
// Kapının iki yarısını birlikte aç/kapa
function doorHalves(x, y, z) {
  const isDoor = t => t === 30 || t === 31;
  const ys = [y];
  if (isDoor(getBlock(x, y + 1, z))) ys.push(y + 1);
  if (isDoor(getBlock(x, y - 1, z))) ys.push(y - 1);
  return ys;
}
function toggleDoor(x, y, z) {
  const nt = getBlock(x, y, z) === 30 ? 31 : 30;
  for (const yy of doorHalves(x, y, z)) setBlock(x, yy, z, nt);
}
function place() {
  const id = held();
  if (!id || !ITEMS[id].block) return;
  const hit = aim(); if (!hit) return;
  const nx = hit.x + hit.normal[0], ny = hit.y + hit.normal[1], nz = hit.z + hit.normal[2];
  const p = player.pos;
  const inPlayer = Math.floor(p.x) === nx && Math.floor(p.z) === nz && (Math.floor(p.y) === ny || Math.floor(p.y + 1) === ny);
  if (inPlayer || ny >= HEIGHT || getBlock(nx, ny, nz)) return;
  if (id === 30) {                                   // kapı iki blok boyunda
    const inPlayer2 = Math.floor(p.x) === nx && Math.floor(p.z) === nz && Math.floor(p.y) === ny + 1;
    if (ny + 1 >= HEIGHT || getBlock(nx, ny + 1, nz) || inPlayer2) return;
    setBlock(nx, ny + 1, nz, 30);
  }
  setBlock(nx, ny, nz, id); inv[id]--; save(); handSwing = 0.25;
  if (id === 32) askSign(nx, ny, nz);
}
addEventListener('mouseup', e => { if (e.button === 0) mining = false; });

function updateMining(dt, hit) {
  if (!mining || !hit) { mineKey = ''; mineTime = 0; prog.style.display = 'none'; return; }
  const { t, x, y, z } = hit;
  const k = key(x, y, z);
  if (k !== mineKey) { mineKey = k; mineTime = 0; }
  mineTime += dt;
  const { time, canDrop } = mineInfo(t);
  prog.style.display = 'block';
  prog.firstElementChild.style.width = Math.min(100, (mineTime / time) * 100) + '%';
  prog.firstElementChild.style.background = canDrop ? '#fff' : '#e55';
  if (mineTime >= time) {
    if (t === 30 || t === 31) for (const yy of doorHalves(x, y, z)) if (yy !== y) setBlock(x, yy, z, 0); // diğer yarı da gider
    if (t === 29) breakChest(x, y, z);                 // içindekiler yere saçılır
    if (t === 32) writeSign(x, y, z, '');              // tabelanın yazısını sil
    setBlock(x, y, z, 0);
    if (canDrop) { const d = ITEMS[t].drop ? ITEMS[t].drop() : t; if (d) spawnDrop(d, x + 0.5, y + 0.5, z + 0.5); }
    if (ITEMS[t].h > 0.3) wearTool(ITEMS[held()]?.toolKind === 'sword' ? 2 : 1);   // kılıçla kazmak 2 kat yıpratır
    mineKey = ''; mineTime = 0;
  }
}

// ================= Can & açlık =================
const stats = JSON.parse(localStorage.getItem('stats') || '{"hp":20,"food":20}');
const hpBar = document.querySelector('#stats .hp b'), foodBar = document.querySelector('#stats .fd b');
const hurtEl = document.getElementById('hurt'), deadEl = document.getElementById('dead');
let dead = false, regenT = 0, starveT = 0, saveT = 0;
function drawStats() {
  hpBar.style.width = (stats.hp / 20) * 100 + '%';
  foodBar.style.width = (stats.food / 20) * 100 + '%';
}
// armored: zırh bu hasarı azaltır mı (vuruşlar evet; düşme ve açlık hayır)
function damage(n, armored = false) {
  if (dead || n <= 0) return;
  if (armored) { n *= 1 - Math.min(0.8, armorDef() * 0.04); wearArmor(); }
  stats.hp = Math.max(0, stats.hp - n);
  hurtEl.style.opacity = 0.5; setTimeout(() => hurtEl.style.opacity = 0, 150);
  if (stats.hp <= 0) die();
  drawStats();
}
// Eşyanın değeri: ne kadar yüksekse ölünce kaybolma şansı o kadar düşük
function itemValue(id) {
  if (id === 151) return 60;                                      // işçi
  if ([107, 15, 18].includes(id)) return 25;                      // elmas
  const it = ITEMS[id] || {};
  if (it.armor || it.toolKind) {                                  // alet/zırh: malzemesine göre
    const tier = it.toolKind ? it.tier : Math.floor((id - 130) / 4) + 1;   // zırh: 1 deri, 2 altın, 3 demir, 4 elmas
    return [1, 3, 6, 10, 25][tier] || 3;
  }
  if ([106, 14, 17, 109].includes(id)) return 12;                 // altın
  if ([102, 12, 22, 150].includes(id)) return 6;                  // demir, golem
  if ([101, 11, 23, 29, 13, 10].includes(id)) return 2;           // kömür, sandık, fırın, masa
  return 1;                                                       // sıradan bloklar
}
function die() {
  dead = true; mining = false; joy.x = joy.y = 0;
  // Ölünce çantadan rastgele 2 eşya kaybolur (her seferinde rastgele bir türden 1 tane)
  const lost = [];
  for (let i = 0; i < 2; i++) {
    const ids = Object.keys(inv).filter(id => inv[id] > 0);
    if (!ids.length) break;
    // Değerli eşyaların seçilme şansı daha düşük (ağırlık = 1 / değer)
    const w = ids.map(id => 1 / itemValue(+id)), sum = w.reduce((s, x) => s + x, 0);
    let r = Math.random() * sum, k = 0;
    while (k < ids.length - 1 && (r -= w[k]) > 0) k++;
    const id = ids[k];
    inv[id]--; lost.push(ITEMS[id].name);
    spawnDrop(+id, player.pos.x, player.pos.y + 0.8, player.pos.z, undefined, undefined, 3);   // yere düşer, 3 sn sonra alınabilir
  }
  if (lost.length) { save(); addChat('', `💀 Öldün! Yere düşenler: ${lost.join(', ')} (öldüğün yere gidip alabilirsin)`, true); }
  for (const k in keys) keys[k] = false;
  deadEl.style.display = 'flex'; menu.style.display = 'none';
  document.exitPointerLock();
}
document.getElementById('respawn').onclick = () => {
  stats.hp = 20; stats.food = 20; dead = false;
  player.pos.copy(spawnPoint()); player.vel.set(0, 0, 0);
  deadEl.style.display = 'none'; drawStats(); lockOrPlay();
};
function eat(id) {
  const it = ITEMS[id];
  if (stats.food >= 20 && !(it.heal && stats.hp < 20)) return;
  stats.food = Math.min(20, stats.food + it.food);
  if (it.heal) stats.hp = Math.min(20, stats.hp + it.heal);
  inv[id]--; save(); drawStats();
}
function updateStats(dt) {
  if (dead || !started) return;
  const moving = joy.x || joy.y || keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD;
  stats.food = Math.max(0, stats.food - dt * (moving ? (keys.ShiftLeft ? 0.05 : 0.02) : 0.008));
  if (stats.food >= 17 && stats.hp < 20) {          // tokken can yenilenir
    regenT += dt; if (regenT > 2) { regenT = 0; stats.hp = Math.min(20, stats.hp + 1); stats.food -= 0.5; }
  }
  if (stats.food <= 0) { starveT += dt; if (starveT > 4) { starveT = 0; damage(1); } } // açlık
  if ((saveT += dt) > 2) {
    saveT = 0;
    localStorage.setItem('stats', JSON.stringify(stats));
    const pos = { x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2), r: +player.yaw.toFixed(2) };
    localStorage.setItem('pos2', JSON.stringify(pos));
    localStorage.setItem('savedAt', Date.now());
    net.saveProgress({ inv, hot, stats, pos, armor, dur, armorDur, t: Date.now() });
  }
  drawStats();
}
drawStats();

// ================= Hayvanlar =================
const ANIMALS = {
  koyun: { hp: 8, body: 0xeeeeee, head: 0xd8c8b0, leg: 0xd8c8b0, size: [0.9, 0.8, 1.3], legH: 0.5, meat: [1, 2], extra: [19, 1, 2] },
  inek: { hp: 10, body: 0x5a3a22, head: 0x5a3a22, leg: 0x5a3a22, spots: 0xffffff, size: [0.9, 0.9, 1.5], legH: 0.6, meat: [1, 3], extra: [108, 0, 2] },
  tavuk: { hp: 4, body: 0xffffff, head: 0xffffff, leg: 0xf0a020, beak: 0xf0a020, size: [0.4, 0.45, 0.55], legH: 0.3, meat: [1, 1] },
};
const animals = [];
// Başın üstünde can barı (sprite). set(hp, max) ile güncellenir.
function makeHpBar(y, alwaysShow = true) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 8;
  const tex = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  s.scale.set(1, 0.12, 1); s.position.y = y; s.visible = alwaysShow;
  let lastKey = '';
  s.userData.set = (hp, max) => {
    const k = Math.ceil(hp) + '/' + max; if (k === lastKey) return; lastKey = k;
    const g = c.getContext('2d'), f = Math.max(0, Math.min(1, hp / max));
    g.fillStyle = '#000'; g.fillRect(0, 0, 64, 8);
    g.fillStyle = f > 0.5 ? '#3c3' : f > 0.25 ? '#ec3' : '#e33'; g.fillRect(1, 1, 62 * f, 6);
    tex.needsUpdate = true;
    if (!alwaysShow) s.visible = hp < max;
  };
  return s;
}
// İnsan modeli (asker ve diğer oyuncular): bacaklar, gövde, kollar, kafa; sağ elde eşya yuvası
function makeHumanoid(shirt, pants, extra) {
  const g = new THREE.Group();
  const box = (sx, sy, sz, col, px, py, pz, parent = g) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshLambertMaterial({ color: col }));
    m.position.set(px, py, pz); parent.add(m); return m;
  };
  const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); return p; };
  const legs = [pivot(-0.13, 0.75), pivot(0.13, 0.75)];
  legs.forEach(l => box(0.24, 0.75, 0.26, pants, 0, -0.375, 0, l));
  box(0.55, 0.7, 0.3, shirt, 0, 1.1, 0);
  const arms = [pivot(-0.38, 1.4), pivot(0.38, 1.4)];
  arms.forEach(a => box(0.2, 0.65, 0.22, 0xe0b080, 0, -0.3, 0, a));
  box(0.45, 0.45, 0.45, 0xe0b080, 0, 1.68, 0);
  for (const sx of [-1, 1]) box(0.07, 0.07, 0.02, 0x111111, sx * 0.1, 1.72, 0.23);
  const hand = new THREE.Group(); hand.position.set(0, -0.6, 0.15); arms[1].add(hand);   // elde tutulan eşya buraya
  if (extra) extra(box);
  // Zırh parçaları: başta gizli, giyilince eşyanın rengiyle görünür
  const A = {
    head: [box(0.52, 0.28, 0.52, 0, 0, 1.86, 0)],
    chest: [box(0.62, 0.74, 0.36, 0, 0, 1.1, 0), ...arms.map(a => box(0.25, 0.3, 0.27, 0, 0, -0.1, 0, a))],
    legs: legs.map(l => box(0.29, 0.5, 0.31, 0, 0, -0.25, 0, l)),
    feet: legs.map(l => box(0.29, 0.22, 0.33, 0, 0, -0.65, 0.02, l)),
  };
  for (const s in A) A[s].forEach(m => m.visible = false);
  const setArmor = ids => {
    ['head', 'chest', 'legs', 'feet'].forEach((s, i) => {
      const it = ITEMS[ids?.[i]];
      A[s].forEach(m => { m.visible = !!it; if (it) m.material.color.setHex(it.color); });
    });
  };
  return { g, legs, arms, hand, setArmor };
}
// Bir eşyanın elde görünen 3D hali: blok küçük küp, diğerleri yassı resim
const heldGeoBlock = new THREE.BoxGeometry(1, 1, 1), heldGeoFlat = new THREE.BoxGeometry(1, 1, 0.06);
const heldMats = {};
function heldMesh(id) {
  const it = ITEMS[id];
  const mat = heldMats[id] || (heldMats[id] = new THREE.MeshLambertMaterial({ map: itemTexture(id), transparent: !it.block, alphaTest: 0.1 }));
  const m = new THREE.Mesh(it.block ? heldGeoBlock : heldGeoFlat, mat);
  return m;
}
function setHandItem(hand, id, scale = 0.35) {
  if (hand.userData.id === id) return;
  hand.userData.id = id; hand.clear();
  if (!id || !ITEMS[id]) return;
  const m = heldMesh(id);
  m.scale.setScalar(ITEMS[id].block ? scale * 0.7 : scale * 1.4);
  if (!ITEMS[id].block) { m.rotation.set(0, Math.PI / 2, -Math.PI / 4); m.position.set(0, 0.1, 0.15); }
  hand.add(m);
}
let animalSeq = 0;
function makeAnimal(type, x, y, z, name) {
  const A = ANIMALS[type], [w, h, l] = A.size;
  const g = new THREE.Group();
  const box = (sx, sy, sz, col, px, py, pz, parent = g) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshLambertMaterial({ color: col }));
    m.position.set(px, py, pz); parent.add(m); return m;
  };
  box(w, h, l, A.body, 0, A.legH + h / 2, 0);
  if (A.spots) box(w + 0.02, h * 0.5, l * 0.35, A.spots, 0, A.legH + h * 0.6, 0.15);
  const hs = type === 'tavuk' ? 0.3 : 0.5, hy = A.legH + h * 0.9, hz = l / 2 + hs * 0.3;
  box(hs, hs, hs, A.head, 0, hy, hz);
  for (const sx of [-1, 1]) box(0.07, 0.07, 0.02, 0x111111, sx * hs * 0.3, hy + hs * 0.15, hz + hs / 2 + 0.01);
  if (A.beak) box(0.12, 0.08, 0.12, A.beak, 0, hy - 0.04, hz + hs / 2 + 0.05);
  const lw = type === 'tavuk' ? 0.06 : 0.18;
  const lp = type === 'tavuk' ? [[-0.1, 0], [0.1, 0]]
    : [[-w / 2 + lw / 2, l / 2 - lw / 2], [w / 2 - lw / 2, l / 2 - lw / 2], [-w / 2 + lw / 2, -l / 2 + lw / 2], [w / 2 - lw / 2, -l / 2 + lw / 2]];
  const legs = lp.map(([lx, lz]) => {
    const pivot = new THREE.Group(); pivot.position.set(lx, A.legH, lz); g.add(pivot);
    box(lw, A.legH, lw, A.leg, 0, -A.legH / 2, 0, pivot);
    return pivot;
  });
  const bar = makeHpBar(A.legH + h + 0.5, false); g.add(bar);
  g.position.set(x, y, z); scene.add(g);
  const a = { type, name: name || ('h' + (++animalSeq) + Math.random().toString(36).slice(2, 6)), g, legs, bar, maxHp: A.hp, hp: A.hp, yaw: Math.random() * 6.28, vy: 0, onGround: false, walk: 0, timer: 0, flee: 0, hurt: 0, phase: 0 };
  g.traverse(o => o.userData.animal = a);
  animals.push(a);
  return a;
}
function surfaceY(x, z) {
  for (let y = HEIGHT - 1; y >= 0; y--) { const t = getBlock(x, y, z); if (t) return t === 1 ? y + 1 : -1; }
  return -1;
}
function spawnAnimals() {
  const types = Object.keys(ANIMALS);
  for (let tries = 0; animals.filter(a => !a.bot && !a.golem).length < 50 && tries < 400; tries++) {
    const x = 2 + Math.floor(Math.random() * (SIZE - 4)), z = 2 + Math.floor(Math.random() * (SIZE - 4));
    const y = surfaceY(x, z);
    if (y > 0) makeAnimal(types[Math.floor(Math.random() * types.length)], x + 0.5, y, z + 0.5);
  }
}
let spawnT = 0;
function updateAnimals(dt) {
  const host = isHost();
  if (host && (spawnT -= dt) <= 0) { spawnT = 20; spawnAnimals(); }   // hayvanları sadece yönetici doğurur
  if (host && net.online) hostBots(dt);
  else if (host) hostBotsOffline();
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i], p = a.g.position;
    if (!host) { followMob(a, dt); continue; }        // yönetici değilsek asker+hayvan gelen veriyi izler
    let speed = 1.1;
    if (a.bot) speed = botThink(a, dt);
    else if (a.golem) speed = golemThink(a, dt);
    else {
      if ((a.timer -= dt) <= 0 && a.flee <= 0) { a.timer = 2 + Math.random() * 4; a.walk = Math.random() < 0.6 ? 1 : 0; a.yaw = Math.random() * Math.PI * 2; }
      if (a.flee > 0) { a.flee -= dt; a.walk = 1; speed = 3.2; }
    }
    const step = a.walk * speed * dt;
    const nx = p.x + Math.sin(a.yaw) * step, nz = p.z + Math.cos(a.yaw) * step;
    const out = nx < 0.5 || nz < 0.5 || nx > SIZE - 0.5 || nz > SIZE - 0.5;
    if (out || solid(nx, p.y + 0.1, nz)) {
      if (!out && a.onGround && !solid(nx, p.y + 1.1, nz) && !solid(p.x, p.y + 2.1, p.z)) a.vy = 6.5; // bir blok zıpla
      else a.yaw += Math.PI / 2 + Math.random();
    } else { p.x = nx; p.z = nz; }
    a.vy -= 20 * dt;
    const ny = p.y + a.vy * dt;
    if (solid(p.x, ny, p.z)) { if (a.vy < 0) { p.y = Math.floor(ny) + 1; a.onGround = true; } a.vy = 0; }
    else { p.y = ny; a.onGround = false; }
    a.g.rotation.y = a.yaw;
    a.phase += step * 6;
    a.legs.forEach((lg, j) => lg.rotation.x = a.walk ? Math.sin(a.phase + (j % 2 ? Math.PI : 0)) * 0.6 : 0);
    if (a.hurt > 0) {
      a.hurt -= dt;
      const c = a.hurt > 0 ? 0x990000 : 0x000000;
      a.g.traverse(o => o.material?.emissive?.setHex(c)); // isim etiketinin (sprite) emissive'i yok
    }
    if (p.y < -10) { scene.remove(a.g); animals.splice(i, 1); }
  }
}
let lastHit = 0;
// Nişangahta hayvan varsa vurur; vurduysa true döner
function tryAttack() {
  const targets = animals.map(a => a.g).concat(Object.values(others));
  if (!targets.length) return false;
  ray.setFromCamera(new THREE.Vector2(0, 0), camera); ray.far = 4;
  const ah = ray.intersectObjects(targets, true).find(h => !h.object.isSprite);
  ray.far = 6;
  if (!ah) return false;
  const bh = aim(); if (bh && bh.distance < ah.distance) return false;
  const now = performance.now(); if (now - lastHit < 350) return true; lastHit = now;
  const tool = ITEMS[held()] || {};
  // Başka oyuncuya vurduysan hasarı Firebase üzerinden ona gönder
  let hitObj = ah.object;                             // eldeki eşyaya denk geldiyse sahibini bul
  while (hitObj && !hitObj.userData.pid && !hitObj.userData.animal) hitObj = hitObj.parent;
  if (!hitObj) return false;
  const pid = hitObj.userData.pid;
  if (pid) {
    const dmg = tool.toolKind === 'sword' ? 2 + tool.tier : tool.toolKind ? 2 : 1;
    net.hitPlayer(pid, dmg, player.yaw); wearTool(tool.toolKind === 'sword' ? 1 : 2);
    const m = others[pid];
    if (m) { m.traverse(o => o.material?.emissive?.setHex(0x990000)); setTimeout(() => m.traverse(o => o.material?.emissive?.setHex(0)), 250); }
    stats.food = Math.max(0, stats.food - 0.1);
    return true;
  }
  const a = hitObj.userData.animal;
  const dmg = tool.toolKind === 'sword' ? 3 + tool.tier * 2 : tool.toolKind ? 2 : 1;
  stats.food = Math.max(0, stats.food - 0.1);
  handSwing = 0.25;
  wearTool(tool.toolKind === 'sword' ? 1 : 2);
  if (a.golem) {
    if (isHost()) hitGolem(a, dmg); else { a.hurt = 0.3; net.hitMob(a.name, dmg, player.yaw); }
    return true;
  }
  if (a.bot) {
    a.hurt = 0.3;
    if (isHost()) hitBot(a, dmg, player.yaw, null);
    else net.hitMob(a.name, dmg, player.yaw);         // askerleri yöneten oyuncuya bildir
    return true;
  }
  a.hurt = 0.3;
  if (isHost()) hitAnimal(a, dmg, player.yaw);
  else net.hitMob(a.name, dmg, player.yaw);          // hayvanları da yönetici yürütür
  return true;
}
function hitAnimal(a, dmg, yaw) {
  a.hp -= dmg; a.hurt = 0.3; a.vy = 4; a.bar.userData.set(a.hp, a.maxHp);
  a.flee = 4; a.timer = 0;
  a.yaw = yaw;                                       // vuranın baktığı yöne kaç
  if (a.hp <= 0) {
    const [mn, mx] = ANIMALS[a.type].meat, p = a.g.position;
    for (let n = mn + Math.floor(Math.random() * (mx - mn + 1)); n > 0; n--) spawnDrop(104, p.x, p.y + 0.5, p.z);
    const ex = ANIMALS[a.type].extra;                 // koyundan yün, inekten deri
    if (ex) for (let n = ex[1] + Math.floor(Math.random() * (ex[2] - ex[1] + 1)); n > 0; n--) spawnDrop(ex[0], p.x, p.y + 0.5, p.z);
    scene.remove(a.g); animals.splice(animals.indexOf(a), 1);
  }
  return true;
}

// ================= Bot askerler ve köyleri =================
// Askerler haritanın bir köşesinde köy kurar (evler + kule), yaklaşanlara saldırır.
// Köy planı sabit olduğu için her oyuncunun ekranındaki askerler aynı köyü kurar; bloklar online'a yazılır.
const BOT_NAMES = ['Kaan', 'Efe', 'Arda', 'Mert', 'Ayaz'];
const BASE = { x: 96, z: 96 };                     // köy eski yerinde kalsın
BASE.y = (() => {
  let y = HEIGHT - 1;
  while (y > 0) { const t = getBlock(BASE.x, y, BASE.z); if (t && t !== 4 && t !== 5) break; y--; }
  return y + 1;
})();
const plan = [];
{
  const P = (dx, dy, dz, t) => plan.push([BASE.x + dx, BASE.y + dy, BASE.z + dz, t]);
  for (let dy = 0; dy <= 7; dy++) for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) P(dx, dy, dz, 0); // alanı temizle
  for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) P(dx, -1, dz, 3);                       // taş zemin
  const house = (ox, oz) => {
    for (let dy = 0; dy < 3; dy++) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      if (i > 0 && i < 4 && j > 0 && j < 4) continue;
      if (j === 4 && i === 2 && dy < 2) continue;                                   // kapı
      const win = dy === 1 && (i === 0 || i === 4) && j === 2;
      P(ox + i, dy, oz + j, win ? 9 : (i === 0 || i === 4) && (j === 0 || j === 4) ? 4 : 7);
    }
    for (let i = -1; i < 6; i++) for (let j = -1; j < 6; j++) P(ox + i, 3, oz + j, 8);  // tuğla çatı
    P(ox + 1, 0, oz + 1, 10);                                                       // içeride çalışma masası
  };
  house(-7, -7); house(2, -7); house(-7, 2);
  for (let dy = 0; dy < 7; dy++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)  // gözetleme kulesi
    if (dy < 6 || (i + j) % 2 === 0) P(3 + i, dy, 3 + j, 3);
  P(4, 7, 4, 17);                                                                   // kulenin tepesinde altın
  // Aynı yere düşen kayıtlarda sonuncusu geçerli; önce temizlik, sonra aşağıdan yukarı inşaat
  const last = new Map();
  for (const e of plan) last.set(e[0] + ',' + e[1] + ',' + e[2], e);
  plan.length = 0;
  plan.push(...[...last.values()].sort((a, b) => (a[3] ? 1 : 0) - (b[3] ? 1 : 0) || (a[3] ? a[1] - b[1] : 0)));
}
let planI = 0, repairT = 0;
const taken = new Set();
function nextTask() {
  for (let i = planI; i < plan.length; i++) {
    const [x, y, z, t] = plan[i];
    if (getBlock(x, y, z) === t || getBlock(x, y, z) === 16) { if (i === planI) planI++; continue; }
    if (!taken.has(i)) { taken.add(i); return i; }
  }
  return null;
}
function nameTag(text, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = color; g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(text).slice(0, 16), 128, 32);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  tag.scale.set(1.6, 0.4, 1); tag.position.y = 2.3;
  return tag;
}
function makeBot(name) {
  const H = makeHumanoid(0xb02020, 0x333355);         // kırmızı tunik
  H.setArmor([138, 0, 0, 141]);                       // demir kask + demir bot
  const g = H.g;
  setHandItem(H.hand, 121);                                   // elinde demir kılıç
  const tag = nameTag('⚔ ' + name, '#ff8080'); tag.position.y = 2.4; g.add(tag);
  const bar = makeHpBar(2.15); bar.userData.set(20, 20); g.add(bar);
  const a = { bot: true, name, g, legs: H.legs, arms: H.arms, bar, maxHp: 20, hp: 20, yaw: 0, vy: 0, onGround: false, walk: 0, timer: 0,
              hurt: 0, phase: 0, aggro: 0, aggroPid: null, cool: 0, swing: 0, task: null, buildT: 0, stuckT: 0, last: new THREE.Vector3(), net: null };
  g.position.set(BASE.x + 0.5 + (Math.random() - 0.5) * 6, BASE.y + 1, BASE.z + 0.5 + (Math.random() - 0.5) * 6);
  scene.add(g); g.traverse(o => o.userData.animal = a);
  animals.push(a);
  return a;
}
function botsInit() { BOT_NAMES.forEach(makeBot); }

// ---------- Askerler herkeste aynı olsun diye: listedeki en küçük kimlikli oyuncu "yönetici" olur.
// Yönetici askerleri yürütür ve durumlarını Firebase'e yazar; diğerleri sadece o durumu çizer.
let myId = null;
const netConfigured = !!(firebaseConfig && firebaseConfig.databaseURL);
function isHost() {
  if (!netConfigured) return true;                  // tek oyunculu: askerler bizde
  if (!net.online || !myId) return false;           // bağlanana kadar bekle
  for (const k in others) if (k < myId) return false;
  return true;
}
const deadAt = {};
function hitBot(a, dmg, yaw, fromPid) {
  a.hp -= Math.max(1, Math.min(12, dmg)); a.hurt = 0.3; a.vy = 4;
  a.aggro = 20; a.aggroPid = fromPid;               // null = yöneticinin kendisi
  a.g.position.x -= Math.sin(yaw) * 0.6; a.g.position.z -= Math.cos(yaw) * 0.6;
  a.bar.userData.set(a.hp, a.maxHp);
  if (a.hp <= 0) killBot(a);
}
function killBot(a) {
  const p = a.g.position;
  if (Math.random() < 0.6) spawnDrop(102, p.x, p.y + 0.5, p.z);
  if (Math.random() < 0.5) spawnDrop(103, p.x, p.y + 0.5, p.z);
  if (Math.random() < 0.3) spawnDrop(108, p.x, p.y + 0.5, p.z);
  if (Math.random() < 0.08) spawnDrop(107, p.x, p.y + 0.5, p.z);
  if (a.task !== null) taken.delete(a.task);
  scene.remove(a.g); animals.splice(animals.indexOf(a), 1);
  deadAt[a.name] = Date.now();
  addChat('', `Asker ${a.name} yenildi! 45 saniye sonra geri dönecek.`, true);
}
// Yönetici: ölen askerleri 45 sn sonra geri getirir, durumları 10 kez/sn yazar
let mobSendT = 0;
function hostBots(dt) {
  const now = Date.now();
  for (const name of BOT_NAMES) {
    if (animals.some(a => a.bot && a.name === name)) continue;
    if (!deadAt[name]) deadAt[name] = now;
    if (now - deadAt[name] > 45000) { delete deadAt[name]; makeBot(name); }
  }
  if ((mobSendT += dt) < 0.1) return;
  mobSendT = 0;
  const st = {};
  for (const a of animals) {
    const p = a.g.position;
    st[a.name] = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), r: +a.yaw.toFixed(2), hp: Math.max(0, Math.ceil(a.hp)), w: a.walk, s: a.swing > 0 ? 1 : 0, ...(a.type ? { t: a.type } : {}), ...(a.golem ? { g: 1 } : {}) };
  }
  net.sendMobs(st);
}
// Tek oyunculuda sadece ölenleri geri getir
function hostBotsOffline() {
  const now = Date.now();
  for (const name of BOT_NAMES) {
    if (animals.some(a => a.bot && a.name === name)) continue;
    if (!deadAt[name]) deadAt[name] = now;
    if (now - deadAt[name] > 45000) { delete deadAt[name]; makeBot(name); }
  }
}
// Diğer oyuncular: yöneticiden gelen durumu uygula
function applyMobs(data) {
  if (isHost()) return;
  data = data || {};
  for (const a of animals.slice()) if (!a.golem && !data[a.name]) {     // golemleri ayarları yönetir
    scene.remove(a.g); animals.splice(animals.indexOf(a), 1);
    if (a.bot) addChat('', `Asker ${a.name} yenildi!`, true);
  }
  for (const name in data) {
    const d = data[name];
    let a = animals.find(b => b.name === name);
    if (!a && d.g) continue;                          // golem ayarı henüz gelmedi
    if (!a) {
      a = d.t ? (ANIMALS[d.t] ? makeAnimal(d.t, d.x, d.y, d.z, name) : null) : makeBot(name);
      if (!a) continue;
      a.g.position.set(d.x, d.y, d.z);
    }
    a.net = d;
  }
}
function followMob(a, dt) {
  const d = a.net, p = a.g.position;
  if (d) {
    if (Math.hypot(d.x - p.x, d.z - p.z) > 8) p.set(d.x, d.y, d.z);
    else { const k = Math.min(1, dt * 8); p.x += (d.x - p.x) * k; p.y += (d.y - p.y) * k; p.z += (d.z - p.z) * k; }
    a.yaw = d.r; a.walk = d.w; a.swing = d.s ? 0.2 : 0;
    if (d.hp < a.hp) a.hurt = 0.3;
    a.hp = d.hp; a.bar.userData.set(d.hp, a.maxHp);
  }
  a.g.rotation.y = a.yaw;
  a.phase += a.walk * dt * 7;
  a.legs.forEach((lg, j) => lg.rotation.x = a.walk ? Math.sin(a.phase + (j % 2 ? Math.PI : 0)) * 0.6 : 0);
  if (a.arms) a.arms[1].rotation.x = a.swing > 0 ? -1.4 : -Math.sin(a.phase) * 0.5 * a.walk;
  if (a.arms) a.arms[0].rotation.x = Math.sin(a.phase) * 0.5 * a.walk;
  if (a.hurt > 0) { a.hurt -= dt; const c = a.hurt > 0 ? 0x990000 : 0; a.g.traverse(o => o.material?.emissive?.setHex(c)); }
}
// ================= Golem =================
// 3 Odun + 5 Taş ile yapılır. Koyduğun yerin 10 blok çevresini korur:
// askerlere ve dost listesinde olmayan oyunculara saldırır. Sahibi ve eklediği oyuncular dosttur.
// Ayarlar (yer, sahip, dostlar) online'da "players/golem_<id>" altında; hareketi yönetici yürütür.
const GOLEM_HP = ANIMALS.inek.hp * 5, GOLEM_R = 10;
const golemCfg = {};                                      // id -> { x, y, z, o, f }
const localGolems = JSON.parse(localStorage.getItem('golems') || '{}');
const golemFriends = c => [c.o, ...String(c.f || '').split(',')].map(s => s.trim().toLowerCase()).filter(Boolean);
const golemLabel = c => c.k === 'w' ? `👷 İşçi Sv${c.lvl || 1} (${c.o}) · ${TASK_NAMES[c.task] || 'Boşta'}` : '🛡 Golem (' + c.o + ')';
function makeGolem(id, c) {
  const W = c.k === 'w';
  const H = W ? makeHumanoid(0x8a5a2a, 0x3a3a5a) : makeHumanoid(0x9a9a8e, 0x7a7a70);
  const g = H.g; g.scale.setScalar(W ? 1 : 1.35);
  if (W) { H.setArmor([0, 0, 0, 0]); setHandItem(H.hand, 115); }   // elinde taş kazma
  const tag = nameTag(golemLabel(c), W ? '#ffe08a' : '#c8f0ff'); tag.position.y = W ? 2.5 : 2.4; g.add(tag);
  const MAX = W ? WORKER_HP : GOLEM_HP;
  const bar = makeHpBar(2.15); bar.userData.set(MAX, MAX); g.add(bar);
  const a = { golem: true, worker: W, tag, label: golemLabel(c), hand: H.hand, name: id, cfg: c, g, legs: H.legs, arms: H.arms, bar, maxHp: MAX, hp: c.hp ?? MAX, yaw: 0, vy: 0,
              onGround: false, walk: 0, hurt: 0, phase: 0, cool: 0, swing: 0, net: null };
  bar.userData.set(a.hp, MAX);
  g.position.set(c.x, c.y, c.z);
  scene.add(g); g.traverse(o => o.userData.animal = a);
  animals.push(a);
  return a;
}
function setGolemCfg(id, c) {                            // ayar geldi/değişti/silindi
  const a = animals.find(b => b.golem && b.name === id);
  if (!c) { delete golemCfg[id]; if (a) { scene.remove(a.g); animals.splice(animals.indexOf(a), 1); } return; }
  golemCfg[id] = c;
  if (!a) { makeGolem(id, c); return; }
  a.cfg = c;
  const lb = golemLabel(c);                              // seviye/görev değiştiyse etiketi yenile
  if (lb !== a.label) { a.g.remove(a.tag); a.tag = nameTag(lb, '#ffe08a'); a.tag.position.y = 2.5; a.g.add(a.tag); a.label = lb; }
}
function saveGolem(id, c) {
  setGolemCfg(id, c);
  if (net.online) net.setGolem(id, c);
  else { if (c) localGolems[id] = c; else delete localGolems[id]; localStorage.setItem('golems', JSON.stringify(localGolems)); }
}
function placeGolem(x, y, z) {
  const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  saveGolem(id, { x: x + 0.5, y, z: z + 0.5, o: myName || 'Oyuncu', f: '' });
  addChat('', '🛡 Golem kuruldu! Sağ tıklayıp koruyacağı oyuncuları ekleyebilirsin.', true);
  setTimeout(() => editGolem(id), 50);
}
function editGolem(id) {
  const c = golemCfg[id]; if (!c) return;
  if (c.o.toLowerCase() !== myName.toLowerCase()) { addChat('', `Bu golem ${c.o} oyuncusunun, sadece o değiştirebilir.`, true); return; }
  mining = false; for (const k in keys) keys[k] = false;
  const t = prompt('Golem kimleri korusun? Oyuncu adlarını virgülle yaz (sen zaten dostsun):', c.f || '');
  if (t !== null) saveGolem(id, { ...c, f: t.slice(0, 200) });
}
function golemAt() {                                    // nişangahtaki golem (4 blok içinde)
  const gs = animals.filter(a => a.golem); if (!gs.length) return null;
  ray.setFromCamera(new THREE.Vector2(0, 0), camera); ray.far = 4;
  const h = ray.intersectObjects(gs.map(a => a.g), true).find(x => !x.object.isSprite);
  ray.far = 6;
  if (!h) return null;
  const bh = aim(); if (bh && bh.distance < h.distance) return null;
  let o = h.object; while (o && !o.userData.animal) o = o.parent;
  return o ? o.userData.animal : null;
}
function hitGolem(a, dmg) {
  a.hp -= Math.max(1, Math.min(12, dmg)); a.hurt = 0.3;
  a.bar.userData.set(a.hp, a.maxHp);
  if (a.hp <= 0) {
    const p = a.g.position;
    for (let i = 0; i < 3; i++) spawnDrop(3, p.x, p.y + 0.5, p.z);
    addChat('', `🛡 ${a.cfg.o} oyuncusunun ${a.worker ? 'işçisi öldü' : 'golemi yıkıldı'}!`, true);
    saveGolem(a.name, null);
  }
}
// Golemin bu kare ne yapacağı (sadece yöneticide), yürüme hızını döner
function golemThink(a, dt) {
  if (a.worker && a.cfg.task !== 'koruma') return workerThink(a, dt);   // koruma görevindeki işçi golem gibi davranır
  const p = a.g.position, home = a.cfg, fr = golemFriends(a.cfg);
  a.cool -= dt; if (a.swing > 0) a.swing -= dt;
  if (a.arms) { a.arms[0].rotation.x = a.arms[1].rotation.x = a.swing > 0 ? -1.6 : -Math.sin(a.phase) * 0.4 * a.walk; }
  // Hedefler: koruma alanındaki askerler ve dost olmayan oyuncular
  const list = [];
  for (const b of animals) if (b.bot) list.push({ pos: b.g.position, bot: b });
  if (started && !dead && !fr.includes(myName.toLowerCase())) list.push({ pos: player.pos, pid: null });
  for (const pid in others) {
    const m = others[pid];
    if ((m.userData.hp ?? 20) > 0 && !fr.includes(String(m.userData.name || '').toLowerCase())) list.push({ pos: m.position, pid });
  }
  let tgt = null, best = Infinity;
  for (const t of list) {
    if (Math.hypot(t.pos.x - home.x, t.pos.z - home.z) > (a.worker ? 3 : GOLEM_R)) continue;   // alan dışına çıkmaz
    if (!canSee(p, t.pos)) continue;                   // duvarın arkasındakini görmez
    const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z);
    if (d < best) { best = d; tgt = t; }
  }
  if (tgt) {
    a.yaw = Math.atan2(tgt.pos.x - p.x, tgt.pos.z - p.z);
    a.walk = best > 1.6 ? 1 : 0;
    if (best < 2.4 && a.cool <= 0) {
      a.cool = 1.2; a.swing = 0.35;
      if (tgt.bot) { tgt.bot.hp -= a.worker ? 2 + (a.cfg.lvl || 1) : 7; tgt.bot.hurt = 0.3; tgt.bot.vy = 6; tgt.bot.bar.userData.set(tgt.bot.hp, tgt.bot.maxHp); if (tgt.bot.hp <= 0) killBot(tgt.bot); }
      else if (tgt.pid === null) { damage(a.worker ? 2 + (a.cfg.lvl || 1) : 5, true); player.vel.y = 8; }
      else net.hitPlayer(tgt.pid, a.worker ? 2 + (a.cfg.lvl || 1) : 5, a.yaw + Math.PI, a.worker ? 'İşçi' : 'Golem');
    }
    return 2.6;
  }
  const dh = Math.hypot(home.x - p.x, home.z - p.z);       // kimse yoksa yerine dön
  if (dh > 1.5) { a.yaw = Math.atan2(home.x - p.x, home.z - p.z); a.walk = 1; } else a.walk = 0;
  return 1.4;
}
// ================= İşçi =================
// 100 Altın Külçe ile yapılır. Tıklayınca görev verilir: odun, taş, yemek toplar ya da 3 blok çevreyi korur.
// Topladıklarını üstünde taşır; sahibi menüden alır. Altınla 5 seviyeye kadar yükseltilir.
// Golemle aynı altyapıyı kullanır (k: 'w'), bu yüzden herkeste aynı görünür ve kayıtlı kalır.
const WORKER_HP = ANIMALS.inek.hp * 2 + ANIMALS.tavuk.hp * 3;
const TASK_NAMES = { odun: 'Odun kesiyor', tas: 'Taş topluyor', yemek: 'Yemek topluyor', koruma: 'Koruyor' };
const WORK_R = 16;
let openWorkerId = null;
const wItems = c => Object.entries(c.it || {}).map(([k, n]) => [+k.slice(1), n]).filter(([id, n]) => ITEMS[id] && n > 0);
const wCount = c => wItems(c).reduce((s, [, n]) => s + n, 0);
const wCap = c => 32 * (c.lvl || 1);
const upCost = c => 20 * (c.lvl || 1);
const isMine = c => c && String(c.o).toLowerCase() === String(myName).toLowerCase();
const esc = s => String(s).replace(/[<>&"]/g, '');
function placeWorker(x, y, z) {
  const id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  saveGolem(id, { k: 'w', x: x + 0.5, y, z: z + 0.5, o: myName || 'Oyuncu', f: '', task: '', lvl: 1 });
  addChat('', '👷 İşçin hazır! Ona sağ tıklayıp görev ver.', true);
  setTimeout(() => openWorker(id), 50);
}
function openWorker(id) { openWorkerId = id; if (!invOpen) toggleInv(); else renderInv(); }
function renderWorker() {
  const c = golemCfg[openWorkerId];
  if (!c) { invEl.innerHTML = '<p>Bu işçi artık yok.</p><p><button id="invClose">Kapat</button></p>'; return; }
  const a = animals.find(b => b.name === openWorkerId), lvl = c.lvl || 1;
  let h = `<h2>👷 İşçi · Seviye ${lvl}/5 <small>(sahibi: ${esc(c.o)} · ❤ ${Math.ceil(a ? a.hp : WORKER_HP)}/${WORKER_HP})</small></h2>`;
  if (!isMine(c)) h += '<p>Bu işçi senin değil, sadece sahibi görev verebilir.</p>';
  else {
    h += '<h2>Görev <small>(tıkla)</small></h2><div class="grid">';
    const T = { odun: '🪓 Odun kes', tas: '⛏ Taş topla', yemek: '🍖 Yemek topla', koruma: '🛡 Koru (3 blok)', '': '💤 Dinlen' };
    for (const k in T) h += `<div class="slot${(c.task || '') === k ? ' worn' : ''}" data-wk="task:${k}">${T[k]}</div>`;
    h += `</div><h2>Topladıkları <small>(${wCount(c)}/${wCap(c)}${wCount(c) >= wCap(c) ? ' · DOLU, boşalt!' : ''})</small></h2><div class="grid">`;
    const items = wItems(c);
    if (!items.length) h += '<p>Henüz bir şey yok.</p>';
    for (const [id, n] of items) h += `<div class="slot">${ic(id)}${ITEMS[id].name}<b>${n}</b></div>`;
    h += '</div>';
    if (items.length) h += '<p><button data-wk="take">Hepsini al</button></p>';
    h += lvl < 5
      ? `<p><button data-wk="up">⬆ Seviye ${lvl + 1} yap (${upCost(c)} Altın Külçe · sende ${inv[106] || 0})</button><br><small>Daha hızlı çalışır, daha çok taşır, daha sert vurur.</small></p>`
      : '<p>⭐ En yüksek seviyede!</p>';
    h += '<p><button data-wk="pick">İşçiyi geri al (çantana eşya olarak döner)</button></p>';
  }
  invEl.innerHTML = h + '<p><button id="invClose">Kapat</button> (veya E)</p>';
}
function workerAction(act) {
  const id = openWorkerId, c = golemCfg[id];
  if (!isMine(c)) return;
  const a = animals.find(b => b.name === id);
  if (act.startsWith('task:')) {
    const p = a ? a.g.position : c;                     // yeni görevin merkezi: işçinin şu an durduğu yer
    saveGolem(id, { ...c, task: act.slice(5), x: +p.x.toFixed(2), y: Math.round(p.y), z: +p.z.toFixed(2) });
  } else if (act === 'take') {
    for (const [iid, n] of wItems(c)) addItem(iid, n);
    saveGolem(id, { ...c, it: {} });
  } else if (act === 'up') {
    const cost = upCost(c);
    if ((inv[106] || 0) < cost) { addChat('', `Yeterli altının yok (${cost} Altın Külçe lazım).`, true); return; }
    inv[106] -= cost; save();
    saveGolem(id, { ...c, lvl: (c.lvl || 1) + 1 });
    addChat('', `⬆ İşçin seviye ${(c.lvl || 1) + 1} oldu!`, true);
  } else if (act === 'pick') {
    for (const [iid, n] of wItems(c)) addItem(iid, n);
    addItem(151); saveGolem(id, null); toggleInv(); return;
  }
  if (invOpen) renderInv();
}
// Çalışma alanında istenen bloğu ara (işçiye en yakın olanı)
function findWork(a, want) {
  const c = a.cfg, p = a.g.position, hx = Math.floor(c.x), hy = Math.floor(c.y), hz = Math.floor(c.z);
  let best = null, bd = Infinity;
  const y0 = want === 4 ? hy - 3 : hy - 6, y1 = want === 4 ? hy + 8 : hy + 2;
  for (let x = hx - WORK_R; x <= hx + WORK_R; x++) for (let z = hz - WORK_R; z <= hz + WORK_R; z++) for (let y = Math.max(1, y0); y <= y1; y++) {
    if (getBlock(x, y, z) !== want || a.bad.has(key(x, y, z))) continue;
    let top = y;                                       // taşın üstünde en fazla 3 blok toprak/çimen olabilir: önce onları kazar
    if (want === 3) { while (top < y + 4 && [1, 2].includes(getBlock(x, top + 1, z))) top++; if (getBlock(x, top + 1, z)) continue; }
    const d = (x - p.x) ** 2 + (z - p.z) ** 2 + (y - p.y) ** 2 * 2;
    if (d < bd) { bd = d; best = { x, y: top, z }; }
  }
  return best;
}
function workerGive(a, id, n = 1) {
  const c = a.cfg; c.it = c.it || {};
  c.it['i' + id] = (c.it['i' + id] || 0) + n;
  a.dirty = true;
}
// İşçinin bu kare ne yapacağı (sadece yöneticide), yürüme hızını döner
function workerThink(a, dt) {
  const c = a.cfg, lvl = c.lvl || 1, p = a.g.position;
  a.bad = a.bad || new Set();
  a.cool -= dt; if (a.swing > 0) a.swing -= dt;
  if (a.arms) { a.arms[1].rotation.x = a.swing > 0 ? -1.5 : -Math.sin(a.phase) * 0.4 * a.walk; a.arms[0].rotation.x = Math.sin(a.phase) * 0.4 * a.walk; }
  if (a.dirty && (a.wt = (a.wt || 0) - dt) <= 0) { a.wt = 3; a.dirty = false; saveGolem(a.name, { ...c }); }   // 3 sn'de bir kaydet
  // Takılma kontrolü: yürümeye çalışıp 2 sn kıpırdamadıysa (ör. kazdığı çukurda) yüzeye tırman,
  // 6 sn olduysa evine dön ve o hedefi bırak
  a.lastP = a.lastP || p.clone();
  if (a.walk && p.distanceTo(a.lastP) < 0.3) {
    a.stuckT = (a.stuckT || 0) + dt;
    if (a.stuckT > 6) { p.set(c.x, topY(Math.floor(c.x), Math.floor(c.z)), c.z); if (a.tgt) a.bad.add(key(a.tgt.x, a.tgt.y, a.tgt.z)); a.tgt = null; a.prey = null; a.stuckT = 0; }
    else if (a.stuckT > 2 && !a.climbed) { p.y = topY(Math.floor(p.x), Math.floor(p.z)); a.climbed = true; }
  } else if (p.distanceTo(a.lastP) >= 0.3) { a.lastP.copy(p); a.stuckT = 0; a.climbed = false; }
  const speed = 1.6 + 0.3 * lvl, workTime = 2.5 / (1 + 0.5 * (lvl - 1));
  const goHome = () => { const dh = Math.hypot(c.x - p.x, c.z - p.z); if (dh > 1.5) { a.yaw = Math.atan2(c.x - p.x, c.z - p.z); a.walk = 1; } else a.walk = 0; return speed; };
  if (!c.task || wCount(c) >= wCap(c)) return goHome();   // görev yok ya da çantası dolu
  if (c.task === 'yemek') {
    if (!a.prey || !animals.includes(a.prey)) {
      a.prey = null; let bd = 28 * 28;                    // yemek için daha geniş alana bakar
      for (const b of animals) if (!b.bot && !b.golem) { const d = (b.g.position.x - c.x) ** 2 + (b.g.position.z - c.z) ** 2; if (d < bd) { bd = d; a.prey = b; } }
      if (!a.prey) return goHome();
    }
    const q = a.prey.g.position, d = Math.hypot(q.x - p.x, q.z - p.z);
    if (Math.hypot(q.x - c.x, q.z - c.z) > 36) { a.prey = null; return goHome(); }   // çok uzağa kaçtı, bırak
    a.yaw = Math.atan2(q.x - p.x, q.z - p.z); a.walk = d > 1.3 ? 1 : 0;
    if (d < 1.8 && a.cool <= 0) {
      a.cool = 1; a.swing = 0.3;
      const b = a.prey; b.hp -= 2 + lvl; b.hurt = 0.3; b.vy = 4; b.flee = 3; b.yaw = a.yaw; b.bar.userData.set(b.hp, b.maxHp);
      if (b.hp <= 0) {                                    // eti ve yünü/derisi işçinin çantasına
        const A = ANIMALS[b.type];
        workerGive(a, 104, A.meat[0] + Math.floor(Math.random() * (A.meat[1] - A.meat[0] + 1)));
        if (A.extra) { const n = A.extra[1] + Math.floor(Math.random() * (A.extra[2] - A.extra[1] + 1)); if (n) workerGive(a, A.extra[0], n); }
        scene.remove(b.g); animals.splice(animals.indexOf(b), 1); a.prey = null;
      }
    }
    return 3.4;                                           // kaçan hayvana yetişsin
  }
  const want = c.task === 'odun' ? 4 : 3;
  const okT = t => { const b = getBlock(t.x, t.y, t.z); return b === want || (want === 3 && (b === 1 || b === 2)); };
  if (!a.tgt || !okT(a.tgt)) {
    a.tgt = null; a.workT = 0;
    if ((a.scanT = (a.scanT || 0) - dt) > 0) return goHome();
    a.scanT = 2; a.tgt = findWork(a, want); a.tgtT = 0;
    if (!a.tgt) return goHome();
  }
  const t = a.tgt, d = Math.hypot(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
  a.yaw = Math.atan2(t.x + 0.5 - p.x, t.z + 0.5 - p.z);
  if (d > 1.7) {
    a.walk = 1; a.workT = 0;
    if ((a.tgtT += dt) > 15) { a.bad.add(key(t.x, t.y, t.z)); a.tgt = null; }   // ulaşamıyorsa başkasını seç
    return speed;
  }
  a.walk = 0;
  if (a.cool <= 0) { a.cool = 0.45; a.swing = 0.3; }
  if ((a.workT += dt) >= workTime) {
    const tt = getBlock(t.x, t.y, t.z), drop = ITEMS[tt].drop ? ITEMS[tt].drop() : tt;
    setBlock(t.x, t.y, t.z, 0);
    if (drop) workerGive(a, drop);
    a.tgt = null; a.workT = 0; a.scanT = 0;
  }
  return speed;
}
for (const id in localGolems) setTimeout(() => setGolemCfg(id, localGolems[id]));
// İki konum arasında duvar var mı? (göz hizasından göz hizasına, 0.25 blokta bir kontrol)
function canSee(a, b) {
  const ax = a.x, ay = a.y + 1.5, az = a.z, dx = b.x - ax, dy = b.y + 1.5 - ay, dz = b.z - az;
  const n = Math.ceil(Math.hypot(dx, dy, dz) / 0.25);
  for (let i = 1; i < n; i++) {
    const k = i / n, t = getBlock(Math.floor(ax + dx * k), Math.floor(ay + dy * k), Math.floor(az + dz * k));
    if (t && !ITEMS[t]?.pass && !ITEMS[t]?.glass) return false;   // cam ve açık kapıdan görür
  }
  return true;
}
// Nişangah bir işçi/golemin üstündeyken altında ipucu göster (dokununca/tıklayınca menü açılır)
const hintEl = document.createElement('div'); hintEl.id = 'hint'; document.body.appendChild(hintEl);
let hintTarget = null, hintT = 0;
function updateHint(dt) {
  if ((hintT -= dt) > 0) return; hintT = 0.15;
  hintTarget = started && !invOpen && !dead ? golemAt() : null;
  if (!hintTarget) { hintEl.style.display = 'none'; return; }
  const c = hintTarget.cfg;
  hintEl.innerHTML = hintTarget.worker
    ? `👷 <b>İşçi</b> Sv${c.lvl || 1} · ${esc(c.o)}<br><span>${touch ? 'Dokun' : 'Sağ tık / E'} → görev &amp; yükseltme menüsü</span>`
    : `🛡 <b>Golem</b> · ${esc(c.o)}<br><span>${touch ? 'Dokun' : 'Sağ tık'} → koruyacağı oyuncular</span>`;
  hintEl.style.display = 'block';
}
hintEl.addEventListener('click', () => { if (hintTarget) hintTarget.worker ? openWorker(hintTarget.name) : editGolem(hintTarget.name); });
function topY(x, z) { let y = HEIGHT - 1; while (y > 0 && !getBlock(x, y, z)) y--; return y + 1; }
// Saldırılabilecek oyuncular: ben + diğerleri (canı olanlar)
function botTargets() {
  const list = [];
  if (started && !dead) list.push({ pos: player.pos, pid: null });
  for (const pid in others) { const m = others[pid]; if ((m.userData.hp ?? 20) > 0) list.push({ pos: m.position, pid }); }
  for (const g of animals) if (g.golem) list.push({ pos: g.g.position, golem: g });   // askerler golemlere de saldırır
  return list;
}
// Askerin bu kare ne yapacağına karar verir (sadece yöneticide çalışır), yürüme hızını döner
function botThink(a, dt) {
  const p = a.g.position, me = player.pos;
  a.cool -= dt; a.aggro = Math.max(0, a.aggro - dt);
  if (a.swing > 0) a.swing -= dt;
  if (a.arms) a.arms[1].rotation.x = a.swing > 0 ? -1.4 : -Math.sin(a.phase) * 0.5 * a.walk;
  if (a.arms) a.arms[0].rotation.x = Math.sin(a.phase) * 0.5 * a.walk;
  // 1) Saldırı: en yakın oyuncu 12 blok içindeyse ya da ona biri vurduysa peşine düşer
  let tgt = null, best = isNight ? 20 : 12;              // gece daha uzaktan fark ederler
  for (const t of botTargets()) {
    if (!canSee(p, t.pos)) continue;                   // duvarın arkasındakini görmez
    const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z);
    if (Math.abs(t.pos.y - p.y) > 6) continue;
    if (a.aggro > 0 && t.pid === a.aggroPid && d < 30) { tgt = t; break; }
    if (d < best) { best = d; tgt = t; }
  }
  if (tgt) {
    const tp = tgt.pos, d = Math.hypot(tp.x - p.x, tp.z - p.z);
    if (tgt.pid === null && !tgt.golem && !a.chasing) addChat('', `⚔ Asker ${a.name} sana saldırıyor!`, true);
    a.chasing = true;
    a.yaw = Math.atan2(tp.x - p.x, tp.z - p.z);
    a.walk = d > 1.2 ? 1 : 0;
    if (d < 1.9 && a.cool <= 0) {
      a.cool = 1; a.swing = 0.3;
      if (tgt.golem) hitGolem(tgt.golem, 2);
      else if (tgt.pid === null) {
        damage(2, true);
        player.vel.y = 5; player.pos.x += Math.sin(a.yaw) * 0.6; player.pos.z += Math.cos(a.yaw) * 0.6;
        if (collides(player.pos)) { player.pos.x -= Math.sin(a.yaw) * 0.6; player.pos.z -= Math.cos(a.yaw) * 0.6; }
      } else net.hitPlayer(tgt.pid, 2, a.yaw + Math.PI, 'Asker ' + a.name);
    }
    return 3.2;
  }
  a.chasing = false;
  // 2) İnşaat: plandaki sıradaki bloğu koy / kaz
  if ((repairT -= dt / animals.length) <= 0) { repairT = 15; planI = 0; }   // ara sıra bozulan yerleri onar
  if (a.task === null) a.task = nextTask();
  if (a.task !== null) {
    const [x, y, z, t] = plan[a.task];
    if (getBlock(x, y, z) === t) { taken.delete(a.task); a.task = null; return 0; }
    const tx = x + 0.5, tz = z + 0.5, dd = Math.hypot(tx - p.x, tz - p.z);
    a.yaw = Math.atan2(tx - p.x, tz - p.z);
    if (dd < 3.5) {
      a.walk = 0;
      if ((a.buildT -= dt) <= 0) {
        a.buildT = 0.45; a.swing = 0.25;
        const blocked = t && botTargets().some(o => Math.floor(o.pos.x) === x && Math.floor(o.pos.z) === z && (Math.floor(o.pos.y) === y || Math.floor(o.pos.y + 1) === y));
        const inBot = t && Math.floor(p.x) === x && Math.floor(p.z) === z && Math.abs(Math.floor(p.y) - y) <= 1;
        if (inBot) { p.y = topY(x, z) + 0.01; }
        if (!blocked) setBlock(x, y, z, t);
        taken.delete(a.task); a.task = null;
      }
      return 0;
    }
    a.walk = 1;
    if ((a.stuckT += dt) > 3) {                        // takıldıysa hedefin yanına ışınlan
      if (a.last.distanceTo(p) < 0.5) { const sx = x + 2, sz = z; p.set(sx + 0.5, topY(sx, sz) + 0.01, sz + 0.5); a.vy = 0; }
      a.stuckT = 0; a.last.copy(p);
    }
    return 2.2;
  }
  // 3) İş yoksa köyde dolaş
  if ((a.timer -= dt) <= 0) {
    a.timer = 2 + Math.random() * 3; a.walk = Math.random() < 0.5 ? 1 : 0;
    a.yaw = Math.hypot(BASE.x - p.x, BASE.z - p.z) > 8 ? Math.atan2(BASE.x - p.x, BASE.z - p.z) : Math.random() * 6.28;
  }
  return 1.3;
}
botsInit();

// ================= Sohbet =================
const chatLog = document.getElementById('chatlog');
const chatIn = document.getElementById('chatin');
let chatOpen = false;
function addChat(n, t, system = false) {
  const div = document.createElement('div');
  if (system) div.className = 'sys';
  else { const b = document.createElement('b'); b.textContent = `<${n}> `; div.appendChild(b); }
  div.appendChild(document.createTextNode(t));
  div.dataset.time = performance.now();
  chatLog.appendChild(div);
  while (chatLog.children.length > 50) chatLog.firstChild.remove();
  chatLog.scrollTop = chatLog.scrollHeight;
}
function openChat() {
  chatOpen = true; chatIn.style.display = 'block'; chatLog.classList.add('open'); menu.style.display = 'none';
  document.exitPointerLock(); setTimeout(() => chatIn.focus(), 0);
}
// Sohbet komutları
function runCommand(t) {
  if (t === '/golem') { addItem(150, 64); addChat('', '🛡 64 Golem çantana eklendi!', true); }
  else addChat('', 'Bilinmeyen komut. Kullanılabilir: /golem', true);
}
function closeChat(send) {
  const t = chatIn.value.trim().slice(0, 120);
  if (send && t.startsWith('/')) runCommand(t.toLowerCase());          // komutlar sohbete gönderilmez
  else if (send && t) { if (net.online) net.sendChat(t); else addChat(myName, t); }
  chatIn.value = ''; chatIn.style.display = 'none'; chatLog.classList.remove('open'); chatOpen = false;
  chatIn.blur(); lockOrPlay();
}

// ================= Dokunmatik kontroller =================
[...bar.children].forEach((d, i) => d.addEventListener('pointerdown', e => { e.stopPropagation(); selectSlot(i); }));
if (touch) {
  document.body.classList.add('touch');
  // Joystick
  const joyEl = document.getElementById('joy'), knob = joyEl.firstElementChild;
  let joyId = null;
  const joyMove = t => {
    const r = joyEl.getBoundingClientRect(), R = r.width / 2;
    let dx = t.clientX - r.left - R, dy = t.clientY - r.top - R;
    const len = Math.hypot(dx, dy); if (len > R) { dx *= R / len; dy *= R / len; }
    joy.x = dx / R; joy.y = dy / R;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  };
  joyEl.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; joyId = t.identifier; joyMove(t); });
  joyEl.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joyId) joyMove(t); });
  const joyEnd = e => { for (const t of e.changedTouches) if (t.identifier === joyId) { joyId = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
  joyEl.addEventListener('touchend', joyEnd); joyEl.addEventListener('touchcancel', joyEnd);

  // Düğmeler
  const btn = (id, down, up) => {
    const b = document.getElementById(id);
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); down(); });
    if (up) b.addEventListener('touchend', e => { e.preventDefault(); up(); });
  };
  btn('bJump', () => keys.Space = true, () => keys.Space = false);
  btn('bRun', () => keys.ShiftLeft = !keys.ShiftLeft);
  btn('bInv', () => toggleInv());
  btn('bChat', () => openChat());
  btn('bDrop', () => throwItem());

  // Ekranda kaydır = bak · kısa dokun = koy · basılı tut = kır
  const cv = renderer.domElement;
  let lookId = null, lx = 0, ly = 0, startT = 0, moved = 0, holdTimer = 0;
  cv.addEventListener('touchstart', e => {
    e.preventDefault();
    if (lookId !== null || !touchPlay) return;
    const t = e.changedTouches[0];
    lookId = t.identifier; lx = t.clientX; ly = t.clientY; startT = performance.now(); moved = 0;
    holdTimer = setTimeout(() => { if (moved < 12) mining = true; }, 250);
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === lookId) {
      const dx = t.clientX - lx, dy = t.clientY - ly; lx = t.clientX; ly = t.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      player.yaw -= dx * 0.006;
      player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch - dy * 0.006));
    }
  }, { passive: false });
  const lookEnd = e => {
    for (const t of e.changedTouches) if (t.identifier === lookId) {
      clearTimeout(holdTimer);
      if (!mining && !dead && moved < 12 && performance.now() - startT < 250 && !tryAttack()) useItem();
      mining = false; lookId = null;
    }
  };
  cv.addEventListener('touchend', lookEnd); cv.addEventListener('touchcancel', lookEnd);
}
chatIn.addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') closeChat(true);
  if (e.key === 'Escape') closeChat(false);
});
function fadeChat() {
  const now = performance.now();
  for (const d of chatLog.children) d.classList.toggle('old', now - d.dataset.time > 10000);
}

// ================= Klavye =================
addEventListener('keydown', e => {
  if (chatOpen) return;
  if (e.code === 'KeyT' && started && isLocked()) { e.preventDefault(); openChat(); return; }
  if (e.code === 'KeyE' && started) {                // işçiye bakıyorsan E onun menüsünü açar
    if (!invOpen && hintTarget?.worker) { openWorker(hintTarget.name); return; }
    toggleInv(); return;
  }
  if (e.code === 'KeyQ' && isLocked()) { throwItem(); return; }
  keys[e.code] = true;
  if (/^[1-9]$/.test(e.key)) selectSlot(+e.key - 1);
});
addEventListener('keyup', e => keys[e.code] = false);

// ================= Online (Firebase) =================
const others = {};
const net = { setGolem() {}, setSign() {}, watchChest: () => () => {}, chestTake: async () => 0, chestPut: async () => false, chestClear: async () => ({}), hitPlayer() {}, sendMobs() {}, hitMob() {}, saveProgress() {}, sendBlock() {}, sendPos() {}, sendChat() {}, sendDrop() {}, removeDrop() {}, claimDrop: async () => false, online: false };
async function startNetwork(name) {
  if (!firebaseConfig || !firebaseConfig.databaseURL) { addChat('', 'Firebase ayarı yok, tek oyunculu oynuyorsun.', true); return; }
  const v = '10.12.2';
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${v}/firebase-app.js`);
  const { getDatabase, ref, set, get, push, onValue, remove, query, limitToLast, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, runTransaction } =
    await import(`https://www.gstatic.com/firebasejs/${v}/firebase-database.js`);
  const db = getDatabase(initializeApp(firebaseConfig));

  // Oyuncu kaydı: envanter, konum, can/açlık isme göre Firebase'de durur.
  // Başka cihazdan aynı isimle girince kaldığın yerden devam edersin.
  const saveRef = ref(db, 'players/save_' + name.toLowerCase().replace(/[.#$\[\]\/\s]/g, '_'));
  try {
    const s = (await get(saveRef)).val();
    const localT = +localStorage.getItem('savedAt') || 0;
    if (s && s.t > localT) {
      for (const k in inv) delete inv[k];
      Object.assign(inv, s.inv || {});
      hot.splice(0, 9, ...((s.hot && s.hot.length === 9) ? s.hot : [0, 0, 0, 0, 0, 0, 0, 0, 0]));
      if (s.stats) Object.assign(stats, s.stats);
      if (s.armor) Object.assign(armor, s.armor);
      if (s.dur) Object.assign(dur, s.dur);
      if (s.armorDur) Object.assign(armorDur, s.armorDur);
      if (s.pos) { player.pos.set(s.pos.x, s.pos.y + 0.05, s.pos.z); player.yaw = s.pos.r || 0; player.vel.set(0, 0, 0); }
      save(); drawStats();
      addChat('', 'Kayıtlı ilerlemen yüklendi.', true);
    }
  } catch (e) { console.warn('Kayıt okunamadı', e); }
  let lastSave = 0;
  net.saveProgress = d => {
    if (Date.now() - lastSave < 5000) return; lastSave = Date.now();
    set(saveRef, JSON.parse(JSON.stringify(d))).catch(() => {});
  };
  const me = push(ref(db, 'players')).key;
  const meRef = ref(db, 'players/' + me);
  onDisconnect(meRef).remove();

  // PvP: vuran kişi hedefin "hit_" kutusuna bir kayıt bırakır; hedef okuyup hasarı kendine uygular
  myId = me;
  net.hitPlayer = (pid, dmg, yaw, from = name) =>
    push(ref(db, 'players/hit_' + pid), { from, dmg, yaw: +yaw.toFixed(2) }).catch(() => {});
  // Ortak askerler: yönetici durumlarını "players/mobs"a yazar, vuruşlar "players/mobhit"e gider
  net.setSign = (k, t) => (t ? set(ref(db, 'players/sign_' + k), t) : remove(ref(db, 'players/sign_' + k))).catch(() => {});
  for (const k in signs) showSign(k, '');
  for (const id in golemCfg) setGolemCfg(id, null);     // çevrimdışı golemler yerine online olanlar gelsin
  net.setGolem = (id, c) => (c ? set(ref(db, 'players/golem_' + id), c) : remove(ref(db, 'players/golem_' + id))).catch(() => {});               // çevrimdışı tabelalar yerine online olanlar gelsin
  net.sendMobs = st => set(ref(db, 'players/mobs'), st).catch(() => {});
  net.hitMob = (b, dmg, yaw) => push(ref(db, 'players/mobhit'), { b, dmg, yaw: +yaw.toFixed(2), from: me }).catch(() => {});
  onValue(ref(db, 'players/mobs'), s => applyMobs(s.val()));
  // Sandıklar: anahtarlar "i<id>" (sayısal anahtarlar Firebase'de diziye dönüşmesin)
  const chestRef = k => ref(db, 'players/chest_' + k);
  const fromDb = v => Object.fromEntries(Object.entries(v || {}).map(([k, n]) => [k.slice(1), n]));
  net.watchChest = (k, cb) => onValue(chestRef(k), s => cb(fromDb(s.val())));
  net.chestTake = (k, id) => {
    let n = 0;
    return runTransaction(chestRef(k), cur => {
      n = 0; if (!cur) return null;
      n = cur['i' + id] || 0; const c = { ...cur }; delete c['i' + id]; return c;
    }).then(r => r.committed ? n : 0).catch(() => 0);
  };
  net.chestPut = (k, id, n) => runTransaction(chestRef(k), cur => {
    const c = { ...(cur || {}) }; c['i' + id] = (c['i' + id] || 0) + n; return c;
  }).then(r => r.committed).catch(() => false);
  net.chestClear = k => {
    let got = null;
    return runTransaction(chestRef(k), cur => { got = cur; return null; }).then(() => fromDb(got)).catch(() => ({}));
  };
  onChildAdded(ref(db, 'players/mobhit'), s => {
    if (!isHost()) return;
    const h = s.val(); remove(s.ref);
    const a = h && animals.find(x => x.name === h.b);
    if (a && a.golem) hitGolem(a, +h.dmg || 1);
    else if (a && a.bot) hitBot(a, +h.dmg || 1, +h.yaw || 0, h.from || null);
    else if (a) hitAnimal(a, Math.max(1, Math.min(12, +h.dmg || 1)), +h.yaw || 0);
  });
  const myHits = ref(db, 'players/hit_' + me);
  onDisconnect(myHits).remove();
  // Bağlantı koptuğunda Firebase 'çıkınca sil' komutunu bir kez kullanıp unutur. Her yeniden bağlanışta
  // tekrar kuruyoruz; yoksa oyundan çıkan oyuncunun kaydı kalıp herkeste klon olarak görünüyordu.
  onValue(ref(db, '.info/connected'), s => { if (s.val()) { onDisconnect(meRef).remove(); onDisconnect(myHits).remove(); } });
  // Hayalet temizliği: 15 saniyedir hiç güncellenmeyen oyuncu kaydı çıkmış biridir, sil
  setInterval(() => {
    const now = Date.now();
    for (const pid in others) if (now - (others[pid].userData.seen || 0) > 15000) {
      scene.remove(others[pid]); delete others[pid];
      remove(ref(db, 'players/' + pid)).catch(() => {}); remove(ref(db, 'players/hit_' + pid)).catch(() => {});
    }
  }, 5000);
  onChildAdded(myHits, s => {
    const h = s.val(); remove(s.ref);
    if (!h || dead || !started) return;
    const kx = -Math.sin(h.yaw) * 0.7, kz = -Math.cos(h.yaw) * 0.7;   // vurduğu yöne doğru geri savrul
    player.pos.x += kx; player.pos.z += kz;
    if (collides(player.pos)) { player.pos.x -= kx; player.pos.z -= kz; }
    player.vel.y = 5;
    damage(Math.max(1, Math.min(10, +h.dmg || 1)), true);
    if (dead) net.sendChat(`⚔ ${h.from} beni yendi!`);
  });

  net.online = true;
  let warned = false;
  net.sendBlock = (x, y, z, t) => set(ref(db, `w2/${x}_${y}_${z}`), t).catch(() => {
    if (!warned) { warned = true; addChat('', '⚠ Bu blok başkalarına gönderilemedi: Firebase kuralında w2 sınırı 255 olmalı (README).', true); }
  });
  net.sendChat = t => push(ref(db, 'chat'), { n: name, t });
  net.sendDrop = d => push(ref(db, 'drops'), d).catch(() => addDropLocal(null, d)); // kural izin vermezse yerelde kalsın
  net.removeDrop = k => remove(ref(db, 'drops/' + k));
  net.claimDrop = k => runTransaction(ref(db, 'drops/' + k), cur => cur === null ? undefined : null)
    .then(r => r.committed).catch(() => false);
  onChildAdded(ref(db, 'drops'), s => {
    const d = s.val();
    if (Date.now() - d.t > 300000) { remove(s.ref); return; } // 5 dakikadan eski eşyaları temizle
    addDropLocal(s.key, d);
  });
  onChildRemoved(ref(db, 'drops'), s => removeDropLocal(s.key));
  let last = 0;
  net.sendPos = () => {
    const now = performance.now(); if (now - last < 100) return; last = now;
    set(meRef, { n: name, x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2), r: +player.yaw.toFixed(2), t: Date.now(), hp: Math.ceil(stats.hp), h: held(), a: [armor.head, armor.chest, armor.legs, armor.feet] });
  };

  const applyBlock = s => { const [x, y, z] = s.key.split('_').map(Number); setBlock(x, y, z, s.val(), true); };
  onChildAdded(ref(db, 'w2'), applyBlock);
  onChildChanged(ref(db, 'w2'), applyBlock);
  onChildAdded(query(ref(db, 'chat'), limitToLast(20)), s => { const d = s.val(); addChat(d.n, d.t); });

  const upd = s => {
    if (s.key.startsWith('golem_')) { const v = s.val(); if (v && typeof v === 'object') setGolemCfg(s.key.slice(6), v); return; }
    if (s.key.startsWith('sign_')) { showSign(s.key.slice(5), String(s.val() || '').slice(0, 60)); return; }
    if (s.key === me || s.key.startsWith('save_') || s.key.startsWith('hit_') || s.key.startsWith('mob') || s.key.startsWith('chest_')) return;
    const d = s.val();
    let m = others[s.key];
    if (!m) {
      const H = makeHumanoid(0x3366ff, 0x2a2a6a);
      m = H.g;
      const tag = nameTag(d.n || '?'); tag.position.y = 2.4; m.add(tag);
      const bar = makeHpBar(2.15); m.add(bar);
      m.userData.H = H; m.userData.bar = bar; m.userData.target = new THREE.Vector3(d.x, d.y, d.z);
      m.position.set(d.x, d.y, d.z);
      m.traverse(o => o.userData.pid = s.key);   // vurulunca kim olduğunu bilelim
      scene.add(m); others[s.key] = m;
      addChat('', `${d.n} oyuna katıldı`, true);
    }
    const u = m.userData;
    u.walk = u.target.distanceTo(new THREE.Vector3(d.x, d.y, d.z)) > 0.03 ? 1 : 0;
    u.target.set(d.x, d.y, d.z); u.yaw = d.r + Math.PI; u.name = d.n;
    if (!u.seen || d.t !== u.lastT) u.seen = Date.now(); u.lastT = d.t;   // canlı mı? (t her gönderimde değişir)
    u.hp = d.hp ?? 20; u.bar.userData.set(u.hp, 20);
    setHandItem(u.H.hand, d.h || 0);
    const ak = String(d.a || ''); if (u.armorKey !== ak) { u.armorKey = ak; u.H.setArmor(d.a || []); }
  };
  onChildAdded(ref(db, 'players'), upd);
  onChildChanged(ref(db, 'players'), upd);
  onChildRemoved(ref(db, 'players'), s => {
    if (s.key.startsWith('golem_')) { const v = s.val(); if (v && typeof v === 'object') setGolemCfg(s.key.slice(6), v); return; }
    if (s.key.startsWith('sign_')) { showSign(s.key.slice(5), ''); return; }
    if (s.key.startsWith('golem_')) { setGolemCfg(s.key.slice(6), null); return; }
    const m = others[s.key]; if (!m) return;
    addChat('', `${m.userData.name} ayrıldı`, true);
    scene.remove(m); delete others[s.key];
  });
}

// ================= Menü & döngü =================
const menu = document.getElementById('menu');
const nameInput = document.getElementById('name');
nameInput.value = localStorage.getItem('name') || '';
let started = false, myName = '';
document.getElementById('play').onclick = () => {
  myName = nameInput.value.trim().slice(0, 16) || 'Oyuncu' + Math.floor(Math.random() * 1000);
  localStorage.setItem('name', myName);
  if (!started) { started = true; startNetwork(myName).catch(e => addChat('', 'Bağlantı hatası: ' + e.message, true)); }
  lockOrPlay();
};
document.addEventListener('pointerlockchange', () => {
  if (touch) return;
  const locked = isLocked();
  if (!locked) { mining = false; for (const k in keys) keys[k] = false; }
  menu.style.display = locked || invOpen || chatOpen || dead ? 'none' : 'flex';
});

const info = document.getElementById('info');
let prev = performance.now(), firstFrame = true;
// Bir karede hata çıksa bile oyun donmasın: hatayı yaz, sonraki kareye devam et
let loopErrors = 0;
function loop(now) {
  requestAnimationFrame(loop);
  try { frame(now); }
  catch (e) { if (loopErrors++ < 5) console.error('Oyun döngüsü hatası:', e); }
}
// Gece-gündüz: 10 dakikalık gün, saate bağlı olduğu için herkes aynı anda gece/gündüz yaşar
const DAY_LEN = 600, skyDay = new THREE.Color(0x87ceeb), skyNight = new THREE.Color(0x0b1026), skySet = new THREE.Color(0xf08a4b);
let isNight = false;
function updateSky() {
  const t = (Date.now() / 1000 % DAY_LEN) / DAY_LEN;          // 0 = gün doğumu
  const h = Math.sin(t * Math.PI * 2);                          // güneş yüksekliği (-1..1)
  const k = Math.max(0, Math.min(1, (h + 0.15) / 0.4));         // 0 gece, 1 gündüz
  const sky = skyNight.clone().lerp(skyDay, k);
  const dusk = Math.max(0, 1 - Math.abs(h) / 0.2) * 0.5;        // doğuş/batışta turuncu
  sky.lerp(skySet, dusk * k);
  scene.background.copy(sky); scene.fog.color.copy(sky);
  hemi.intensity = 0.25 + 0.6 * k; sun.intensity = 0.75 * k;
  sun.position.set(Math.cos(t * Math.PI * 2) * 100, Math.max(10, h * 100), 30);
  isNight = k < 0.3;
}
// Elindeki eşyayı göster ve vururken/kazarken salla
function updateHand(dt) {
  const id = held();
  if (fpItem.userData.id !== id) {
    fpItem.userData.id = id; fpItem.clear();
    if (id) {
      const m = heldMesh(id);
      if (ITEMS[id].block) { m.scale.setScalar(0.22); m.rotation.set(0.3, 0.7, 0); }
      else { m.scale.setScalar(0.42); m.rotation.set(0, -1.2, 0.35); m.position.set(0, 0.08, -0.05); }
      fpItem.add(m);
    }
    fpArm.visible = !id;
  }
  if (handSwing > 0) handSwing -= dt;
  const s = mining ? Math.abs(Math.sin(performance.now() / 110)) : handSwing > 0 ? Math.sin((1 - handSwing / 0.25) * Math.PI) : 0;
  fpHand.rotation.x = -s * 0.9; fpHand.position.z = -0.62 - s * 0.08;
}
// Diğer oyuncuları yumuşakça hareket ettir, yürüme/kol animasyonu
function updateOthers(dt) {
  for (const pid in others) {
    const m = others[pid], u = m.userData;
    m.position.lerp(u.target, Math.min(1, dt * 10));
    let dy = u.yaw - m.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    m.rotation.y += dy * Math.min(1, dt * 10);
    u.phase = (u.phase || 0) + (u.walk ? dt * 8 : 0);
    const sw = u.walk ? Math.sin(u.phase) * 0.6 : 0;
    u.H.legs[0].rotation.x = sw; u.H.legs[1].rotation.x = -sw;
    u.H.arms[0].rotation.x = -sw * 0.8; u.H.arms[1].rotation.x = sw * 0.8;
  }
}
function frame(now) {
  const dt = Math.min((now - prev) / 1000, 0.05); prev = now;
  rebuildSome(firstFrame ? 999 : 3); firstFrame = false;
  if (!dead) physics(dt);
  updateMining(dt, aim());
  updateDrops(dt);
  updateAnimals(dt);
  updateStats(dt);
  updateHand(dt);
  updateOthers(dt);
  updateSky();
  updateTorchLights();
  cullFar(dt);
  updateHint(dt);
  fadeChat();
  net.sendPos();
  info.textContent = `${net.online ? 'Online · ' + (Object.keys(others).length + 1) + ' oyuncu' : 'Çevrimdışı'} · ${isNight ? '🌙 Gece (askerler daha uzaktan görür)' : '☀ Gündüz'} · T: sohbet · E: envanter`;
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
