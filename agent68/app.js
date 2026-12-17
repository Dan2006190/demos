/* Agent 68 V2 — Dubai Business Bay demo. */
import * as THREE from 'three';

const fmt = n => Math.round(n).toLocaleString('en-AE');
const money = n => `AED ${fmt(n)}`;
const compact = n => `AED ${(n / 1e6).toFixed(2).replace(/0$/, '').replace(/\.$/, '')}M`;
const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fictional listings placed at approximate demo locations in real Business Bay.
const DISTRICT = 'Business Bay';
const OBJ = [
  { id: 1, type: 3, title: 'Nacre Bay · Canal Residence', area: 118, floor: '21/28', price: 3650000, district: DISTRICT, addr: 'Marasi Drive', ll: [55.264707, 25.186056], bearing: -38, near: ['Dubai Water Canal', 'Canal promenade', 'Downtown district'], approachVideo: null },
  { id: 2, type: 2, title: 'Westbank · One Bedroom', area: 72, floor: '14/26', price: 1820000, district: DISTRICT, addr: 'West Business Bay', ll: [55.2619, 25.1884], bearing: -25, near: ['Business Bay Metro district', 'Sheikh Zayed Road', 'Dubai Water Canal'] },
  { id: 3, type: 1, title: 'Marasi Studios · Studio', area: 42, floor: '9/24', price: 1090000, district: DISTRICT, addr: 'Marasi Drive', ll: [55.278684, 25.180685], bearing: 35, near: ['Marasi Drive', 'Dubai Water Canal', 'Business Bay district'] },
  { id: 4, type: 2, title: 'East Quay · One Bedroom', area: 79, floor: '17/30', price: 2250000, district: DISTRICT, addr: 'East Business Bay', ll: [55.28324, 25.18787], bearing: -62, near: ['Dubai Water Canal', 'Al Khail Road', 'Marasi Drive'] },
  { id: 5, type: 3, title: 'Cityline · Two Bedrooms', area: 105, floor: '18/28', price: 2950000, district: DISTRICT, addr: 'North Business Bay', ll: [55.2718, 25.1912], bearing: 18, near: ['Downtown district', 'Business Bay district', 'Dubai Water Canal'] },
  { id: 6, type: 4, title: 'Nacre Sky · Penthouse Concept', area: 185, floor: '28/28', price: 6250000, district: DISTRICT, addr: 'South Business Bay', ll: [55.2701, 25.1794], bearing: -30, near: ['Marasi Drive', 'Dubai Water Canal', 'Al Khail Road'] },
];
const LANDMARK = { ll: [55.26041, 25.19127], title: 'Business Bay Metro' };
const TYPE = { 1: 'Studio', 2: '1 bedroom', 3: '2 bedrooms', 4: 'Penthouse' };
const HOUSE_SVG = '<svg viewBox="0 0 200 120" aria-hidden="true"><rect x="20" y="40" width="70" height="80" fill="#9aa5b2"/><rect x="100" y="10" width="80" height="110" fill="#7d8896"/><g fill="#e8ecf0">' +
  Array.from({ length: 24 }, (_, i) => `<rect x="${108 + (i % 4) * 18}" y="${18 + Math.floor(i / 4) * 16}" width="10" height="9"/>`).join('') +
  Array.from({ length: 12 }, (_, i) => `<rect x="${28 + (i % 3) * 20}" y="${48 + Math.floor(i / 3) * 17}" width="11" height="9"/>`).join('') + '</g></svg>';

/* ---------- mortgage ---------- */
const monthly = (sum, ratePct, years) => { const r = ratePct / 100 / 12, n = years * 12; return r ? sum * r / (1 - Math.pow(1 + r, -n)) : sum / n; };
let rate = 6;
function calc() {
  const price = +$('#price').value, down = +$('#down').value, term = +$('#term').value;
  $('#vPrice').textContent = money(price); $('#vDown').textContent = down + '% · ' + money(price * down / 100); $('#vTerm').textContent = term + ' years';
  const loan = price * (1 - down / 100), m = monthly(loan, rate, term);
  $('#pay').innerHTML = money(m) + ' <small>/ mo</small>';
  $('#paySub').textContent = `${money(loan)} loan at ${rate}% for ${term} years · ${money(m * term * 12 - loan)} total interest`;
}
['price', 'down', 'term'].forEach(id => $('#' + id).addEventListener('input', calc));
$('#prog').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; rate = +b.dataset.r; $('#prog').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); calc(); });
calc();

