import * as THREE from 'three';
import { firebaseConfig } from './firebase-config.js';

// ---------- Ayarlar ----------
const SIZE = 64;      // dünya genişliği (x,z)
const HEIGHT = 32;
const BLOCKS = {
  // h: kırma süresi (saniye), drop: kırınca düşen blok
  1: { name: 'Çimen', color: 0x5fae3c, h: 0.7, drop: 2 },
  2: { name: 'Toprak', color: 0x8b5a2b, h: 0.6 },
  3: { name: 'Taş', color: 0x888888, h: 2.5 },
  4: { name: 'Odun', color: 0x6b4423, h: 1.8 },
  5: { name: 'Yaprak', color: 0x2e8b3a, h: 0.3 },
  6: { name: 'Kum', color: 0xe3d18a, h: 0.6 },
  7: { name: 'Tahta', color: 0xc19a6b, h: 1.4 },
  8: { name: 'Tuğla', color: 0xa0432f, h: 3 },
  9: { name: 'Cam', color: 0xbfe6f5, glass: true, h: 0.4 },
  10: { name: 'Çalışma Masası', color: 0x9c6b3c, h: 1.6 },
};
// Tarifler: table:true olanlar yakında çalışma masası ister
const RECIPES = [
  { in: { 4: 1 }, out: [7, 4] },
  { in: { 7: 4 }, out: [10, 1] },
  { in: { 6: 2 }, out: [9, 1], table: true },
  { in: { 3: 2, 2: 2 }, out: [8, 2], table: true },
  { in: { 2: 1, 5: 1 }, out: [1, 1], table: true },
];
const NUM_BLOCKS = Object.keys(BLOCKS).length;

// Piksel görünümlü doku üretici (her blok için 16x16 canvas)
function makeTexture(t) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  const base = new THREE.Color(BLOCKS[t].color);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
    let k = 0.85 + Math.random() * 0.3;
    if (t == 7 && y % 4 === 0) k = 0.7;                                   // tahta çizgileri
    if (t == 8 && (y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0)) k = 1.5; // tuğla harcı
    if (t == 4 && x % 5 === 0) k = 0.7;                                   // odun lifleri
    if (t == 10 && (x % 8 === 0 || y % 8 === 0 || y < 3)) k = 0.6;       // masa ızgarası
    if (t == 9) k = (x === 0 || y === 0 || x === 15 || y === 15) ? 0.8 : 1;
    const col = base.clone().multiplyScalar(k);
    g.fillStyle = '#' + col.getHexString(); g.fillRect(x, y, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- Sahne ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 30, 90);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff, 0x556655, 0.8));
const sun = new THREE.DirectionalLight(0xffffff, 0.7);
sun.position.set(50, 100, 30);
scene.add(sun);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- Dünya verisi ----------
const world = new Map(); // "x,y,z" -> tip
const key = (x, y, z) => `${x},${y},${z}`;
const getBlock = (x, y, z) => world.get(key(x, y, z)) || 0;

// Basit tekrarlanabilir gürültü
function noise(x, z) {
  return Math.sin(x * 0.1) * 3 + Math.cos(z * 0.13) * 3 + Math.sin((x + z) * 0.05) * 4;
}
function rand(x, z) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }

for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
  const h = Math.floor(8 + noise(x, z));
  for (let y = 0; y <= h; y++) {
    world.set(key(x, y, z), y === h ? (h < 5 ? 6 : 1) : y > h - 3 ? 2 : 3);
  }
  if (h >= 6 && rand(x, z) > 0.985 && x > 2 && z > 2 && x < SIZE - 3 && z < SIZE - 3) {
    for (let t = 1; t <= 4; t++) world.set(key(x, h + t, z), 4);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 3; dy <= 5; dy++)
      if (Math.abs(dx) + Math.abs(dz) + (dy - 3) < 4 && !getBlock(x + dx, h + dy, z + dz))
        world.set(key(x + dx, h + dy, z + dz), 5);
  }
}