/* ---------- catalogue ---------- */
let filter = 0;
$('#filters').innerHTML = [[0, 'All'], [1, 'Studios'], [2, '1 bedroom'], [3, '2 bedrooms'], [4, 'Penthouses']].map(([v, t]) => `<button type="button" data-f="${v}" aria-pressed="${v === 0}">${t}</button>`).join('');
$('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; filter = +b.dataset.f; $('#filters').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); renderGrid(); });
function renderGrid() {
  $('#grid').innerHTML = OBJ.filter(o => !filter || o.type === filter).map(o => `<article class="card" data-id="${o.id}" tabindex="0" role="button" aria-label="Explore ${o.title}"><div class="ph">${HOUSE_SVG}<span class="concept">Concept diagram</span><span class="price">${compact(o.price)}</span></div><div class="in"><h3>${o.title}</h3><p>${o.district} · ${o.area} m² · Floor ${o.floor}</p><p style="margin-top:6px">From ${money(monthly(o.price * .8, 6, 20))}/mo · illustrative</p></div></article>`).join('');
}
function selectCard(e) {
  const c = e.target.closest('.card');
  if (!c) return;
  if (e.type === 'keydown') {
    if (!['Enter', ' '].includes(e.key)) return;
    e.preventDefault();
  }
  const o = OBJ.find(x => x.id === +c.dataset.id);
  scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  openObj(o);
}
$('#grid').addEventListener('click', selectCard);
$('#grid').addEventListener('keydown', selectCard);
renderGrid();

/* ---------- city map ---------- */
const HOME = { center: [55.2705, 25.1868], zoom: 14.35, pitch: 56, bearing: -30 };
let map, spinning = !still, markers = {}, selected = null;
function initMap() {
  const status = $('#mapStatus');
  try {
    map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/positron', ...HOME, maxPitch: 75, attributionControl: { compact: true }, antialias: true });
  } catch (error) {
    status.textContent = 'The interactive map is unavailable. Explore the demo residences in the catalogue.';
    return;
  }
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.on('error', () => {
    if (!map.loaded() && !status.hidden) status.textContent = 'Map data could not load. The catalogue remains available.';
  });
  map.on('load', () => {
    status.hidden = true;
    for (const l of map.getStyle().layers) {
      const field = l.layout?.['text-field'];
      if (field && JSON.stringify(field).includes('name')) {
        map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]);
      }
    }
    const height = ['max', 0, ['to-number', ['coalesce', ['get', 'render_height'], 6], 6]];
    const base = ['min', height, ['max', 0, ['to-number', ['coalesce', ['get', 'render_min_height'], 0], 0]]];
    if (map.getLayer('water')) map.setPaintProperty('water', 'fill-color', '#a9c8d8');
    if (map.getSource('openmaptiles')) {
      if (map.getLayer('building')) map.setLayoutProperty('building', 'visibility', 'none');
      // Preserve local OpenMapTiles heights (metres), including Dubai's high-rises.
      map.addLayer({ id: 'b3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 12,
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], height, 0, '#e7eaee', 40, '#d5dbe2', 150, '#a9b9c7', 350, '#8296a8'],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 12, 0, 13.4, height],
          'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 12, 0, 13.4, base],
          'fill-extrusion-opacity': 0.92 } }, map.getStyle().layers.find(l => l.type === 'symbol')?.id);
    }
    for (const o of OBJ) {
      markers[o.id] = addPin(o.ll, compact(o.price), o.title.split(' · ')[0], () => openObj(o));
      if (selected === o) markers[o.id].el.classList.add('on');
    }
    addPin(LANDMARK.ll, LANDMARK.title, 'Red Line', () => { spinning = false; map.flyTo({ center: LANDMARK.ll, zoom: 16.3, pitch: 55, duration: still ? 0 : 2500 }); }, 'office');
    if (spinning) requestAnimationFrame(spin);
  });
  ['mousedown', 'touchstart', 'wheel', 'dragstart', 'keydown'].forEach(ev => map.on(ev, () => { spinning = false; }));
}
function addPin(ll, text, sub, onClick, cls = '') {
  const el = document.createElement('div'); el.className = 'pin ' + cls;
  el.innerHTML = `<div class="tag">${text}<small>${sub}</small></div>`;
  el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', `${text}, ${sub}`);
  el.addEventListener('keydown', e => { if (!['Enter', ' '].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); onClick(); });
  el.addEventListener('click', e => { e.stopPropagation(); onClick(); });
  return { el, m: new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(ll).addTo(map) };
}
let lastT = 0;
function spin(t) { if (!spinning) return; if (lastT) map.setBearing(map.getBearing() + (t - lastT) * 0.0025); lastT = t; requestAnimationFrame(spin); }

function openObj(o) {
  selected = o;
  spinning = false;
  Object.values(markers).forEach(p => p.el.classList.remove('on')); markers[o.id]?.el.classList.add('on');
  map?.flyTo({ center: o.ll, zoom: 16.55, pitch: 61, bearing: o.bearing, offset: innerWidth > 900 ? [-200, 0] : [0, -Math.round(innerHeight * .22)], duration: still ? 0 : 2800 });
  const m = monthly(o.price * .8, 6, 20);
  $('#panel').innerHTML = `<div class="ph">${HOUSE_SVG}<span class="concept">Concept diagram</span><span class="price">${money(o.price)}</span><button class="x" type="button" aria-label="Close residence">✕</button></div>
    <div class="pb"><h3>${o.title}</h3><p class="mut" style="margin:0">${o.addr}, ${o.district} · fictional residence</p>
    <div class="facts"><div><b>${TYPE[o.type]}</b><span>layout</span></div><div><b>${o.area} m²</b><span>area</span></div><div><b>${o.floor}</b><span>floor</span></div></div>
    <div class="near">${o.near.map(n => `<span>${n}</span>`).join('')}</div>
    <div class="mini"><span class="mut" style="font-size:13px">Illustrative loan · 6%, 20% down, 20 years</span><br><b>${money(m)}/mo</b></div>
    <button class="btn dark" type="button" data-tour>Explore residence →</button>
    <p class="scene-note">${o.approachVideo ? 'Cinematic approach and interactive preview' : 'Approach film pending · interactive concept plan available'}</p>
    <a class="btn" href="#contacts">Request a viewing</a></div>`;
  $('#panel').classList.add('on'); $('#back').classList.add('on'); $('#hint').style.display = 'none'; $('.hero-card').classList.add('off');
  $('#panel .x').onclick = closeObj;
  $('#panel [data-tour]').onclick = () => openExperience(o);
}
function closeObj() {
  selected = null;
  $('#panel').classList.remove('on'); $('#back').classList.remove('on'); $('#hint').style.display = ''; $('.hero-card').classList.remove('off');
  Object.values(markers).forEach(p => p.el.classList.remove('on'));
  map?.flyTo({ ...HOME, duration: still ? 0 : 2600 });
}
$('#back').onclick = closeObj;
initMap();