// ---------- Görüntüleme (tip başına InstancedMesh) ----------
const geo = new THREE.BoxGeometry(1, 1, 1);
const meshes = {};
const MAX = SIZE * SIZE * HEIGHT;
for (const t in BLOCKS) {
  const glass = BLOCKS[t].glass;
  const material = new THREE.MeshLambertMaterial({ map: makeTexture(t), transparent: !!glass, opacity: glass ? 0.45 : 1, depthWrite: !glass });
  const m = new THREE.InstancedMesh(geo, material, MAX);
  m.userData.type = +t; scene.add(m); meshes[t] = m;
}
const opaque = (x, y, z) => { const t = getBlock(x, y, z); return t && !BLOCKS[t].glass; };
const exposed = (x, y, z) =>
  !opaque(x + 1, y, z) || !opaque(x - 1, y, z) || !opaque(x, y + 1, z) ||
  !opaque(x, y - 1, z) || !opaque(x, y, z + 1) || !opaque(x, y, z - 1);

let dirty = true;
const instanceIndex = {}; // tip -> [[x,y,z], ...]
const mat = new THREE.Matrix4();
function rebuild() {
  const counts = {};
  for (const t in meshes) { counts[t] = 0; instanceIndex[t] = []; }
  for (const [k, t] of world) {
    const [x, y, z] = k.split(',').map(Number);
    if (!exposed(x, y, z)) continue;
    mat.makeTranslation(x + 0.5, y + 0.5, z + 0.5);
    meshes[t].setMatrixAt(counts[t], mat);
    instanceIndex[t][counts[t]++] = [x, y, z];
  }
  for (const t in meshes) { meshes[t].count = counts[t]; meshes[t].instanceMatrix.needsUpdate = true; meshes[t].computeBoundingSphere(); }
  dirty = false;
}

function setBlock(x, y, z, t, fromNet = false) {
  if (y < 0 || y >= HEIGHT) return;
  if (t) world.set(key(x, y, z), t); else world.delete(key(x, y, z));
  dirty = true;
  if (!fromNet) net.sendBlock(x, y, z, t);
}

// ---------- Oyuncu ----------
const player = { pos: new THREE.Vector3(SIZE / 2, 20, SIZE / 2), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: false };
const keys = {};
addEventListener('keydown', e => {
  if (e.code === 'KeyE' && started) { toggleInv(); return; }
  keys[e.code] = true;
  if (/^[0-9]$/.test(e.key)) selectBlock(e.key === '0' ? 10 : +e.key);
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('mousemove', e => {
  if (document.pointerLockElement !== renderer.domElement) return;
  player.yaw -= e.movementX * 0.002;
  player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch - e.movementY * 0.002));
});

const solid = (x, y, z) => getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) !== 0;
function collides(p) {
  const r = 0.3;
  for (const dx of [-r, r]) for (const dz of [-r, r]) for (const dy of [0, 0.9, 1.7])
    if (solid(p.x + dx, p.y + dy, p.z + dz)) return true;
  return false;
}
function physics(dt) {
  const speed = keys.ShiftLeft ? 8 : 5, f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)), r = new THREE.Vector3(-f.z, 0, f.x);
  const move = new THREE.Vector3();
  if (keys.KeyW) move.add(f); if (keys.KeyS) move.sub(f);
  if (keys.KeyD) move.add(r); if (keys.KeyA) move.sub(r);
  move.normalize().multiplyScalar(speed);
  player.vel.x = move.x; player.vel.z = move.z;
  player.vel.y -= 25 * dt;
  if (keys.Space && player.onGround) player.vel.y = 8.5;
  for (const axis of ['x', 'y', 'z']) {
    const old = player.pos[axis];
    player.pos[axis] += player.vel[axis] * dt;
    if (collides(player.pos)) {
      player.pos[axis] = old;
      if (axis === 'y') { player.onGround = player.vel.y < 0; player.vel.y = 0; }
    } else if (axis === 'y') player.onGround = false;
  }
  if (player.pos.y < -20) player.pos.set(SIZE / 2, 25, SIZE / 2);
  camera.position.set(player.pos.x, player.pos.y + 1.6, player.pos.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
}