/* ---------- interactive 3D apartment ---------- */
/* Rooms: x, z, width, depth (m); door: side (t,b,l,r) and offset along wall. */
const PLANS = {
  1: [ { n: 'Kitchen', k: 'kitchen', x: 0, z: 0, w: 3.4, d: 3.4, door: ['b', 1.7] },
       { n: 'Living area', k: 'living', x: 3.4, z: 0, w: 4.4, d: 5.4, door: ['l', 4.4] },
       { n: 'Hall', k: 'hall', x: 0, z: 3.4, w: 3.4, d: 2, open: true },
       { n: 'Bathroom', k: 'bath', x: 0, z: 5.4, w: 2.2, d: 2, door: ['t', 1.1] } ],
  2: [ { n: 'Kitchen', k: 'kitchen', x: 0, z: 0, w: 3.8, d: 3.4, door: ['b', 1.9] },
       { n: 'Living room', k: 'living', x: 3.8, z: 0, w: 4.4, d: 5.2, door: ['l', 4.3] },
       { n: 'Hall', k: 'hall', x: 0, z: 3.4, w: 3.8, d: 1.8, open: true },
       { n: 'Bathroom', k: 'bath', x: 0, z: 5.2, w: 2, d: 2.4, door: ['t', 1] },
       { n: 'Bedroom', k: 'bed', x: 2, z: 5.2, w: 6.2, d: 3.4, door: ['t', 1] } ],
  3: [ { n: 'Kitchen', k: 'kitchen', x: 0, z: 0, w: 3.8, d: 3.6, door: ['b', 1.9] },
       { n: 'Living room', k: 'living', x: 3.8, z: 0, w: 5, d: 5.4, door: ['l', 4.5] },
       { n: 'Bedroom 2', k: 'bed', x: 8.8, z: 0, w: 3.4, d: 4.2, door: ['l', 3.3] },
       { n: 'Hall', k: 'hall', x: 0, z: 3.6, w: 3.8, d: 1.8, open: true },
       { n: 'Bathroom', k: 'bath', x: 0, z: 5.4, w: 2.2, d: 2.6, door: ['t', 1.1] },
       { n: 'Bedroom', k: 'bed', x: 2.2, z: 5.4, w: 6.6, d: 3.6, door: ['t', 0.9] } ],
};
PLANS[4] = PLANS[3];
const FLOOR = { kitchen: 0xd9d4cc, living: 0xc79d74, bed: 0xbf9670, hall: 0xb8a28a, bath: 0xdfe5ea };
let tour = null;
let currentExperience = null;
let sceneStage = 'map';
const sceneBox = $('#tour');
const video = $('#approachVideo');
const skip = $('#skipApproach');
const sceneStatus = $('#sceneStatus');

function setStage(stage) {
  sceneStage = stage;
  sceneBox.dataset.stage = stage;
  video.hidden = stage !== 'approach';
  skip.hidden = stage !== 'approach';
  $('#tourRooms').hidden = stage !== 'interactive';
}

function stopVideo() {
  video.onended = video.onerror = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

function openExperience(o) {
  if (sceneStage !== 'map') return;
  const experience = { residence: o };
  currentExperience = experience;
  sceneBox.classList.add('on');
  document.querySelectorAll('header, main, footer').forEach(el => el.inert = true);
  document.body.classList.add('scene-open');
  $('#tourTitle').textContent = o.title;
  $('#tourClose').focus();
  // A real Dubai render must be explicitly configured. Until then use the existing plan.
  if (o.approachVideo && !still) {
    setStage('approach');
    sceneStatus.textContent = 'Cinematic approach';
    video.src = o.approachVideo;
    video.onended = () => enterInteractive(experience);
    video.onerror = () => enterInteractive(experience, 'Approach film unavailable.');
    const playback = video.play();
    playback?.catch(() => enterInteractive(experience, 'Approach film unavailable.'));
  } else {
    enterInteractive(experience);
  }
}

function enterInteractive(experience, notice = '') {
  // Ignore a late media callback after closing or advancing the experience.
  if (!experience || currentExperience !== experience || sceneStage === 'interactive') return;
  const o = experience.residence;
  setStage('interactive');
  stopVideo();
  $('#tourTitle').textContent = o.title + ' · Interactive concept plan';
  sceneStatus.textContent = notice || (!o.approachVideo ? 'Approach film pending. Illustrative floor plan.' : 'Illustrative floor plan.');
  try {
    tour = buildTour(PLANS[o.type], sceneBox);
  } catch (error) {
    $('#tourRooms').replaceChildren();
    sceneStatus.textContent = 'The interactive 3D preview is unavailable on this device.';
  }
}

function closeExperience() {
  if (sceneStage === 'map') return;
  currentExperience = null;
  setStage('map');
  stopVideo();
  tour?.dispose();
  tour = null;
  sceneBox.classList.remove('on');
  document.body.classList.remove('scene-open');
  document.querySelectorAll('header, main, footer').forEach(el => el.inert = false);
  $('#panel [data-tour]')?.focus();
}

skip.onclick = () => { if (sceneStage === 'approach') enterInteractive(currentExperience); };
$('#tourClose').onclick = closeExperience;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sceneStage !== 'map') closeExperience(); });

function buildTour(plan, box) {
  const W = Math.max(...plan.map(r => r.x + r.w)), D = Math.max(...plan.map(r => r.z + r.d));
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0f1319);
  const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3f47, 1.6));
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.2); sun.position.set(W, 12, -4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); scene.add(sun);
  const g = new THREE.Group(); g.position.set(-W / 2, 0, -D / 2); scene.add(g);
  const wallM = new THREE.MeshStandardMaterial({ color: 0xf4f1ec, roughness: .9, emissive: 0x2a2826 });
  scene.add(new THREE.AmbientLight(0xffffff, .9));
  const ceilM = new THREE.MeshStandardMaterial({ color: 0xfbfaf8, emissive: 0x3a3936, side: THREE.DoubleSide }); const ceils = [];
  const H = 2.7, T = 0.12;
  const box3 = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 });
  const outer = (r, side) => side === 't' ? r.z === 0 : side === 'l' ? r.x === 0 : side === 'r' ? Math.abs(r.x + r.w - W) < .01 : Math.abs(r.z + r.d - D) < .01;
  for (const r of plan) {
    box3(r.w, .04, r.d, r.x + r.w / 2, .02, r.z + r.d / 2, mat(FLOOR[r.k]));
    { const c = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d), ceilM); c.rotation.x = Math.PI / 2; c.position.set(r.x + r.w / 2, H, r.z + r.d / 2); c.visible = false; g.add(c); ceils.push(c);
      const lamp = new THREE.PointLight(0xfff1dc, 6, 6, 1.6); lamp.position.set(r.x + r.w / 2, H - .3, r.z + r.d / 2); lamp.visible = false; g.add(lamp); ceils.push(lamp); }
    if (r.open) continue;
    for (const side of ['t', 'b', 'l', 'r']) {
      const horiz = side === 't' || side === 'b', len = horiz ? r.w : r.d;
      const fixed = side === 't' ? r.z : side === 'b' ? r.z + r.d : side === 'l' ? r.x : r.x + r.w;
      const segs = r.door && r.door[0] === side ? [[0, r.door[1] - .45], [r.door[1] + .45, len]] : [[0, len]];
      for (const [a, b] of segs) {
        if (b - a < .05) continue;
        const c = (a + b) / 2, L = b - a;
        if (horiz) box3(L, H, T, (side === 't' || side === 'b') ? r.x + c : 0, H / 2, fixed, wallM);
        else box3(T, H, L, fixed, H / 2, r.z + c, wallM);
      }
      if (outer(r, side) && ['living', 'bed', 'kitchen'].includes(r.k)) {   // window
        const glass = new THREE.MeshStandardMaterial({ color: 0x9fc4e8, emissive: 0x6f9fd0, emissiveIntensity: .6, transparent: true, opacity: .85 });
        if (horiz) box3(Math.min(1.6, len - .6), 1.4, T + .02, r.x + len / 2, 1.5, fixed, glass);
        else box3(T + .02, 1.4, Math.min(1.6, len - .6), fixed, 1.5, r.z + len / 2, glass);
      }
    }
    furnish(r, box3, mat);
  }
  // Room labels.
  const labels = plan.map(r => { const el = document.createElement('div'); el.className = 'lbl'; el.textContent = `${r.n} ${(r.w * r.d).toFixed(1)} m²`; box.append(el);
    return { el, p: new THREE.Vector3(r.x + r.w / 2 - W / 2, .3, r.z + r.d / 2 - D / 2) }; });

  // Camera poses: overview and each room.
  const shots = [{ n: 'Overview', pos: new THREE.Vector3(W * .15, Math.max(W, D) * 1.15, D * .95), look: new THREE.Vector3(0, 0, 0) }]
    .concat(plan.filter(r => !r.open).map(r => {
      const cx = r.x + r.w / 2 - W / 2, cz = r.z + r.d / 2 - D / 2;
      return { n: r.n, pos: new THREE.Vector3(cx - r.w * .32, 1.6, cz + r.d * .34), look: new THREE.Vector3(cx + r.w * .3, 1.1, cz - r.d * .3) };
    }));
  const rooms = $('#tourRooms');
  rooms.innerHTML = shots.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${s.n}</button>`).join('') + '<button type="button" data-auto>▶ Auto tour</button>';
  let from = { pos: shots[0].pos.clone().add(new THREE.Vector3(6, 6, 6)), look: shots[0].look.clone() }, to = shots[0], t0 = performance.now(), dur = still ? 1 : 2200, auto = !still, idx = 0, autoTimer;
  const curPos = from.pos.clone(), curLook = from.look.clone();
  function go(i) { idx = i; from = { pos: curPos.clone(), look: curLook.clone() }; to = shots[i]; t0 = performance.now(); rooms.querySelectorAll('[data-i]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === i))); }
  rooms.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.auto != null) { auto = true; go(1); return; } auto = false; go(+b.dataset.i); };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  let raf, alive = true;
  function loop(t) {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const k = Math.min(1, (t - t0) / dur), e = ease(k);
    curPos.lerpVectors(from.pos, to.pos, e); curLook.lerpVectors(from.look, to.look, e);
    if (!still && k >= 1 && idx === 0) { const a = t / 9000; curPos.x = Math.sin(a) * Math.max(W, D) * .5; curPos.z = Math.cos(a) * Math.max(W, D) * .95; }
    cam.position.copy(curPos); cam.lookAt(curLook);
    const inside = idx > 0 && k > .6; ceils.forEach(c => c.visible = inside);
    if (auto && k >= 1 && t - t0 > dur + 1600) go(idx + 1 >= shots.length ? 0 : idx + 1);
    renderer.render(scene, cam);
    for (const l of labels) { const v = l.p.clone().project(cam); l.el.style.display = idx === 0 && v.z < 1 ? '' : 'none'; l.el.style.left = (v.x + 1) / 2 * innerWidth + 'px'; l.el.style.top = (1 - v.y) / 2 * innerHeight + 'px'; }
  }
  raf = requestAnimationFrame(loop);
  if (auto) autoTimer = setTimeout(() => { if (auto && idx === 0) go(1); }, 2600);
  const onR = () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', onR);
  return { dispose() { alive = false; cancelAnimationFrame(raf); clearTimeout(autoTimer); removeEventListener('resize', onR); labels.forEach(l => l.el.remove()); const materials = new Set(); scene.traverse(obj => { obj.geometry?.dispose(); if (obj.material) materials.add(obj.material); }); materials.forEach(m => m.dispose()); sun.shadow.map?.dispose(); renderer.dispose(); renderer.domElement.remove(); } };
}

function furnish(r, box3, mat) {
  const x = r.x, z = r.z, w = r.w, d = r.d;
  const wood = mat(0x8b6b4e), fab = mat(0x5f6f82), white = mat(0xf5f5f2), dark = mat(0x2b2f36);
  if (r.k === 'kitchen') { box3(w - .3, .9, .6, x + w / 2, .45, z + .4, white); box3(w - .3, .04, .62, x + w / 2, .92, z + .4, dark); box3(1.1, .75, .8, x + w / 2, .38, z + d / 2 + .3, wood); }
  if (r.k === 'living') { box3(2.2, .45, .9, x + w / 2, .23, z + d - .7, fab); box3(2.2, .45, .2, x + w / 2, .55, z + d - .3, fab); box3(1.6, .5, .4, x + w / 2, .25, z + .45, dark); box3(1.4, .8, .05, x + w / 2, 1.2, z + .2, dark); box3(2, .01, 1.4, x + w / 2, .05, z + d / 2 + .3, mat(0xb9b2a6)); }
  if (r.k === 'bed') { box3(1.7, .45, 2.1, x + w * .62, .23, z + d - 1.2, white); box3(1.7, .7, .1, x + w * .62, .45, z + d - .15, wood); box3(.6, .5, 2, x + w * .62 - 1.25, .25, z + d - 1.2, mat(0x7c8da3)); box3(1.8, 2.2, .6, x + .5 + .9, 1.1, z + .4, wood); }
  if (r.k === 'bath') { box3(.75, .55, 1.6, x + .45, .28, z + d / 2 + .2, white); box3(.5, .85, .45, x + w - .4, .43, z + d - .35, white); }
}

/* ---------- enquiry and reveal ---------- */
$('#form').addEventListener('submit', e => { e.preventDefault(); const p = e.target.phone; if (p.value.replace(/\D/g, '').length < 9) { p.focus(); p.style.outline = '2px solid #e5484d'; return; } p.style.outline = ''; $('#ok').style.display = 'block'; e.target.querySelector('button').disabled = true; });
const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .12 });
document.querySelectorAll('.rv').forEach(el => io.observe(el));