// ---------- Kır / Koy ----------
let selected = 1;
const hex = t => '#' + BLOCKS[t].color.toString(16).padStart(6, '0');
const inv = JSON.parse(localStorage.getItem('inv') || '{}'); // tip -> adet
const saveInv = () => { localStorage.setItem('inv', JSON.stringify(inv)); updateBar(); };
const bar = document.getElementById('bar');
for (const t in BLOCKS) {
  const d = document.createElement('div');
  d.style.background = hex(t);
  d.title = BLOCKS[t].name; bar.appendChild(d);
}
function updateBar() {
  [...bar.children].forEach((d, i) => { const n = inv[i + 1] || 0; d.textContent = n || ''; d.style.opacity = n ? 1 : 0.35; });
}
function selectBlock(t) {
  selected = t; [...bar.children].forEach((d, i) => d.classList.toggle('sel', i + 1 === t));
  const nm = document.getElementById('itemname');
  nm.textContent = BLOCKS[t].name; nm.style.opacity = 1;
  clearTimeout(nm._t); nm._t = setTimeout(() => nm.style.opacity = 0, 1500);
}
selectBlock(1); updateBar();

// Envanter + crafting ekranı
const invEl = document.getElementById('inv');
let invOpen = false;
const nearTable = () => {
  const p = player.pos.clone().floor();
  for (let x = -4; x <= 4; x++) for (let y = -2; y <= 3; y++) for (let z = -4; z <= 4; z++)
    if (getBlock(p.x + x, p.y + y, p.z + z) === 10) return true;
  return false;
};
function renderInv() {
  const table = nearTable();
  let h = '<h2>Envanter</h2><div class="grid">';
  for (const t in BLOCKS) if (inv[t]) h += `<div class="slot"><i style="background:${hex(t)}"></i>${BLOCKS[t].name}<b>${inv[t]}</b></div>`;
  h += '</div><h2>Üretim ' + (table ? '(çalışma masası yakında)' : '<small>(daha fazlası için çalışma masasına yaklaş)</small>') + '</h2><div class="grid">';
  RECIPES.forEach((r, i) => {
    const can = (!r.table || table) && Object.entries(r.in).every(([t, n]) => (inv[t] || 0) >= n);
    const need = Object.entries(r.in).map(([t, n]) => `${n} ${BLOCKS[t].name}`).join(' + ');
    h += `<button class="rec" data-i="${i}" ${can ? '' : 'disabled'}>${need} → <b>${r.out[1]} ${BLOCKS[r.out[0]].name}</b>${r.table ? ' 🪵' : ''}</button>`;
  });
  invEl.innerHTML = h + '</div><p>Kapatmak için E</p>';
}
invEl.addEventListener('click', e => {
  const b = e.target.closest('.rec'); if (!b || b.disabled) return;
  const r = RECIPES[b.dataset.i];
  for (const [t, n] of Object.entries(r.in)) inv[t] -= n;
  inv[r.out[0]] = (inv[r.out[0]] || 0) + r.out[1];
  saveInv(); renderInv();
});
function toggleInv() {
  invOpen = !invOpen;
  invEl.style.display = invOpen ? 'block' : 'none';
  if (invOpen) { renderInv(); document.exitPointerLock(); }
  else renderer.domElement.requestPointerLock();
}
addEventListener('wheel', e => selectBlock(((selected - 1 + (e.deltaY > 0 ? 1 : NUM_BLOCKS - 1)) % NUM_BLOCKS) + 1));

const ray = new THREE.Raycaster(); ray.far = 6;
const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0x000000 }));
outline.visible = false; scene.add(outline);
function aim() {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hit = ray.intersectObjects(Object.values(meshes))[0];
  if (hit) {
    const [x, y, z] = instanceIndex[hit.object.userData.type][hit.instanceId];
    outline.position.set(x + 0.5, y + 0.5, z + 0.5); outline.visible = true;
  } else outline.visible = false;
  return hit;
}
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousedown', e => {
  if (document.pointerLockElement !== renderer.domElement) return;
  if (e.button === 0) { mining = true; return; }
  const hit = aim();
  if (!hit) return;
  const [x, y, z] = instanceIndex[hit.object.userData.type][hit.instanceId];
  if (e.button === 2) {
    if (!inv[selected]) return; // survival: elinde yoksa koyamazsın
    const n = hit.face.normal; const nx = x + n.x, ny = y + n.y, nz = z + n.z;
    const p = player.pos;
    const inside = Math.floor(p.x) === nx && Math.floor(p.z) === nz && (Math.floor(p.y) === ny || Math.floor(p.y + 1) === ny);
    if (!inside && !getBlock(nx, ny, nz)) { setBlock(nx, ny, nz, selected); inv[selected]--; saveInv(); }
  }
});
addEventListener('mouseup', e => { if (e.button === 0) mining = false; });

// Süreli kırma
let mining = false, mineKey = '', mineTime = 0;
const prog = document.getElementById('prog');
function updateMining(dt, hit) {
  if (!mining || !hit) { mineKey = ''; mineTime = 0; prog.style.display = 'none'; return; }
  const t = hit.object.userData.type;
  const [x, y, z] = instanceIndex[t][hit.instanceId];
  const k = key(x, y, z);
  if (k !== mineKey) { mineKey = k; mineTime = 0; }
  mineTime += dt;
  const need = BLOCKS[t].h;
  prog.style.display = 'block';
  prog.firstElementChild.style.width = Math.min(100, (mineTime / need) * 100) + '%';
  if (mineTime >= need) {
    setBlock(x, y, z, 0);
    const d = BLOCKS[t].drop || t;
    inv[d] = (inv[d] || 0) + 1; saveInv();
    mineKey = ''; mineTime = 0;
  }
}

// ---------- Online (Firebase Realtime Database) ----------
const others = {}; // id -> mesh
const net = { sendBlock() {}, sendPos() {}, online: false };
async function startNetwork(name) {
  if (!firebaseConfig || !firebaseConfig.databaseURL) { console.log('Firebase ayarı yok, tek oyunculu.'); return; }
  const v = '10.12.2';
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${v}/firebase-app.js`);
  const db_ = await import(`https://www.gstatic.com/firebasejs/${v}/firebase-database.js`);
  const { getDatabase, ref, set, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, push } = db_;
  const db = getDatabase(initializeApp(firebaseConfig));
  const me = push(ref(db, 'players')).key;
  const meRef = ref(db, 'players/' + me);
  onDisconnect(meRef).remove();

  net.online = true;
  net.sendBlock = (x, y, z, t) => set(ref(db, `blocks/${x}_${y}_${z}`), t);
  let last = 0;
  net.sendPos = () => {
    const now = performance.now(); if (now - last < 100) return; last = now;
    set(meRef, { n: name, x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2), r: +player.yaw.toFixed(2) });
  };

  const applyBlock = s => { const [x, y, z] = s.key.split('_').map(Number); setBlock(x, y, z, s.val(), true); };
  onChildAdded(ref(db, 'blocks'), applyBlock);
  onChildChanged(ref(db, 'blocks'), applyBlock);

  const upd = s => {
    if (s.key === me) return;
    const d = s.val();
    let m = others[s.key];
    if (!m) {
      m = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, 0.6), new THREE.MeshLambertMaterial({ color: 0x3366ff }));
      body.position.y = 0.9; m.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xf1c27d }));
      head.position.y = 2.05; m.add(head);
      const c = document.createElement('canvas'); c.width = 256; c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, 256, 64);
      g.fillStyle = '#fff'; g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(d.n || '?').slice(0, 16), 128, 32);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
      tag.scale.set(1.6, 0.4, 1); tag.position.y = 2.7; m.add(tag);
      scene.add(m); others[s.key] = m;
    }
    m.position.set(d.x, d.y, d.z); m.rotation.y = d.r; m.userData.name = d.n;
  };
  onChildAdded(ref(db, 'players'), upd);
  onChildChanged(ref(db, 'players'), upd);
  onChildRemoved(ref(db, 'players'), s => { if (others[s.key]) { scene.remove(others[s.key]); delete others[s.key]; } });
}

// ---------- Menü & döngü ----------
const menu = document.getElementById('menu');
const nameInput = document.getElementById('name');
nameInput.value = localStorage.getItem('name') || '';
let started = false;
document.getElementById('play').onclick = () => {
  const name = nameInput.value.trim() || 'Oyuncu' + Math.floor(Math.random() * 1000);
  localStorage.setItem('name', name);
  if (!started) { started = true; startNetwork(name).catch(e => console.error('Firebase hatası:', e)); }
  renderer.domElement.requestPointerLock();
};
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (!locked) mining = false;
  menu.style.display = locked || invOpen ? 'none' : 'flex';
});

const info = document.getElementById('info');
let prev = performance.now();
function loop(now) {
  const dt = Math.min((now - prev) / 1000, 0.05); prev = now;
  if (dirty) rebuild();
  physics(dt);
  updateMining(dt, aim());
  net.sendPos();
  info.textContent = `${net.online ? 'Online · ' + (Object.keys(others).length + 1) + ' oyuncu' : 'Çevrimdışı'} · ${BLOCKS[selected].name}`;
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
