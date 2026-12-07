import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import * as viz from './viz.js?v=18';
import { ic, fillIcons } from './icons.js?v=1';

/* =========================================================
   Data (sources: ../调研报告.md)
   ========================================================= */
const Q = {
  text:  { icon:'lunch', label:'A lunch idea', short:'lunch idea', prompt:'Two eggs. Any lunch ideas?', wh:0.34, ml:0.32, plantMl:1.6,
           partial:'Try a scallion om', answer:'Try a scallion omelet.',
           body:'Whisk two eggs with chopped scallions and a pinch of salt. Cook on medium heat until just set, then serve on rice.',
           g1:['A full phone charge','A LED bulb for about 2 minutes','An hour of Netflix'], g1ok:1, led:'2 minutes', heat:1 },
  image: { icon:'image', label:'A cat portrait', short:'cat portrait', prompt:'Draw my cat as an astronaut.', wh:1.22, ml:1.15, plantMl:5.6,
           partial:'Here is your ca', answer:'Here is your cat, in a tiny space suit.',
           body:'One 1024 × 1024 image from an open image model, generated in 50 steps.',
           g1:['A LED bulb for about 8 minutes','A full phone charge','An hour of Netflix'], g1ok:0, led:'8 minutes', heat:2 },
  video: { icon:'video', label:'A 5-second video', short:'5-second video', prompt:'Make a 5-second video of it.', wh:944, ml:890, plantMl:4360,
           partial:'Rendering frame 1', answer:'Your 5-second video is ready.',
           body:'Five seconds at 16 frames per second from an open video model: about as much electricity as running a microwave for an hour.',
           g1:['A LED bulb for about 2 minutes','A full phone charge','About 12 hours of Netflix'], g1ok:2, led:'105 hours', heat:5 },
};
const ORIG = Object.fromEntries(Object.entries(Q).map(([k, v]) => [k, { label:v.label, short:v.short, prompt:v.prompt, partial:v.partial, answer:v.answer, body:v.body }]));
const STAND_IN = 'A stand-in reply: this page does not call a real AI. It counts what one typical answer of this kind uses.';
const CUSTOM = {
  text:  { label:'Your question', short:'text answer', partial:'Here is what I', answer:'Here is what I found for you.', body:STAND_IN },
  image: { label:'Your image', short:'image', partial:'Drawing your pic', answer:'Here is your picture.', body:STAND_IN },
  video: { label:'Your video', short:'5-second video', partial:'Rendering frame 1', answer:'Your 5-second video is ready.', body:STAND_IN },
};
const kindOf = t => /video|clip|animat|film|movie|视频|动画|影片/i.test(t) ? 'video' : /draw|picture|image|photo|paint|logo|poster|illustrat|sketch|portrait|画|图|照片|海报/i.test(t) ? 'image' : 'text';
const state = { custom:false, q:'text', asked:false, water:'site', g1:null, g2:null, g3:null, g4:15, g5:null, t0:performance.now() };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   Renderer, scene, lights (palette of reference image 1)
   ========================================================= */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const labelRenderer = new CSS2DRenderer({ element:document.getElementById('labels') });
labelRenderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xC9D8F2, 320, 760);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 1500);
scene.add(new THREE.HemisphereLight(0xEAF4FF, 0xD8C9B4, 0.55));
const sun = new THREE.DirectionalLight(0xFFF6EA, 1.65);
sun.position.set(-50, 110, 80); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left:-110, right:110, top:90, bottom:-90, near:10, far:330 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; scene.add(sun);

/* =========================================================
   Helpers
   ========================================================= */
const M = {};
const mat = (k, color, o = {}) => M[k] ??= new THREE.MeshStandardMaterial({ color, roughness:o.r ?? 0.82, metalness:o.m ?? 0 });
const concrete = mat('concrete', 0xF1ECE4), concrete2 = mat('concrete2', 0xD8CEBF), concrete3 = mat('concrete3', 0xE6DED2);
const navy = mat('navy', 0x1C3270, { r:0.55, m:0.25 }), navyDark = mat('navyDark', 0x111F4D, { r:0.5 });
const red = mat('red', 0xE4502F, { r:0.6 }), redDark = mat('redDark', 0xB8301F, { r:0.6 });
const white = mat('white', 0xFAFAF7, { r:0.7 }), metal = mat('metal', 0xDDE3EA, { r:0.45, m:0.3 }), steelGrey = mat('steelGrey', 0xB9C3D1, { r:0.5, m:0.3 });
const wood = mat('wood', 0xC99C6E), warmWall = mat('warmWall', 0xF2E3CC), road = mat('road', 0xCFC7BA);
const canopyMat = new THREE.MeshStandardMaterial({ color:0xFFFFFF, roughness:0.9, side:THREE.DoubleSide, transparent:true, opacity:0.93 });
const glassMat = new THREE.MeshPhysicalMaterial({ color:0xCFEAFB, roughness:0.05, transmission:0.9, thickness:0.2, transparent:true, opacity:0.35, depthWrite:false, side:THREE.DoubleSide });
const waterMat = new THREE.MeshPhysicalMaterial({ color:0x7EC3F0, roughness:0.12, transmission:0.45, thickness:1, transparent:true, opacity:0.82 });
const pipeShell = new THREE.MeshPhysicalMaterial({ color:0xA9D8F7, roughness:0.08, transmission:0.6, thickness:0.3, transparent:true, opacity:0.42, depthWrite:false });
const TREE = [0x2F6E73, 0xA9C3A6, 0xE7D6B2, 0x3D7D6B].map((c, i) => mat('tree' + i, c));

const hoverables = [];
const tip = (obj, title, text) => { obj.traverse(o => { if (o.isMesh) { o.userData.tip = { title, text }; hoverables.push(o); } }); return obj; };
function rbox(w, h, d, m, r = 0.12) { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); x.castShadow = x.receiveShadow = true; return x; }
const at = (o, x, y, z, p) => { o.position.set(x, y, z); p && p.add(o); return o; };
function cyl(rt, rb, h, m, seg = 24) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); c.castShadow = c.receiveShadow = true; return c; }
function rod(a, b, r, m) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const c = cyl(r, r, A.distanceTo(B), m, 10); c.position.copy(A).add(B).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return c; }
function tree(x, y, z, s, p, k = 0) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.7 * s, 2.6 * s, 7), TREE[k % 4]); c.castShadow = true; return at(c, x, y + 1.3 * s, z, p); }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function curveOf(pts) { return new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.04); }
function tube(pts, r, m) { const curve = curveOf(pts); const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(64, pts.length * 28), r, 14), m); mesh.castShadow = true; return { mesh, curve }; }
function pier(w, d, h, x, y, z, p) { const c = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * 0.36, h, 4), concrete2); c.rotation.set(Math.PI, Math.PI / 4, 0); c.castShadow = true; return at(c, x, y - h / 2, z, p); }
function slab(w, d, x, y, z, p, h = 1.6, pierH = 0) { const g = new THREE.Group(); g.add(at(rbox(w, h, d, concrete, 0.3), 0, -h / 2, 0)); if (pierH) pier(w, d, pierH, 0, -h, 0, g); return at(g, x, y, z, p); }

// moving-water texture for pipes
const flowTex = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#5DAEEA'; g.fillRect(0, 0, w, h); g.fillStyle = '#E8F6FF'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h); });
const hotTex = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#E4502F'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFC2AE'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h); });
const greyTex = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#8FA3B5'; g.fillRect(0, 0, w, h); g.fillStyle = '#D5DEE7'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h); });
const flows = [];
function pipe(pts, p, r = 0.5, kind = 'cold', speed = 1) {
  const shell = tube(pts, r, pipeShell); p.add(shell.mesh);
  const t = (kind === 'hot' ? hotTex : kind === 'grey' ? greyTex : flowTex).clone(); t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(shell.curve.getLength() / 2.2)), 1);
  p.add(new THREE.Mesh(new THREE.TubeGeometry(shell.curve, 240, r * 0.55, 10), new THREE.MeshBasicMaterial({ map:t, transparent:true, opacity:0.95 })));
  flows.push({ t, speed }); return shell;
}
const waterTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7EC3F0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; for (let i = 0; i < 46; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 22, y); g.stroke(); } });
waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
const glowTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,120,90,.95)'); gr.addColorStop(1, 'rgba(228,67,46,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const puffTex = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(236,243,250,.95)'); gr.addColorStop(.6, 'rgba(214,226,238,.5)'); gr.addColorStop(1, 'rgba(214,226,238,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const heatTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,150,90,.9)'); gr.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });

/* steam emitters: {x,y,z,spread,rise,k} in a parent */
const emitters = [];
function steamAt(parent, x, y, z, o = {}) {
  const e = { parent, x, y, z, spread:o.spread ?? 2, rise:o.rise ?? 10, size:o.size ?? 1, k:o.k ?? 1, chapter:o.chapter, sprites:[] };
  for (let i = 0; i < (o.n ?? 16); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:puffTex, transparent:true, depthWrite:false, opacity:0 })); s.userData = { life:Math.random(), dx:0, dz:0 }; parent.add(s); e.sprites.push(s); }
  emitters.push(e); return e;
}

const tagEl = h => { const d = document.createElement('div'); d.className = 'tag'; d.innerHTML = h; return new CSS2DObject(d); };

/* =========================================================
   ONE MODEL
   ========================================================= */
const world = new THREE.Group(); scene.add(world);
const FLOOR = 8.5;                       // exaggerated storey height
const BW = 38, BD = 22;                  // building footprint
const LV = { water:0, power:FLOOR, gpu:FLOOR * 2, cool:FLOOR * 3, roof:FLOOR * 4 };

/* ---------- ground plates (one connected diorama) ---------- */
slab(BW + 8, BD + 14, 0, 0, 2, world, 2.4, 26);                     // building plate
slab(40, 34, 48, -0.6, 4, world, 2, 16);                             // neighborhood plate (right)
slab(30, 24, -42, -0.4, 0, world, 2, 14);                            // power plate (left)
slab(26, 18, -76, -1.6, -4, world, 1.8, 10);                         // power plant island (far left)
// river along the front, falls off the edge on the right (like the reference board)
const river = new THREE.Mesh(new THREE.BoxGeometry(150, 0.3, 4.2), new THREE.MeshStandardMaterial({ map:waterTex, roughness:0.15, transparent:true, opacity:0.95 }));
waterTex.repeat.set(12, 1); at(river, -6, 0.12, 15.6, world); river.receiveShadow = true;
const fall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 22), new THREE.MeshBasicMaterial({ map:flowTex.clone(), transparent:true, opacity:0.55 }));
fall.material.map.wrapS = fall.material.map.wrapT = THREE.RepeatWrapping; fall.material.map.rotation = Math.PI / 2; fall.material.map.repeat.set(4, 1); fall.material.map.needsUpdate = true;
fall.rotation.y = Math.PI / 2; at(fall, 69, -11, 15.6, world);
tip(river, 'River', 'The building draws its water from here, and drains its used cooling water back downstream.');

/* ---------- THE BUILDING: five stacked levels, front cut away ---------- */
const bld = new THREE.Group(); world.add(bld);
for (const [k, y] of Object.entries(LV)) {
  if (k !== 'water') at(rbox(BW, 0.7, BD, concrete, 0.12), 0, y - 0.35, 0, bld);                // floor slab
  at(rbox(BW, k === 'roof' ? 0.01 : FLOOR - 0.7, 0.5, concrete3, 0.06), 0, y + (FLOOR - 0.7) / 2, -BD / 2 + 0.25, bld).visible = k !== 'roof'; // back wall
}
for (const y of Object.values(LV)) at(rbox(0.5, FLOOR - 0.7, BD, concrete3, 0.06), -BW / 2 + 0.25, y + (FLOOR - 0.7) / 2, 0, bld).visible = y < LV.roof; // left wall
for (const x of [-BW / 2 + 0.4, -6.3, 6.3, BW / 2 - 0.4]) for (let i = 0; i < 4; i++) at(rbox(0.6, FLOOR - 0.7, 0.6, concrete2, 0.06), x, LV.water + i * FLOOR + (FLOOR - 0.7) / 2, BD / 2 - 0.4, bld);
// exterior zig-zag stair with red railing (right side)
for (let f = 0; f < 4; f++) for (let i = 0; i < 12; i++) { const dir = f % 2 ? -1 : 1; at(rbox(2.6, 0.4, 0.72, concrete, 0.05), BW / 2 + 1.8, f * FLOOR + 0.2 + i * 0.7, dir * (5 - i * 0.84), bld); }
for (let f = 0; f < 4; f++) { const dir = f % 2 ? -1 : 1; bld.add(rod([BW / 2 + 3.1, f * FLOOR + 1.1, dir * 5], [BW / 2 + 3.1, f * FLOOR + 1.1 + 7.7, dir * -4.3], 0.07, red)); }

/* ----- L0  water: intake, treatment, storage, blowdown ----- */
const L0 = new THREE.Group(); at(L0, 0, LV.water, 0, bld);
const tanks = [];
for (const x of [-14, -9, -4]) {
  at(cyl(2, 2, 6, glassMat), x, 3.1, -4, L0);
  const w = at(cyl(1.85, 1.85, 4.6, waterMat), x, 2.4, -4, L0); tanks.push(w);
  at(cyl(2.1, 2.1, 0.3, steelGrey), x, 6.2, -4, L0); at(cyl(2.1, 2.1, 0.3, steelGrey), x, 0.15, -4, L0);
}
tip(L0.children[0].parent, 'Water treatment', 'Incoming water is filtered and dosed to stop scale and bacteria before it can be used for cooling.');
const storage = at(cyl(3.6, 3.6, 7, metal), 11, 3.6, -4, L0); at(cyl(3.7, 3.7, 0.4, red), 11, 7.2, -4, L0);
tip(storage, 'Water storage', 'A buffer tank so the cooling towers never run dry.');
for (const x of [2, 4.6]) { at(rbox(2, 1.4, 2.4, navy, 0.12), x, 0.7, 2, L0); at(cyl(0.6, 0.6, 1.2, steelGrey), x, 1.9, 2, L0); }
tip(L0.children[L0.children.length - 1], 'Pumps', 'Pumps push water up to the roof, four storeys above.');
const intake = pipe([[24, 0.6, 15.2], [20, 1.2, 12], [16, 1.6, 6], [8, 1.6, 4], [-4, 1.6, 1.2], [-14, 1.6, 0], [-14, 2.2, -1.8]], bld, 0.55, 'cold', 1.2);
tip(intake.mesh, 'Water intake', 'Fresh water drawn from the river or the town supply.');
const riser = pipe([[11, 7.4, -4], [11, 9, -1], [17.6, 9, 2], [17.6, LV.roof + 1.4, 2], [12, LV.roof + 1.4, 0]], bld, 0.5, 'cold', 1.4);
tip(riser.mesh, 'Make-up water riser', 'Replaces the water that evaporates in the cooling towers.');
const blow = pipe([[-16, LV.roof + 1.2, 6], [-17.4, LV.roof - 2, 8], [-17.4, 2, 9], [-14, 0.4, 13], [-10, 0.3, 15.4]], bld, 0.42, 'grey', 0.9);
tip(blow.mesh, 'Blowdown', 'As water evaporates, minerals concentrate. Some water is drained to the sewer or river and replaced.');

/* ----- L1  power distribution ----- */
const L1 = new THREE.Group(); at(L1, 0, LV.power, 0, bld);
const swg = new THREE.Group(); L1.add(swg);
for (let i = 0; i < 9; i++) { at(rbox(1.5, 3.4, 1.4, metal, 0.08), -16 + i * 1.6, 1.7, -7.6, swg); at(rbox(0.9, 0.5, 0.05, navy, 0.02), -16 + i * 1.6, 2.6, -6.88, swg); }
tip(swg, 'Switchgear', 'Breakers and switches route medium-voltage power through the building.');
const ups = new THREE.Group(); L1.add(ups);
for (const z of [-7.4, -3.4]) for (let i = 0; i < 8; i++) { at(rbox(1.3, 2.6, 1.2, navy, 0.08), 2 + i * 1.5, 1.3, z, ups); at(rbox(0.8, 0.1, 0.05, mat('ok', 0x7FD0FF), 0.02), 2 + i * 1.5, 2.2, z + 0.62, ups); }
tip(ups, 'UPS batteries', 'Batteries carry the load for the seconds it takes backup generators to start.');
const pdus = new THREE.Group(); L1.add(pdus);
for (const x of [-12, -6, 0]) at(rbox(2, 2.2, 1.6, white, 0.12), x, 1.1, 1.5, pdus);
tip(pdus, 'Transformers and PDUs', 'Step the voltage down again and split it into circuits for each row of racks.');
const busUp = [[-9, 2.3, 1.5], [-9, 6.5, 1.5], [-9, 8.9, -1]];
// busway riser (red) from L1 into L2
L1.add(rod(busUp[0], busUp[1], 0.28, red)); L1.add(rod(busUp[1], busUp[2], 0.28, red));

/* ----- L2  GPU hall (hot-aisle containment, liquid cooling) ----- */
const L2 = new THREE.Group(); at(L2, 0, LV.gpu, 0, bld);
const RACK_X = []; for (let x = -12.5; x <= 12.6; x += 1.45) RACK_X.push(x);
const ROWS = [{ z:-6.6, face:-1 }, { z:-2.4, face:1 }, { z:3.4, face:1 }];
const rackMat = mat('rack', 0x14275E, { r:0.45, m:0.2 });
const racks = new THREE.Group(); L2.add(racks);
for (const r of ROWS) for (const x of RACK_X) at(rbox(1.3, 4.2, 1.9, rackMat, 0.06), x, 2.1, r.z, racks);
tip(racks, 'GPU racks', 'AI servers that run the model. A rack of 72 of the newest AI chips draws about 120 kW, about the same as 100 US homes on average.');
const LED_PER = 9, leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.08, 0.04), new THREE.MeshBasicMaterial({ color:0xffffff, toneMapped:false }), ROWS.length * RACK_X.length * LED_PER);
{ let n = 0; const m4 = new THREE.Matrix4(); for (const r of ROWS) for (const x of RACK_X) for (let k = 0; k < LED_PER; k++) { m4.makeTranslation(x - 0.12, 0.5 + k * 0.42, r.z + r.face * 0.98); leds.setMatrixAt(n++, m4); } }
L2.add(leds);
// hot aisle containment between the two back rows
const contain = new THREE.Group(); L2.add(contain);
at(rbox(RACK_X.length * 1.45 + 0.4, 0.08, 2.4, glassMat, 0.02), 0, 4.3, -4.5, contain);
for (const x of [-13.5, 13.7]) at(rbox(0.08, 4.2, 2.4, glassMat, 0.02), x, 2.1, -4.5, contain);
tip(contain, 'Hot-aisle containment', 'Hot exhaust air is trapped between the rows so it cannot mix with the cold supply air.');
// coolant distribution units at the row ends
const cdus = new THREE.Group(); L2.add(cdus);
for (const z of [-6.6, -2.4, 3.4]) at(rbox(1.8, 3.4, 1.9, white, 0.12), 15.2, 1.7, z, cdus);
tip(cdus, 'Coolant distribution units', 'Pump liquid coolant to cold plates sitting directly on the chips, then send the heat to the facility water loop.');
// liquid manifolds over each row: cool supply (blue) and warm return (red)
for (const r of ROWS) { pipe([[15.2, 3.6, r.z + 0.35], [14, 4.8, r.z + 0.35], [-12.8, 4.8, r.z + 0.35]], L2, 0.2, 'cold', 1); pipe([[-12.8, 5.3, r.z - 0.35], [14, 5.3, r.z - 0.35], [15.2, 3.6, r.z - 0.35]], L2, 0.2, 'hot', 1); }
// overhead busway and network tray
for (const r of ROWS) { L2.add(rod([-13, 6, r.z + r.face * 0.6], [13.4, 6, r.z + r.face * 0.6], 0.16, red)); }
const tray = new THREE.Group(); L2.add(tray);
for (const r of ROWS) at(rbox(26, 0.16, 0.7, mat('tray', 0xF2C14E, { r:0.6 }), 0.03), 0, 6.6, r.z, tray);
tip(tray, 'Network', 'Fiber cables link thousands of GPUs so they can work on your question together.');
{ const p = new THREE.Group(); p.add(at(cyl(0.32, 0.36, 1.5, white), 0, 1.3, 0)); p.add(at(cyl(0.22, 0.22, 0.9, navyDark), 0, 0.45, 0)); p.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), mat('skin', 0xC58C62)), 0, 2.35, 0)); at(p, 2, 0, 6.2, L2); }

/* ----- L3  cooling plant: fan wall, chillers, heat exchanger ----- */
const L3 = new THREE.Group(); at(L3, 0, LV.cool, 0, bld);
const fans = [], fanWall = new THREE.Group(); L3.add(fanWall);
for (let i = 0; i < 5; i++) {
  const x = -14 + i * 5.4, y = 3.6, z = -8.6;
  at(rbox(5, 6.4, 2.4, metal, 0.18), x, y, z, fanWall);
  for (const dy of [-1.5, 1.5]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.14, 12, 40), mat('fanRing', 0x3A4660, { r:0.4 })); at(ring, x, y + dy, z + 1.22, fanWall);
    at(new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), mat('fanBack', 0x6E7891)), x, y + dy, z + 1.2, fanWall);
    const blades = new THREE.Group();
    for (let b = 0; b < 6; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.05), mat('blade', 0xD5DBE5, { r:0.4, m:0.2 })); bl.position.y = 0.53; bl.rotation.y = 0.5; const h = new THREE.Group(); h.rotation.z = b * Math.PI / 3; h.add(bl); blades.add(h); }
    at(blades, x, y + dy, z + 1.28, fanWall); fans.push(blades);
  }
}
tip(fanWall, 'Fan wall', 'Fans pull warm room air across coils of cold water, removing heat the liquid loop does not catch.');
const chillers = new THREE.Group(); L3.add(chillers);
for (const x of [-11, -3]) { at(rbox(6.4, 3.2, 3.6, white, 0.25), x, 1.6, 0.5, chillers); at(cyl(0.9, 0.9, 6.6, steelGrey), x, 3.8, 0.5, chillers).rotation.z = Math.PI / 2; at(rbox(1.4, 1.6, 1.4, navy, 0.1), x + 2.2, 4.3, 1.6, chillers); }
tip(chillers, 'Chillers', 'Cool the facility water further on hot days, when the towers alone are not enough.');
const hx = new THREE.Group(); at(hx, 9.5, 0, 0.5, L3);
for (let i = 0; i < 10; i++) at(rbox(5, 0.32, 4.6, i % 2 ? metal : white, 0.05), 0, 0.5 + i * 0.55, 0, hx);
for (const [x, z] of [[-2.6, -2.4], [2.6, -2.4], [-2.6, 2.4], [2.6, 2.4]]) at(rbox(0.32, 6.2, 0.32, red, 0.04), x, 3.1, z, hx);
at(rbox(5.6, 0.36, 5.2, red, 0.06), 0, 6.2, 0, hx);
tip(hx, 'Heat exchanger', 'Passes heat from the chip coolant loop to the facility water loop without mixing them.');
// return (hot) from CDUs up to the heat exchanger, supply (cold) back down
pipe([[15.2, LV.gpu - LV.cool + 3.6, -2.4], [16.4, LV.gpu - LV.cool + 5.5, -1], [16.4, 2.5, 0], [12.1, 2.5, 0.5]], L3, 0.42, 'hot', 1);
pipe([[12.1, 4.6, 1.6], [16.8, 4.6, 2.4], [16.8, LV.gpu - LV.cool + 4, 4.2], [15.2, LV.gpu - LV.cool + 3.6, 3.4]], L3, 0.42, 'cold', 1);
pipe([[9.5, 6.6, 0.5], [9.5, 8.6, -1], [2, 9.6, -2]], L3, 0.42, 'hot', 1.1);

/* ----- L4  roof: cooling towers under the steel arches ----- */
const L4 = new THREE.Group(); at(L4, 0, LV.roof, 0, bld);
const towers = new THREE.Group(); L4.add(towers);
const TOWER_X = [-12.6, -4.2, 4.2, 12.6];
for (const x of TOWER_X) {
  at(rbox(6.4, 4.4, 7, white, 0.3), x, 2.2, -1.5, towers);
  for (let k = 0; k < 6; k++) at(rbox(6.5, 0.12, 7.1, steelGrey, 0.02), x, 0.6 + k * 0.6, -1.5, towers);
  at(cyl(2.4, 2.8, 1.6, metal, 32), x, 5.2, -1.5, towers); at(new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.18, 10, 40), red), x, 6, -1.5, towers).rotation.x = Math.PI / 2;
  steamAt(L4, x, 6.2, -1.5, { spread:2.4, rise:14, size:1.4, n:14, chapter:'cool' });
}
tip(towers, 'Cooling towers', 'Warm water is sprayed down while fans pull air up. Some of it evaporates, carrying the heat away. This is where most on-site water is used.');
pipe([[12, 1.4, 0], [-12.6, 1.4, 2.4], [-12.6, 2.2, 2.2]], L4, 0.35, 'cold', 1);
// arches (front plane) with barrel canopy over the outer spans, as in the reference
const AX = [-19, -9.5, 0, 9.5, 19], AZ = [-10, 10], COL_H = 7.5;
const arches = new THREE.Group(); L4.add(arches);
for (let i = 0; i < 4; i++) {
  const xc = (AX[i] + AX[i + 1]) / 2, R = (AX[i + 1] - AX[i]) / 2;
  for (const z of AZ) {
    const arc = r => { const a = []; for (let k = 0; k <= 32; k++) { const th = Math.PI * k / 32; a.push([xc - Math.cos(th) * r, COL_H + Math.sin(th) * r, z]); } return a; };
    arches.add(tube(arc(R), 0.22, navy).mesh); arches.add(tube(arc(R - 0.9), 0.13, navy).mesh);
    for (let k = 2; k < 32; k += 3) { const a = Math.PI * k / 32, b = Math.PI * (k + 1.5) / 32; arches.add(rod([xc - Math.cos(a) * R, COL_H + Math.sin(a) * R, z], [xc - Math.cos(b) * (R - 0.9), COL_H + Math.sin(b) * (R - 0.9), z], 0.06, navy)); }
  }
  if (i === 0 || i === 3) { const can = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, AZ[1] - AZ[0], 40, 1, true, Math.PI / 2, Math.PI), canopyMat); can.rotation.x = Math.PI / 2; can.position.set(xc, COL_H, 0); can.castShadow = true; arches.add(can); }
}
for (const x of AX) for (const z of AZ) arches.add(rod([x, 0, z], [x, COL_H, z], 0.26, navy));
for (const z of AZ) arches.add(rod([AX[0], COL_H, z], [AX[4], COL_H, z], 0.13, navy));
for (const x of AX) arches.add(rod([x, COL_H, AZ[0]], [x, COL_H, AZ[1]], 0.13, navy));
// red railing on roof edge
for (let x = -18.6; x <= 18.7; x += 1.55) L4.add(rod([x, 0, 10.6], [x, 1.2, 10.6], 0.05, red));
L4.add(rod([-18.6, 1.2, 10.6], [18.6, 1.2, 10.6], 0.08, red));

/* ---------- power yard (left) and the power plant (far left) ---------- */
const yard = new THREE.Group(); at(yard, -42, -0.4, 0, world);
{ // lattice transmission tower
  const T = new THREE.Group(); const L = [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]];
  L.forEach(([x, z]) => T.add(rod([x, 0, z], [x * 0.25, 13, z * 0.25], 0.13, red)));
  for (let y = 2; y < 13; y += 2.4) { const s = 1 - y / 16; for (let k = 0; k < 4; k++) { const a = L[k], b = L[(k + 1) % 4]; T.add(rod([a[0] * s, y, a[1] * s], [b[0] * s, y + 1.3, b[1] * s], 0.06, red)); } }
  T.add(rod([-4, 11, 0], [4, 11, 0], 0.14, red)); T.add(rod([-3, 8.6, 0], [3, 8.6, 0], 0.12, red));
  at(T, -9, 0, -6, yard); tip(T, 'Transmission line', 'High-voltage power from the grid.');
}
const subst = new THREE.Group(); at(subst, 1, 0, -6, yard);
for (const [x, w] of [[-2, 3.2], [2.2, 2.6]]) { at(rbox(w, 3, 3, red, 0.25), x, 1.5, 0, subst); for (let k = -1; k <= 1; k++) at(rbox(0.12, 2.2, 3.2, redDark, 0.03), x + k * 0.7, 1.5, 0, subst); at(cyl(0.18, 0.18, 1.6, white), x, 3.8, 0, subst); }
tip(subst, 'Substation transformers', 'Step transmission voltage down to medium voltage for the campus.');
const gens = new THREE.Group(); at(gens, 0, 0, 5, yard);
for (const x of [-8, -3, 2, 7]) { at(rbox(4.2, 2.6, 2.6, mat('gen', 0xF08A3C, { r:0.6 }), 0.2), x, 1.3, 0, gens); at(cyl(0.22, 0.22, 2, steelGrey), x + 1.4, 3.4, 0.6, gens); }
tip(gens, 'Backup generators', 'Diesel generators start automatically if the grid fails.');
tree(-12, 0, 9, 1, yard, 2); tree(-13.2, 0, 7.6, 0.7, yard, 1); tree(12, 0, -9, 1, yard, 0);
const cable = tube([[-41, 2.8, -6], [-30, 2.6, -3], [-23, 1.2, 0], [-18.6, 1.2, 0], [-12, LV.power + 1, -6]], 0.3, red); world.add(cable.mesh);
const lineFromPlant = tube([[-76, 11, -4], [-66, 9.6, -5], [-55, 9.2, -6], [-51, 10.6, -6]], 0.12, navyDark); world.add(lineFromPlant.mesh);
const plant = new THREE.Group(); at(plant, -76, -1.6, -4, world);
{ const prof = []; for (let i = 0; i <= 20; i++) { const y = i / 20 * 14; prof.push(new THREE.Vector2(3.2 * Math.sqrt(1 + ((y - 9.5) / 6) ** 2), y)); }
  for (const x of [-5, 1.5]) { const ct = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), mat('plantTower', 0xE9E3D9)); ct.material.side = THREE.DoubleSide; ct.castShadow = true; at(ct, x, 0, 2, plant); steamAt(plant, x, 14, 2, { spread:3, rise:16, size:2, n:12, chapter:'cool' }); }
  at(rbox(8, 5, 5, concrete3, 0.2), 6, 2.5, -4, plant); at(cyl(0.6, 0.8, 12, steelGrey), 8.5, 6, -5, plant);
  tip(plant, 'Power plant', 'Thermal power plants also evaporate water to make electricity. This "off-site" water is often larger than what the data center uses itself.'); }

/* ---------- the neighborhood (right) ---------- */
const town = new THREE.Group(); at(town, 48, -0.6, 4, world);
const houseMat = [mat('h1', 0xF3E8D6), mat('h2', 0xEFE1CC)], roofMat = mat('roof', 0xCC4A30);
function house(x, z, s = 1, cut = false) {
  const h = new THREE.Group();
  if (!cut) h.add(at(rbox(3 * s, 2.2 * s, 2.6 * s, houseMat[Math.abs(Math.round(x + z)) % 2], 0.1), 0, 1.1 * s, 0));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2 * s, 2 * s, 3 * s, 3), roofMat); roof.rotation.z = Math.PI / 2; roof.scale.set(0.55, 1, 1); roof.castShadow = true;
  at(roof, 0, 2.2 * s + 0.5 * s, 0, h);
  if (!cut) h.add(at(rbox(0.6 * s, 1.1 * s, 0.1, navyDark, 0.03), 0.6 * s, 0.55 * s, 1.31 * s));
  return at(h, x, 0, z, town);
}
[[-14, -11], [-9.6, -12], [-5, -11.4], [-14.6, -5.6], [-10, -5], [0, -12], [4.6, -11.2], [9.2, -12], [13.6, -11], [9, -5.4], [13.8, -5]].forEach(([x, z]) => house(x, z));
// roads
at(rbox(36, 0.1, 2.2, road, 0.05), 0, 0.05, -8.4, town); at(rbox(2.2, 0.1, 22, road, 0.05), -2.6, 0.06, -2, town);
// the kitchen house (cutaway): where the answer lands
const kit = new THREE.Group(); at(kit, -10, 0, 6, town);
at(rbox(9, 0.3, 6.4, concrete3, 0.05), 0, 0.15, 0, kit);
at(rbox(9, 4.4, 0.3, warmWall, 0.05), 0, 2.5, -3.05, kit);
// left wall with a big window facing the data center
at(rbox(0.3, 1.4, 6.4, warmWall, 0.05), -4.35, 1.0, 0, kit); at(rbox(0.3, 0.7, 6.4, warmWall, 0.05), -4.35, 4.35, 0, kit);
for (const z of [-2.9, 0, 2.9]) at(rbox(0.3, 2.4, 0.5, warmWall, 0.04), -4.35, 2.9, z, kit);
const kitRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 9.4, 3, 1, false), roofMat); kitRoof.rotation.z = Math.PI / 2; kitRoof.scale.set(0.5, 1, 1); at(kitRoof, 0, 6.3, -0.6, kit); kitRoof.castShadow = true;
at(rbox(3.6, 0.16, 1.8, wood, 0.05), 0.6, 1.6, 0, kit);
for (const [x, z] of [[-1, -0.7], [2.2, -0.7], [-1, 0.7], [2.2, 0.7]]) at(cyl(0.07, 0.07, 1.5, wood, 8), x, 0.85, z, kit);
for (const x of [-1.8, 3]) { at(rbox(0.9, 0.14, 0.9, red, 0.04), x, 1, 0.3, kit); at(rbox(0.9, 1, 0.12, red, 0.04), x, 1.5, -0.1, kit); }
for (const x of [-3, -1.8]) { const pan = cyl(0.42, 0.42, 0.08, mat('pan', 0x2B2B33, { r:0.4, m:0.6 })); pan.rotation.x = Math.PI / 2; at(pan, x, 3.2, -2.86, kit); }
at(cyl(0.2, 0.17, 0.66, glassMat, 20), 1.6, 2.02, 0.2, kit); at(cyl(0.16, 0.16, 0.42, waterMat, 20), 1.6, 1.9, 0.2, kit);
for (let i = 0; i < 6; i++) kit.add(rod([-0.2, 1.7, 0], [-0.2 + Math.sin(i) * 0.4, 2.7 + (i % 2) * 0.25, Math.cos(i) * 0.25], 0.035, mat('leaf', 0x4E8C55)));
{ const shade = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.55, 24, 1, true), red); at(shade, 0.6, 3.6, 0, kit); kit.add(rod([0.6, 3.85, 0], [0.6, 4.7, 0], 0.03, navyDark)); at(new THREE.PointLight(0xFFC27A, 14, 10, 1.6), 0.6, 3.2, 0.3, kit); }
const plate = at(cyl(0.45, 0.4, 0.08, white, 24), 0.2, 1.72, 0.3, kit); plate.visible = false;
const omelet = at(cyl(0.34, 0.34, 0.1, mat('egg', 0xF6CF4E, { r:0.6 }), 20), 0.2, 1.8, 0.3, kit); omelet.visible = false;
at(rbox(4.2, 1.9, 1.3, white, 0.08), -1.6, 0.95, -2.3, kit); at(rbox(4.4, 0.18, 1.5, metal, 0.04), -1.6, 1.95, -2.3, kit);
at(rbox(1.5, 0.25, 0.9, steelGrey, 0.05), -2.4, 1.85, -2.2, kit);
kit.add(rod([-2.4, 2.0, -2.75], [-2.4, 2.9, -2.75], 0.07, steelGrey)); kit.add(rod([-2.4, 2.9, -2.75], [-2.4, 2.9, -2.3], 0.07, steelGrey));
const dripMat = new THREE.MeshStandardMaterial({ color:0xB79C72, roughness:0.2, transparent:true, opacity:0.9 });
const drips = [0, 0.5].map(o => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), dripMat); d.scale.y = 1.5; d.userData.o = o; at(d, -2.4, 2.8, -2.3, kit); return d; });
const faucetTag = tagEl('<b>drip… drip…</b>the tap barely runs'); faucetTag.position.set(-2.4, 3.7, -2.3); kit.add(faucetTag);
const neighbor = new THREE.Group();
neighbor.add(at(cyl(0.26, 0.3, 1.1, mat('shirt', 0x4C82D4)), 0, 1.15, 0)); neighbor.add(at(cyl(0.18, 0.18, 0.6, navyDark), 0, 0.3, 0));
neighbor.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat('skin2', 0xD9A27A)), 0, 1.95, 0));
neighbor.traverse(o => o.castShadow = true); kit.add(neighbor);
const walkPath = curveOf([[2.6, 0.3, 4.6], [1.8, 0.3, 2.6], [0, 0.3, 1.4], [-1.8, 0.3, -1.1]]);
tip(kit, 'A neighbor\u2019s kitchen', 'In Mansfield, Georgia, a family about 1,000 feet from a Meta data center says sediment filled their well and their taps ran dry.');
// distance marker from this kitchen to the building
const distLine = tube([[-12, 3.2, 0], [-30, 6, -2], [-45, 4, -4]], 0.05, mat('dist', 0xE4432E)); kit.add(distLine.mesh);
const distTag = tagEl('<b>≈ 1,000 ft</b>to the data center'); distTag.position.set(-28, 7, -2); kit.add(distTag);
// people out on the street
const walkers = [[-12, -8.4, 0.7], [-4, -8.4, 1.1], [6, -8.4, 0.9]].map(([x, z, sp], i) => { const w = neighbor.clone(); w.children[0].material = mat('shirt' + i, [0xE4502F, 0xA9C3A6, 0xF2C14E][i]); at(w, x, 0, z, town); w.userData = { x0:x, sp }; return w; });
// wells and the water tower
const wells = [];
for (const [x, z] of [[2, 2.6], [6, 4]]) {
  const w = new THREE.Group(); at(w, x, 0, z, town);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.22, 10, 24), concrete2); ring.rotation.x = Math.PI / 2; at(ring, 0, 0.6, 0, w); at(cyl(0.8, 0.8, 0.6, concrete2), 0, 0.3, 0, w);
  wells.push(at(cyl(0.62, 0.62, 0.05, waterMat), 0, 0.58, 0, w));
  w.add(rod([-0.8, 0.6, 0], [-0.8, 2.2, 0], 0.07, wood)); w.add(rod([0.8, 0.6, 0], [0.8, 2.2, 0], 0.07, wood)); w.add(rod([-0.9, 2.2, 0], [0.9, 2.2, 0], 0.08, wood));
  tip(w, 'A neighbor’s well', 'In Newton County, Georgia, a family 1,000 ft from a Meta data center says their well filled with sediment after construction began.');
}
{ const wt = new THREE.Group(); at(wt, 15, 0, 3, town);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wt.add(rod([x, 0, z], [x * 0.7, 6, z * 0.7], 0.11, navy));
  at(cyl(1.9, 1.9, 2.6, mat('tank', 0x9CC9EE, { r:0.5 })), 0, 7.2, 0, wt); at(new THREE.Mesh(new THREE.ConeGeometry(2, 1, 20), navy), 0, 9, 0, wt);
  tip(wt, 'Town water tower', 'The Dalles, Oregon plans to raise water rates 99% by 2036 as demand grows.'); }
// town pipe feeding the data center
pipe([[15, 6, 3], [10, 1, 7], [-8, 1, 9], [-28, 1.4, 5], [-31, 1.6, 2]], town, 0.36, 'cold', 0.8);
// share-of-town-water bars (12% -> 33%) in the plaza
const bar12 = at(rbox(1.8, 1, 1.8, red, 0.08), 8.4, 0.5, -1, town), bar33 = at(rbox(1.8, 1, 1.8, red, 0.08), 11.2, 0.5, -1, town);
tip(bar12, '2012: 12%', 'Share of The Dalles’ water used by Google.'); tip(bar33, '2024: about 33%', 'Share of The Dalles’ water used by Google.');
const lab12 = tagEl('<b>12%</b>2012'), lab33 = tagEl('<b>33%</b>2024'); bar12.add(lab12); bar33.add(lab33);
[[-17, 2, 0], [-17.6, -1, 1], [17.6, 8, 2], [17, 10.4, 0], [-16, 10, 3], [4, 10.5, 1]].forEach(([x, z, k]) => tree(x, 0, z, 0.9, town, k));
// pool counter: 1,530 tiles on the plate between building and town
const POOLS = 1530, pc = 51;
const pools = new THREE.InstancedMesh(new RoundedBoxGeometry(0.2, 0.14, 0.13, 1, 0.03), new THREE.MeshStandardMaterial({ color:0x4FA3E3, roughness:0.35 }), POOLS);
{ const m4 = new THREE.Matrix4(); for (let i = 0; i < POOLS; i++) { const c = i % pc, r = Math.floor(i / pc); m4.makeTranslation(23 + c * 0.2, 0.09, 6.5 + r * 0.25); pools.setMatrixAt(i, m4); } }
pools.count = 0; pools.castShadow = true; world.add(pools);
tip(pools, '1,530 Olympic pools', 'Water used in 2024 by one Google data center in Council Bluffs, Iowa. One tile is one pool.');
// trees around the building plate
[[-22, 14, 2], [-23.4, 12.6, 1], [23, -12, 0], [-22, -13, 3], [21.6, 12.8, 0]].forEach(([x, z, k]) => tree(x, 0, z, 1, world, k));

/* ---------- the question, floating above it all ---------- */
const ask = new THREE.Group(); at(ask, 0, LV.roof + 28, 4, world);
const bubble = rbox(17, 2.8, 1.2, white, 0.6); ask.add(bubble);
const bCanvas = document.createElement('canvas'); bCanvas.width = 1700; bCanvas.height = 280;
const bTex = new THREE.CanvasTexture(bCanvas); bTex.colorSpace = THREE.SRGBColorSpace; bTex.anisotropy = 8;
function drawBubble(text, sub) {
  const g = bCanvas.getContext('2d'); g.clearRect(0, 0, 1700, 280);
  if (typing()) { bTex.needsUpdate = true; return; }   // the real <input> sits on top while typing
  if (!text) { g.font = '500 84px "Plus Jakarta Sans", sans-serif'; g.fillStyle = '#9AA9C8'; g.textBaseline = 'middle'; g.fillText('Type your question here…', 70, 140, 1330); bTex.needsUpdate = true; return; }
  let fs = 84; g.font = `500 ${fs}px "Plus Jakarta Sans", sans-serif`; while (fs > 46 && g.measureText(text).width > 1330) { fs -= 4; g.font = `500 ${fs}px "Plus Jakarta Sans", sans-serif`; }
  g.fillStyle = '#14275E'; g.textBaseline = 'middle'; g.fillText(text, 70, sub ? 100 : 140, 1330);
  if (sub) { g.fillStyle = '#E4432E'; g.font = '800 70px "Plus Jakarta Sans", sans-serif'; g.fillText(sub, 70, 205); }
  bTex.needsUpdate = true;
}
const bFace = new THREE.Mesh(new THREE.PlaneGeometry(17, 2.8), new THREE.MeshBasicMaterial({ map:bTex, transparent:true })); bFace.position.z = 0.61; ask.add(bFace);
at(rbox(2.2, 1.7, 0.4, red, 0.35), 7, 0, 0.6, ask);
const arrow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ transparent:true, map:canvasTex(128, 128, g => { g.strokeStyle = '#fff'; g.lineWidth = 14; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(24, 64); g.lineTo(100, 64); g.moveTo(70, 34); g.lineTo(100, 64); g.lineTo(70, 94); g.stroke(); }) }));
at(arrow, 7, 0, 0.82, ask);
tip(bubble, 'Your question', 'Everything below happens in the few seconds before your answer appears.');
const GLYPHS = {
  knot: g => { g.strokeStyle = '#fff'; g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 3); g.beginPath(); g.ellipse(0, -14, 14, 28, 0, 0, 7); g.stroke(); g.restore(); } },
  spark: g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 14); g.quadraticCurveTo(70, 58, 114, 64); g.quadraticCurveTo(70, 70, 64, 114); g.quadraticCurveTo(58, 70, 14, 64); g.quadraticCurveTo(58, 58, 64, 14); g.fill(); },
  ai: g => { g.fillStyle = '#14275E'; g.font = '800 62px "Plus Jakarta Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AI', 64, 68); },
  loop: g => { g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.moveTo(64, 64); g.bezierCurveTo(44, 30, 14, 40, 18, 64); g.bezierCurveTo(14, 88, 44, 98, 64, 64); g.bezierCurveTo(84, 30, 114, 40, 110, 64); g.bezierCurveTo(114, 88, 84, 98, 64, 64); g.stroke(); },
  hblock: g => { g.fillStyle = '#fff'; g.fillRect(28, 24, 22, 80); g.fillRect(78, 24, 22, 80); g.fillRect(46, 54, 36, 20); },
  sail: g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(62, 18); g.lineTo(62, 92); g.lineTo(24, 92); g.fill(); g.beginPath(); g.moveTo(70, 34); g.lineTo(100, 92); g.lineTo(70, 92); g.fill(); g.fillRect(20, 98, 88, 10); },
  aster: g => { g.strokeStyle = '#14275E'; g.lineWidth = 10; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -44); g.lineTo(0, 44); g.stroke(); g.restore(); } },
  cube: g => { g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineJoin = 'round'; g.beginPath(); g.moveTo(64, 18); g.lineTo(106, 40); g.lineTo(106, 88); g.lineTo(64, 110); g.lineTo(22, 88); g.lineTo(22, 40); g.closePath(); g.moveTo(22, 40); g.lineTo(64, 62); g.lineTo(106, 40); g.moveTo(64, 62); g.lineTo(64, 110); g.stroke(); },
  slash: g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(40, 104); g.lineTo(62, 24); g.lineTo(80, 24); g.lineTo(58, 104); g.fill(); g.beginPath(); g.moveTo(70, 104); g.lineTo(92, 24); g.lineTo(110, 24); g.lineTo(88, 104); g.fill(); },
  dots: g => { g.fillStyle = '#14275E'; [[42, 42], [86, 42], [42, 86], [86, 86]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); }); },
  waves: g => { g.strokeStyle = '#fff'; g.lineWidth = 10; g.lineCap = 'round'; [48, 82].forEach(y => { g.beginPath(); g.moveTo(18, y); for (let x = 18; x <= 110; x += 2) g.lineTo(x, y + Math.sin((x - 18) / 15) * 8); g.stroke(); }); },
};
const tileCol = { n:0x24467F, b:0x6FA8DF, l:0x9DCDF2 };
const glyphCol = { n:'#FFFFFF', b:'#FFFFFF', l:'#24467F' };
const tiles = [];
// [glyph or null, colour, x, y, z, size]  back layer (z ≈ -2) is blank tiles that give the stack depth
[[null,'b',-11.2,-0.6,-2.2,3.8],[null,'n',-0.4,2.2,-2.0,3.0],[null,'l',8.6,2.6,-2.1,3.0],[null,'n',3.2,1.8,-2.3,3.0],
 [null,'n',-5.4,-1.9,-2.1,3.4],[null,'b',5.4,-2.0,-2.2,3.2],[null,'n',11.2,-1.4,-2.0,3.2],[null,'l',-8.8,-3.6,-2.3,3.0],
 ['knot','n',-6.0,3.2,-0.9,3.9],['spark','l',-2.4,2.8,-0.6,3.2],['ai','n',1.3,3.1,-1.0,3.6],['loop','l',5.0,3.0,-0.7,3.4],
 ['sail','n',-9.6,1.0,-0.5,3.6],['hblock','n',10.0,0.8,-0.5,3.5],
 ['aster','l',-7.2,-3.2,-0.8,3.6],['cube','n',-3.5,-3.5,-0.5,3.8],['slash','l',0.2,-3.1,-0.9,3.3],['dots','n',3.8,-3.4,-0.6,3.6],['waves','l',7.6,-3.1,-0.8,3.6]]
 .forEach(([gl, c, x, y, z, s], i) => {
  const t = new THREE.Group(); t.add(rbox(s, s, 1.0, mat('tile' + c, tileCol[c], { r:0.6 }), 0.5));
  if (gl) { const f = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.6, s * 0.6), new THREE.MeshBasicMaterial({ transparent:true,
    map:canvasTex(128, 128, g => { GLYPHS[gl](g); g.globalCompositeOperation = 'source-in'; g.fillStyle = glyphCol[c]; g.fillRect(0, 0, 128, 128); }) })); f.position.z = 0.51; t.add(f); }
  t.rotation.set(0.05 * Math.sin(i * 1.7), 0.08 * Math.cos(i * 2.3), 0.025 * Math.sin(i * 3.1)); at(t, x, y, z, ask); tiles.push({ t, base:new THREE.Vector3(x, y, z), i, rot:t.rotation.clone() });
});

/* ---------- the globe (world chapter) ---------- */
const globe = new THREE.Group(); at(globe, 0, -92, 0, scene);
const GR = 58, globeMat = new THREE.MeshStandardMaterial({ color:0xBFDDF5, roughness:0.82, fog:false });
globe.add(new THREE.Mesh(new THREE.SphereGeometry(GR, 96, 64), globeMat));
// real places. Named AI sites (the biggest ones are in the left card); hubs = cities with many large data centers
const SITES = [
  [-90.03, 35.06, 'xAI Colossus', 'Memphis, Tennessee'],
  [-86.51, 41.70, 'Amazon Project Rainier', 'New Carlisle, Indiana'],
  [-99.75, 32.50, 'OpenAI Stargate', 'Abilene, Texas'],
  [-84.39, 33.75, 'Microsoft Fairwater', 'Atlanta, Georgia'],
  [-87.92, 42.70, 'Microsoft Fairwater', 'Mount Pleasant, Wisconsin (planned 2028)', true],
  [-82.81, 40.08, 'Meta Prometheus', 'New Albany, Ohio'],
  [-91.68, 32.43, 'Meta Hyperion', 'Richland Parish, Louisiana (being built)', true],
  [-121.18, 45.60, 'Google data center', 'The Dalles, Oregon (the town in this story)'],
  [-95.86, 41.26, 'Google data center', 'Council Bluffs, Iowa'],
];
const HUBS = [[-77.49, 39.04, 'Northern Virginia'], [-96.8, 32.78, 'Dallas'], [-112.07, 33.45, 'Phoenix'], [-121.92, 37.37, 'Silicon Valley'],
  [-6.26, 53.35, 'Dublin'], [-0.13, 51.51, 'London'], [8.68, 50.11, 'Frankfurt'], [4.9, 52.37, 'Amsterdam'], [103.82, 1.35, 'Singapore'],
  [139.69, 35.68, 'Tokyo'], [116.4, 39.9, 'Beijing'], [72.88, 19.08, 'Mumbai'], [-46.63, -23.55, 'São Paulo'], [151.21, -33.87, 'Sydney'], [28.05, -26.2, 'Johannesburg']];
const ll2v = (lon, lat, r = GR) => { const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180; return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); };
const dotMat = new THREE.MeshBasicMaterial({ color:0xF0642F, toneMapped:false, fog:false }), hubMat = new THREE.MeshBasicMaterial({ color:0xF59A72, toneMapped:false, fog:false }), hitMat = new THREE.MeshBasicMaterial({ visible:false });
const hubSprites = [];
function pin(lon, lat, r, m, ring, title, text, glow) {
  const n = ll2v(lon, lat, 1), g = new THREE.Group(); g.position.copy(n.clone().multiplyScalar(GR + 0.15)); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); globe.add(g);
  g.add(new THREE.Mesh(ring ? new THREE.RingGeometry(r * 0.55, r, 32) : new THREE.CircleGeometry(r, 32), m));
  tip(g.add(new THREE.Mesh(new THREE.SphereGeometry(r + 1.4, 8, 6), hitMat)) && g.children[1], title, text);
  if (glow) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex, transparent:true, depthWrite:false, opacity:0.55 })); sp.position.copy(n.clone().multiplyScalar(GR + 0.9)); sp.userData.s = glow; globe.add(sp); hubSprites.push(sp); }
}
SITES.forEach(([lo, la, name, place, planned]) => pin(lo, la, 0.95, dotMat, planned, name, place, planned ? 0 : 0.6));
HUBS.forEach(([lo, la, city]) => pin(lo, la, 0.62, hubMat, false, city, 'A data center hub: many large data centers in this area.', 0));

// paper-cut ocean: lighter layers near the coast, deeper blue far out, each layer casting a soft shadow on the one below
const OCEAN = ['#D6E7FA', '#BBD5F4', '#9DC1EC', '#80ACE3', '#6898D9', '#5586CE', '#4676C2', '#3B68B4'];
(async () => { try {
  const [topo, d3] = await Promise.all([fetch('./land-110m.json').then(r => r.json()), import('https://cdn.jsdelivr.net/npm/d3-geo@3.1.0/+esm')]);
  const { feature } = await import('https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm');
  const land = feature(topo, topo.objects.land);
  const W = 2048, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), path = d3.geoPath(d3.geoEquirectangular().fitSize([W, H], { type:'Sphere' }), g);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.beginPath(); path(land); g.fillStyle = '#fff'; g.fill();
  const mask = g.getImageData(0, 0, W, H).data, D = new Float32Array(W * H), BIG = 1e9;
  for (let i = 0; i < W * H; i++) D[i] = mask[i * 4] > 127 ? 0 : BIG;
  // two-pass distance to the nearest coast (in pixels; east-west steps shrink toward the poles)
  const cx = new Float32Array(H); for (let y = 0; y < H; y++) cx[y] = Math.max(0.15, Math.cos((y / H - 0.5) * Math.PI));
  for (let rep = 0; rep < 2; rep++) {
  for (let y = 0; y < H; y++) { const a = cx[y], dg = Math.hypot(a, 1); for (let x = 0; x < W; x++) { const i = y * W + x; let v = D[i];
    if (x > 0) v = Math.min(v, D[i - 1] + a); else v = Math.min(v, D[i + W - 1] + a);
    if (y > 0) { v = Math.min(v, D[i - W] + 1); if (x > 0) v = Math.min(v, D[i - W - 1] + dg); if (x < W - 1) v = Math.min(v, D[i - W + 1] + dg); }
    D[i] = v; } }
  for (let y = H - 1; y >= 0; y--) { const a = cx[y], dg = Math.hypot(a, 1); for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let v = D[i];
    if (x < W - 1) v = Math.min(v, D[i + 1] + a); else v = Math.min(v, D[i - W + 1] + a);
    if (y < H - 1) { v = Math.min(v, D[i + W] + 1); if (x < W - 1) v = Math.min(v, D[i + W + 1] + dg); if (x > 0) v = Math.min(v, D[i + W - 1] + dg); }
    D[i] = v; } }
  }
  // soften the distance field so far-out layers curve like paper instead of turning into octagons (wraps around the date line)
  const tmp = new Float32Array(W * H), R = 14;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < H; y++) { let s = 0; const row = y * W; for (let k = -R; k <= R; k++) s += Math.min(D[row + ((k + W) % W)], 400);
      for (let x = 0; x < W; x++) { tmp[row + x] = s / (2 * R + 1); s += Math.min(D[row + (x + R + 1) % W], 400) - Math.min(D[row + (x - R + W) % W], 400); } }
    for (let x = 0; x < W; x++) { let s = 0; for (let k = -R; k <= R; k++) s += tmp[Math.min(H - 1, Math.max(0, k)) * W + x];
      for (let y = 0; y < H; y++) { const i = y * W + x; D[i] = mask[i * 4] > 127 ? 0 : Math.max(0.5, s / (2 * R + 1)); s += tmp[Math.min(H - 1, y + R + 1) * W + x] - tmp[Math.max(0, y - R) * W + x]; } } }
  const pal = OCEAN.map(h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16))), STEP = 22;
  const img = g.createImageData(W, H), px = img.data, bump = g.createImageData(W, H), bp = bump.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = i * 4;
    const wob = Math.sin(x * 0.009 + Math.sin(y * 0.013) * 2.2) * 7 + Math.sin(y * 0.019 + x * 0.004) * 5 + Math.sin((x + y) * 0.031) * 2;
    const grain = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1) * 5;
    if (D[i] === 0) { px[o] = 246 + grain * 0.4; px[o + 1] = 240 + grain * 0.4; px[o + 2] = 228 + grain * 0.4; bp[o] = bp[o + 1] = bp[o + 2] = 255; }
    else { const dd = Math.max(0.01, D[i] + wob + 3), k = Math.min(pal.length - 1, Math.floor(dd / STEP)), f = k === pal.length - 1 ? 1 : (dd % STEP) / STEP;
      const sh = 1 - 0.22 * Math.exp(-f * 6);                          // shadow just under the layer above
      for (let c = 0; c < 3; c++) px[o + c] = pal[k][c] * sh + grain * 0.3;
      bp[o] = bp[o + 1] = bp[o + 2] = 215 - k * 22; }
    px[o + 3] = bp[o + 3] = 255; }
  g.putImageData(img, 0, 0); g.beginPath(); path(land); g.strokeStyle = 'rgba(150,130,105,.35)'; g.lineWidth = 1.5; g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const bc = document.createElement('canvas'); bc.width = W; bc.height = H; bc.getContext('2d').putImageData(bump, 0, 0);
  globeMat.map = tex; globeMat.bumpMap = new THREE.CanvasTexture(bc); globeMat.bumpScale = 2.2;
  globeMat.color.set(0xE2E2E2); globeMat.needsUpdate = true;
} catch (e) { console.warn(e); } })();

// drag the globe to turn it (mouse or pen); it drifts slowly on its own and keeps a little spin after you let go
const spin = { x:0, y:0, vx:0, vy:0, drag:false, lx:0, ly:0 };
canvas.addEventListener('pointerdown', e => { if (!globe.visible || e.pointerType === 'touch') return; spin.drag = true; spin.lx = e.clientX; spin.ly = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
canvas.addEventListener('pointermove', e => { if (!spin.drag) return; const dx = e.clientX - spin.lx, dy = e.clientY - spin.ly; spin.lx = e.clientX; spin.ly = e.clientY;
  spin.vy = dx * 0.006; spin.vx = dy * 0.004; spin.y += spin.vy; spin.x = Math.max(-0.6, Math.min(0.6, spin.x + spin.vx)); });
addEventListener('pointerup', () => { if (spin.drag) { spin.drag = false; canvas.style.cursor = ''; } });
globe.visible = false;

/* ---------- scene tags, like the reference board ---------- */
/* ---------- one group per storey, so the building can assemble and explode ---------- */
const levelGroups = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); bld.add(g); return g; });
[...bld.children].forEach(o => { if (levelGroups.includes(o)) return; if (o.position.y === 0 && o.isMesh && o.geometry.type === 'TubeGeometry') return;
  const k = Math.max(0, Math.min(4, Math.floor((o.position.y + 0.4) / FLOOR))); levelGroups[k].add(o); });
const introT0 = performance.now();

/* ---------- a pile of 3D bottles on the riverbank (water chapter) ---------- */
const bottleGeo = new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.25, 0.05], [0.25, 0.82], [0.19, 0.98], [0.09, 1.1], [0.09, 1.26], [0, 1.26]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
const bottleMat = new THREE.MeshPhysicalMaterial({ color:0x8FCBF2, roughness:0.08, transmission:0.35, thickness:0.4, transparent:true, opacity:0.9 });
const BOT = [];
for (let l = 0; l < 4; l++) for (let r = 0; r < 4 - l; r++) for (let x = 0; x < 24 - 2 * l; x++) BOT.push([7.4 + x * 0.54 + l * 0.27, l * 1.24, 11.35 + r * 0.54 + l * 0.27]);
const bottles = new THREE.InstancedMesh(bottleGeo, bottleMat, BOT.length); bottles.castShadow = true; world.add(bottles);
const bRand = BOT.map(() => [Math.random() * 6 - 3, Math.random() * 6.28, 14 + Math.random() * 10]);
tip(bottles, 'A day of water, in bottles', `${BOT.length} bottles here stand for the 21 million 500 mL bottles one big data center uses in a day. Each one = about ${Math.round(21e6 / BOT.length / 1000)},000 real bottles.`);
const pileTag = tagEl(`<b>1 bottle</b>= ${Math.round(21e6 / BOT.length / 1000)},000 real bottles`); pileTag.position.set(13.8, 6.4, 12.4); world.add(pileTag);
const easeBounce = t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
const easeBack = t => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/* ---------- small life: generator exhaust, power-plant line pulses ---------- */
for (const x of [-8, -3, 2, 7]) steamAt(gens, x + 1.4, 4.4, 0.6, { spread:0.6, rise:5, size:0.35, n:5, k:0.45 });
const plantPulses = [0, 0.5].map(o => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color:0xFF7A5C, toneMapped:false })); m.userData.o = o; world.add(m); return m; });
const ledX = []; for (const r of ROWS) for (const x of RACK_X) for (let k = 0; k < LED_PER; k++) ledX.push(x);
const mouseLag = new THREE.Vector2();

const TAGS = [
  [ask, [0, 4.6, 0], 'Scene 1:', 'Your question', ['ov', 'epi', 'epi']],
  [yard, [0, 15, -6], 'Scene 2:', 'Grid and backup power', ['ov', 'epi', 'power']],
  [L1, [-19, 5.6, 8], 'Scene 3:', 'Power distribution', ['ov', 'epi', 'power']],
  [L2, [-19, 5.6, 8], 'Scene 4:', 'GPU hall', ['ov', 'epi', 'heat']],
  [L3, [-19, 5.6, 8], 'Scene 5:', 'Cooling plant', ['ov', 'epi', 'cool']],
  [L4, [0, 13, 0], 'Scene 6:', 'Cooling towers', ['ov', 'epi', 'cool']],
  [L0, [-19, 5.6, 8], 'Scene 7:', 'Water in, water out', ['ov', 'epi', 'water']],
  [plant, [0, 18, 0], 'Scene 8:', 'Power plant', ['ov', 'epi', 'epi']],
  [town, [0, 11, -8], 'Scene 9:', 'The town next door', ['ov', 'epi', 'town']],
  [kit, [0, 8.6, 0], 'Scene 10:', 'A neighbor\u2019s kitchen', ['tap', 'answer']],
];
const tagObjs = TAGS.map(([p, pos, a, b, show]) => { const d = document.createElement('div'); d.className = 'tag'; d.innerHTML = `<b>${a}</b>${b}`; const o = new CSS2DObject(d); o.position.set(...pos); p.add(o); return { d, show }; });

/* ---------- the question's journey: red signal, power pulses, heat ---------- */
const sigCurve = curveOf([[0, LV.roof + 26.6, 4.4], [-2, LV.roof + 15, 9], [-6, LV.roof + 6, 12], [-6, LV.gpu + 6.4, 9.5], [-5.6, LV.gpu + 3, 4.6]]);
const signal = new THREE.Mesh(new THREE.TubeGeometry(sigCurve, 120, 0.08, 8), new THREE.MeshBasicMaterial({ color:0xFF5A40, toneMapped:false, transparent:true, opacity:0 })); world.add(signal);
const pulseMat = new THREE.MeshBasicMaterial({ color:0xFF7A5C, toneMapped:false });
const sigPulses = [0, 0.33, 0.66].map(o => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), pulseMat); m.userData.o = o; world.add(m); return m; });
const sigGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex, transparent:true, depthWrite:false })); world.add(sigGlow);
const powerPulses = Array.from({ length:7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), pulseMat); m.userData.o = i / 7; world.add(m); return m; });
const heat = Array.from({ length:70 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:heatTex, transparent:true, depthWrite:false, opacity:0 })); s.userData = { life:Math.random(), x:-12 + Math.random() * 25, z:-4.5 + (Math.random() - 0.5) * 1.6 }; L2.add(s); return s; });

/* =========================================================
   Camera path through the one model
   ========================================================= */
const KEYS = [
  { p:0.00, id:'hero',  pos:[0, 62.6, 41],   look:[0, 61.3, 4] },
  { p:0.13, id:'ov',    pos:[10, 59, 182],   look:[-12, 23, 0], off:0.08 },
  { p:0.25, id:'power', pos:[-10, 30, 78],   look:[-26, 8, -2] },
  { p:0.36, id:'heat',  pos:[12, 27, 50],    look:[4, 19.4, -3] },
  { p:0.47, id:'cool',  pos:[16, 44, 48],    look:[2, 31, -2] },
  { p:0.59, id:'water', pos:[34, 26, 66],    look:[16, 2, 6] },
  { p:0.69, id:'town',  pos:[70, 28, 68],    look:[56, 1, 4] },
  { p:0.745, id:'tap',  pos:[47, 9, 22],     look:[37.5, 2.2, 7] },
  { p:0.83, id:'world', pos:[0, 14, 258],    look:[0, -72, 0], off:0 },
  { p:0.95, id:'answer',pos:[46, 13, 40],    look:[34, 2.6, 9] },
  { p:1.00, id:'answer',pos:[46, 13, 40],    look:[34, 2.6, 9] },
  { p:1.08, id:'epi',   pos:[2, 58, 196],   look:[-24, 16, 0] },
  { p:1.20, id:'epi',   pos:[2, 58, 196],   look:[-24, 16, 0] },
];
const V = a => new THREE.Vector3(...a), smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
function camAt(p) {
  let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const A = KEYS[i], B = KEYS[i + 1]; let t = (p - A.p) / (B.p - A.p); t = smooth(Math.min(1, Math.max(0, (t - 0.22) / 0.56)));
  // arc upward between close-ups so the move reads as zoom out, then zoom in
  const pos = V(A.pos).lerp(V(B.pos), t), dist = V(A.pos).distanceTo(V(B.pos));
  if (![A.id, B.id].some(k => k === 'world')) pos.add(new THREE.Vector3(0, Math.sin(t * Math.PI) * dist * 0.18, Math.sin(t * Math.PI) * dist * 0.35));
  const off = (A.off ?? 0.15) + ((B.off ?? 0.15) - (A.off ?? 0.15)) * t;   // how far the model slides right of the left panel (share of screen width)
  return { pos, look:V(A.look).lerp(V(B.look), t), id:t < 0.5 ? A.id : B.id, t, off };
}
const bump = (p, a, b, f = 0.04) => Math.min(1, Math.max(0, (p - a + f) / f), Math.max(0, (b + f - p) / f));
let progress = 0, target = 0;
const STORY = 0.88;   // the story ends at 88% of the scroll; the rest is the epilogue

/* =========================================================
   UI wiring
   ========================================================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = (n, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits:d, minimumFractionDigits:d });
const whTxt = wh => wh >= 10 ? fmt(wh) : String(wh), mlTxt = ml => ml >= 1000 ? fmt(ml / 1000, 1) + ' L' : (ml < 1 ? ml.toFixed(1) : fmt(ml)) + ' mL';
function ask_() { if (state.asked) return; useTyped(); state.asked = true; askIn.blur(); askForm.classList.remove('on'); drawBubble(Q[state.q].prompt, Q[state.q].partial + '…'); }
function typing() { return !state.asked && progress < 0.06; }
const askForm = document.getElementById('askForm'), askIn = document.getElementById('askIn');
function useTyped() {
  const t = askIn.value.trim(); state.blank = !t;
  if (!t) { Object.keys(Q).forEach(key => Object.assign(Q[key], ORIG[key])); state.custom = true; Object.assign(Q.text, CUSTOM.text, { prompt:'' }); setQuestion('text'); return; }   // nothing typed: keep the box empty, no made-up question
  const k = kindOf(t), preset = Object.keys(ORIG).find(key => ORIG[key].prompt.replace(/\.$/, '') === t.replace(/\.$/, ''));
  Object.keys(Q).forEach(key => Object.assign(Q[key], ORIG[key]));
  if (preset) { state.custom = false; setQuestion(preset); return; }
  state.custom = true; Object.assign(Q[k], CUSTOM[k], { prompt:t }); setQuestion(k);
}
const KIND_TXT = { text:ic('text') + ' We will count this as one text answer.', image:ic('image') + ' We will count this as one AI image.', video:ic('video') + ' We will count this as one 5-second AI video.' };
askIn.addEventListener('input', () => { const t = askIn.value.trim(); $('#kindHint').innerHTML = t ? KIND_TXT[kindOf(t)] + ' Press Enter to send.' : 'Type any question, then press Enter.';
  $$('.chip').forEach(c => c.classList.toggle('on', ORIG[c.dataset.q].prompt === t)); });
askIn.addEventListener('focus', () => askForm.classList.add('focus')); askIn.addEventListener('blur', () => askForm.classList.remove('focus'));
askForm.addEventListener('submit', e => { e.preventDefault(); if (!askIn.value.trim()) { askIn.focus(); return; } ask_(); setTimeout(() => scrollToP(0.13), reduceMotion ? 0 : 1100); });
const _c = [new THREE.Vector3(), new THREE.Vector3()];
function placeAskInput() {
  if (!typing()) { askForm.classList.remove('on'); return; }
  bFace.updateWorldMatrix(true, false);
  _c[0].set(-8.5, 1.4, 0).applyMatrix4(bFace.matrixWorld).project(camera); _c[1].set(8.5, -1.4, 0).applyMatrix4(bFace.matrixWorld).project(camera);
  const x0 = (_c[0].x + 1) / 2 * innerWidth, y0 = (1 - _c[0].y) / 2 * innerHeight, x1 = (_c[1].x + 1) / 2 * innerWidth, y1 = (1 - _c[1].y) / 2 * innerHeight;
  const w = x1 - x0, h = y1 - y0, st = askForm.style;
  st.left = x0 + w * 70 / 1700 + 'px'; st.top = y0 + 'px'; st.width = w * (1700 - 70) / 1700 + 'px'; st.height = h + 'px';
  askIn.style.width = w * (1330 / 1700) + 'px'; askIn.style.fontSize = h * 84 / 280 + 'px';
  const btn = askForm.querySelector('button'); btn.style.left = w * ((7 - 1.1 + 8.5) / 17 - 70 / 1700) + 'px'; btn.style.width = w * 2.2 / 17 + 'px';
  askForm.classList.add('on');
}
function setQuestion(k) {
  state.q = k; const q = Q[k];
  $$('.chip').forEach(c => c.classList.toggle('on', !state.custom && c.dataset.q === k));
  drawBubble(q.prompt, state.asked ? q.partial + '…' : null); bubble.userData.last = undefined;
  renderWater(); renderAnswer(); renderG4();
  $('#vSearch').innerHTML = viz.search(k);
}
$$('.chip').forEach(c => c.addEventListener('click', () => { Object.keys(Q).forEach(key => Object.assign(Q[key], ORIG[key])); state.custom = false;
  askIn.value = ORIG[c.dataset.q].prompt; state.asked = false; setQuestion(c.dataset.q); askIn.dispatchEvent(new Event('input')); }));
$('#send').addEventListener('click', () => { ask_(); scrollToP(0.13); });
$$('nav a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); ask_(); scrollToP(+a.dataset.go); }));
function scrollToP(p) { scrollTo({ top:p * STORY * (document.documentElement.scrollHeight - innerHeight), behavior:reduceMotion ? 'auto' : 'smooth' }); }
function renderWater() {
  const q = Q[state.q]; $$('.toggle button').forEach(b => b.classList.toggle('on', b.dataset.w === state.water));
  $('#vBottle').innerHTML = viz.bottle(q, state.water);
  replay($('#vBottle').closest('.step'));
}
$$('.toggle button').forEach(b => b.addEventListener('click', () => { state.water = b.dataset.w; renderWater(); }));
const g2 = $('#g2'), g3 = $('#g3'), g4 = $('#g4');
g2.addEventListener('input', () => $('#g2v').textContent = `You: ${fmt(+g2.value)}`);
g3.addEventListener('input', () => $('#g3v').textContent = `You: ${g3.value}%`);
$$('[data-lock]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.lock; state[k] = +$('#' + k).value; $('#' + k + 't').classList.add('on'); b.textContent = 'Locked in'; renderRecap(); }));
function renderG4() {
  const n = +g4.value, q = Q[state.q]; state.g4 = n; $('#g4v').textContent = `You: ${n}`;
  const wh = n * 365 * q.wh, ml = n * 365 * q.ml;
  $('#g4out').innerHTML = `A year of that is about <b>${wh >= 1000 ? fmt(wh / 1000, 1) + ' kWh' : fmt(wh) + ' Wh'}</b> and <b>${mlTxt(ml)}</b> of on-site water. ${state.q === 'text' ? 'Small. Now multiply it by 900 million weekly ChatGPT users.' : 'Now multiply it by everyone else doing the same.'}`;
  renderRecap();
}
g4.addEventListener('input', renderG4);
$$('[data-g5]').forEach(b => b.addEventListener('click', () => { state.g5 = b.dataset.g5; $$('[data-g5]').forEach(x => x.classList.toggle('pick', x === b)); $('#g5out').hidden = false; renderRecap(); }));
function renderAnswer() { if (!$('#answerCard')) return; const q = Q[state.q];
  $('#answerCard').innerHTML = `<div class="q">${q.prompt}</div><div class="ans"><b>${q.answer}</b><p>${q.body}</p></div><div class="receipt"><div><b>${whTxt(q.wh)} Wh</b>electricity</div><div><b>${q.plantMl >= 250 ? (q.plantMl / 500).toFixed(1) + ' bottles' : '1/' + fmt(500 / q.plantMl) + ' bottle'}</b>water, incl. power plant</div><div><b>1 of 2.5B</b>questions today</div></div>`; }
function renderRecap() { if (!$('#recap')) return;
  const q = Q[state.q], short = s => s.replace('A LED bulb for about ', 'LED ').replace('About ', '');
  const rows = [
    ['Pools, one data center, one year', state.g2 === null ? '–' : fmt(state.g2), '1,530', state.g2 === null ? null : Math.abs(state.g2 - 1530) < 300],
    ['Town water to one company', state.g3 === null ? '–' : state.g3 + '%', '~33%', state.g3 === null ? null : Math.abs(state.g3 - 33) <= 7],
    ['Your questions per day', String(state.g4), 'Your call', null],
    ['Google emissions since 2019', state.g5 ? (state.g5 === 'up' ? 'Up' : 'Down') : '–', 'Up 81%', state.g5 ? state.g5 === 'up' : null],
  ];
  $('#recap').innerHTML = `<span class="h">Question</span><span class="h">You</span><span class="h">Real</span>` + rows.map(([a, u, r, ok]) => `<span>${a}</span><b style="color:${ok === true ? '#2E8B6A' : ok === false ? '#E4432E' : '#14275E'}">${u}</b><b>${r}</b>`).join('');
}
(function emissions() {
  const s = $('#emis'); if (!s) return; const W = 552, H = 330, l = 34, r = 100, t = 12, b = 26;
  const X = y => l + (y - 2019) / (2030 - 2019) * (W - l - r), Y = v => t + (1 - v / 260) * (H - t - b);
  const S = { Google:[[2019,100],[2020,89],[2021,106],[2022,120],[2023,136],[2024,153],[2025,181]], Microsoft:[[2020,100],[2021,107],[2022,106],[2023,125],[2024,126],[2025,158]],
    Meta:[[2020,100],[2021,115],[2022,170],[2023,149],[2024,164],[2025,239]], Amazon:[[2019,100],[2020,119],[2021,140],[2022,128],[2023,128],[2024,136],[2025,158]] };
  const C = { Google:'#E4432E', Microsoft:'#4C82D4', Meta:'#14275E', Amazon:'#8C9BBE' }, LY = { Google:181, Microsoft:148, Meta:239, Amazon:168 };
  let h = `<rect x="${X(2025)}" y="${t}" width="${X(2030) - X(2025)}" height="${H - t - b}" fill="#F3F6FB"/>`;
  [0, 50, 100, 150, 200, 250].forEach(v => h += `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E6ECF4"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#4B5B84">${v}</text>`);
  [2019, 2022, 2025, 2030].forEach(y => h += `<text x="${X(y)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#4B5B84">${y}</text>`);
  h += `<line x1="${X(2019)}" y1="${Y(100)}" x2="${X(2030)}" y2="${Y(0)}" stroke="#14275E" stroke-width="2" stroke-dasharray="6 5" opacity=".55"/><text x="${X(2026)}" y="${Y(30)}" font-size="12" font-weight="700" fill="#4B5B84" transform="rotate(25 ${X(2026)} ${Y(30)})">Pledged path to net zero</text>`;
  for (const k in S) { const d = S[k], last = d[d.length - 1]; h += `<polyline points="${d.map(([y, v]) => X(y) + ',' + Y(v)).join(' ')}" fill="none" stroke="${C[k]}" stroke-width="${k === 'Google' ? 3.5 : 2.5}" stroke-linejoin="round"/><circle cx="${X(last[0])}" cy="${Y(last[1])}" r="4" fill="${C[k]}"/><text x="${X(last[0]) + 9}" y="${Y(LY[k]) + 4}" font-size="12.5" font-weight="800" fill="${C[k]}">${k} +${last[1] - 100}%</text>`; }
  s.innerHTML = h;
})();
function replay(el) { if (!el || !el.classList.contains('vis')) return; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); }
$('#vTrain').innerHTML = viz.training(); $('#vDay').innerHTML = viz.day(); $('#vSource').innerHTML = viz.source(); $('#vTown').innerHTML = viz.town(); $('#vRank').innerHTML = viz.rank(); $('#vFlow').innerHTML = viz.flow(); $('#vLine').innerHTML = viz.line();
const rain = viz.startRain($('#vRain'));
const EPI_BOTTLES = 83, EPI_SITE = 17;   // see the estimate note in index.html / 调研报告.md
/* 3D: the same 83 bottles drop onto the side of the globe that faces the camera */
const epiGroup = new THREE.Group(); world.add(epiGroup);
const epiBottles = new THREE.InstancedMesh(bottleGeo, new THREE.MeshStandardMaterial({ color:0xFFFFFF, roughness:0.25, transparent:true, opacity:0.95 }), EPI_BOTTLES);
epiBottles.visible = false; epiGroup.add(epiBottles);
const EPI_DOT = (() => { const out = [], c = new THREE.Color(), SP = 2.3, LH = 1.26 * 4.2;
  // a stepped pile: 8×5 on the ground, then 7×4, then 6×3 on top (bottom layer lands first)
  const slots = []; for (let l = 0; l < 3; l++) for (let r = 0; r < 5 - l; r++) for (let x = 0; x < 8 - l; x++) slots.push([-7 + x * SP + l * SP / 2, 0.15 + l * LH, 7.2 + r * SP * 0.9 + l * SP * 0.45]);
  for (let i = 0; i < EPI_BOTTLES; i++) { const [px, py, pz] = slots[i];
    const pos = new THREE.Vector3(px, py, pz), top = pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, 45 + Math.random() * 25, (Math.random() - 0.5) * 6));
    const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * 6.28, 0)), spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
    out.push({ pos, top, rot, spin, t0:(i / EPI_BOTTLES) * 0.68 });
    epiBottles.setColorAt(i, c.setHex(i >= EPI_BOTTLES - EPI_SITE ? 0x4FA3E3 : 0x9AA9C8)); }   // data-center bottles land last, on top
  epiBottles.instanceColor.needsUpdate = true; return out; })();
const _ep = new THREE.Vector3(), _eq = new THREE.Quaternion(), _em = new THREE.Matrix4(), _es1 = new THREE.Vector3(4.2, 4.2, 4.2), _es0 = new THREE.Vector3(0, 0, 0);
let epiT0 = null;
$('#epiBottles').innerHTML = Array.from({ length:EPI_BOTTLES }, (_, i) => `<i style="--i:${i}">${viz.ICON.bottle(1, i < EPI_SITE ? '#4FA3E3' : '#9AA9C8')}</i>`).join('');
fillIcons(); setQuestion('text'); renderRecap();
document.fonts.ready.then(() => { bubble.userData.last = undefined; drawBubble(Q[state.q].prompt, state.asked ? Q[state.q].partial + '…' : null); });

/* hover tooltips */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let mouseIn = false, mx = 0, my = 0;
addEventListener('pointermove', e => { mouse.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); mx = e.clientX; my = e.clientY; mouseIn = e.target === canvas; });
const tipEl = $('#tip');
function updateTip() {
  if (!mouseIn) { tipEl.classList.remove('on'); return; }
  ray.setFromCamera(mouse, camera); const hit = ray.intersectObjects(hoverables, false)[0];
  if (hit) { const t = hit.object.userData.tip; tipEl.innerHTML = `<b>${t.title}</b>${t.text}`; tipEl.style.left = Math.min(mx + 16, innerWidth - 280) + 'px'; tipEl.style.top = (my + 16) + 'px'; tipEl.classList.add('on'); canvas.style.cursor = 'help'; }
  else { tipEl.classList.remove('on'); canvas.style.cursor = ''; }
}

/* =========================================================
   Frame loop
   ========================================================= */
const clock = new THREE.Clock(); let frame = 0;
function readScroll() { const max = document.documentElement.scrollHeight - innerHeight; target = max > 0 ? scrollY / max : 0; }
addEventListener('scroll', readScroll, { passive:true });
// on tall, narrow screens (phones) widen the view so the scene keeps the same left-to-right width as on a laptop
function fitFov() { const a = innerWidth / innerHeight, k = Math.tan(16 * Math.PI / 180) * 0.95;
  camera.aspect = a; camera.fov = a < 0.95 ? 2 * Math.atan(k / a) * 180 / Math.PI : 32; camera.updateProjectionMatrix(); }
fitFov();
/* phones: one text panel at a time. Steps whose scroll ranges overlap (a story panel + its guess card) share the range in turns. */
const PHONE = () => innerWidth <= 820;
function phoneRanges() {
  const steps = $$('.step').filter(s => !s.matches('.hero, .finale, .epilogue, .center'));
  steps.forEach(s => { s.dataset.oa ??= s.dataset.a; s.dataset.ob ??= s.dataset.b; s.dataset.a = s.dataset.oa; s.dataset.b = s.dataset.ob; });
  if (!PHONE()) return;
  const groups = []; [...steps].sort((x, y) => x.dataset.oa - y.dataset.oa).forEach(s => {
    const g = groups[groups.length - 1];
    if (g && +s.dataset.oa < g.end - 0.002) { g.items.push(s); g.end = Math.max(g.end, +s.dataset.ob); } else groups.push({ items:[s], start:+s.dataset.oa, end:+s.dataset.ob });
  });
  groups.filter(g => g.items.length > 1).forEach(g => { const n = g.items.length, w = (g.end - g.start) / n;
    g.items.sort((x, y) => steps.indexOf(x) - steps.indexOf(y)).forEach((s, i) => { s.dataset.a = (g.start + i * w).toFixed(4); s.dataset.b = (g.start + (i + 1) * w - 0.001).toFixed(4); }); });
}
phoneRanges();
function fitPanels() {
  $$('.step.left, .step.right, .step.epilogue').forEach(s => {
    s.style.zoom = '';
    if (PHONE()) return;
    const low = s.matches('.low'), room = low ? innerHeight - 80 - 40 : innerHeight - s.getBoundingClientRect().top - 16, need = s.scrollHeight;
    if (need > room && room > 0) s.style.zoom = Math.max(0.7, room / need).toFixed(3);
  });
}
addEventListener('load', fitPanels); document.fonts.ready.then(fitPanels); setTimeout(fitPanels, 1500);
addEventListener('resize', () => { fitPanels(); });
addEventListener('resize', () => { fitFov(); phoneRanges(); renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight); });
const col = new THREE.Color();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05), T = clock.elapsedTime; frame++;
  progress += (target - progress) * (reduceMotion ? 1 : Math.min(1, dt * 4));
  const p = progress / STORY, q = Q[state.q];
  if (p > 0.06 && !state.asked) ask_();
  if (p < 0.05 && state.asked && state.blank) { state.asked = false; bubble.userData.last = undefined; }   // back at the top with nothing typed: the box is typeable again

  const c = camAt(p);
  camera.position.copy(c.pos); if (!reduceMotion) { camera.position.x += Math.sin(T * 0.25) * 0.35; camera.position.y += Math.sin(T * 0.31) * 0.2; }
  mouseLag.lerp(mouse, reduceMotion ? 0 : 0.04);
  const near = Math.min(1, camera.position.distanceTo(c.look) / 60);
  camera.position.x += mouseLag.x * 2.2 * near; camera.position.y += mouseLag.y * 1.2 * near;
  camera.lookAt(c.look);
  // phones: the text panel fills the lower half, so lift the model into the upper half during the story
  // how much a text panel is on screen: 0 at the hero and the summary, 1 in the story and the ending
  const panelK = smooth(Math.max(Math.min(1, Math.max(0, (p - 0.03) / 0.05), Math.max(0, (0.92 - p) / 0.03)), Math.min(1, Math.max(0, (p - 1.03) / 0.03))));
  if (PHONE()) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.22 * panelK, innerWidth, innerHeight);   // phones: model above the bottom panel
  else camera.setViewOffset(innerWidth, innerHeight, -innerWidth * c.off * panelK, 0, innerWidth, innerHeight);          // desktop: model slides right of the wide left panel
  camera.updateMatrixWorld(); placeAskInput();

  // storeys: drop in on load, then spread apart in the overview like a layered diagram
  const explode = smooth(bump(p, 0.085, 0.165, 0.035));
  const since = (performance.now() - introT0) / 1000;
  levelGroups.forEach((g, k) => { const u = reduceMotion ? 1 : Math.min(1, Math.max(0, (since - 0.6 - k * 0.32) / 0.9));
    g.position.y = (1 - easeBack(u)) * 46 + explode * k * 3.4; g.visible = u > 0; });
  ask.visible = since > 0.2;

  // world chapter: the whole model shrinks onto the globe
  const wf = smooth(bump(p, 0.80, 0.875, 0.03));
  world.scale.setScalar(1 - wf * 0.95); world.position.set(0, -wf * 34, 0);
  globe.visible = wf > 0.001; globe.scale.setScalar(Math.max(0.001, wf)); if (!spin.drag) { spin.y += spin.vy; spin.vy *= 0.94; spin.x += spin.vx; spin.vx *= 0.9; spin.x = Math.max(-0.6, Math.min(0.6, spin.x)); }
  globe.rotation.set(0.42 + spin.x, -0.12 + spin.y + T * 0.012, 0);   // North America faces you first
  hubSprites.forEach((s, i) => s.scale.setScalar((3 + s.userData.s * 5) * (1 + 0.2 * Math.sin(T * 2 + i))));
  if (globe.visible && !spin.drag && mouseIn && canvas.style.cursor === '') canvas.style.cursor = 'grab';

  // icon pile scatters as you dive in
  const spread = smooth(Math.min(1, Math.max(0, (p - 0.02) / 0.1)));
  tiles.forEach(({ t, base, i, rot }) => { const u = reduceMotion ? 1 : Math.min(1, Math.max(0, (since - 0.25 - (base.z < -1.5 ? 0 : 0.35) - i * 0.04) / 0.7)), e = easeBack(u);
    t.scale.setScalar(Math.max(0.001, e)); t.position.set(base.x * (1 + spread * 1.2), base.y + Math.sin(T * 0.7 + i * 0.6) * 0.12 + Math.sign(base.y || 1) * spread * 4, base.z + (1 - e) * -4 + spread * 3);
    t.rotation.set(rot.x + mouseLag.y * 0.12, rot.y + mouseLag.x * 0.18, rot.z); });
  ask.position.y = LV.roof + 28 + Math.sin(T * 0.6) * 0.25;

  // answer: streaming at the start, complete at the end; omelet appears in the kitchen
  const done = p > 0.9;
  if (frame % 10 === 0) { const want = done ? q.answer : state.asked ? q.partial + (Math.floor(T * 2) % 2 ? '▍' : '') : null; if (bubble.userData.last !== want) { bubble.userData.last = want; drawBubble(q.prompt, want); } }
  plate.visible = omelet.visible = done && state.q === 'text' && !state.custom;

  // red signal from the question down into the GPU hall
  const sigOn = state.asked && p < 0.9 ? 1 : 0;
  signal.material.opacity += (sigOn * 0.9 - signal.material.opacity) * 0.1;
  sigPulses.forEach(m => { m.visible = sigOn > 0; m.position.copy(sigCurve.getPointAt((T * 0.3 + m.userData.o) % 1)); });
  sigGlow.visible = sigOn > 0; sigGlow.position.copy(sigCurve.getPointAt(1)); sigGlow.scale.setScalar(4 + Math.sin(T * 6) * 0.8);

  // power pulses: grid -> substation -> building; faster for heavier questions
  const pw = Math.min(3, 0.4 + Math.log10(q.wh * 10 + 1) * 0.6);
  powerPulses.forEach(m => m.position.copy(cable.curve.getPointAt((T * 0.1 * pw + m.userData.o) % 1)));

  // GPU LEDs flicker with the workload
  if (frame % 3 === 0) { const busy = Math.min(0.95, 0.3 + q.heat * 0.13), sp = 4 + q.heat * 1.5;
    for (let i = 0; i < leds.count; i++) { const w = 0.5 + 0.5 * Math.sin(ledX[i] * 0.7 - T * sp + (i % LED_PER) * 0.35);
      if (w > 1 - busy * 0.85) col.setHex(w > 0.97 ? 0xFF8A65 : 0x7FD0FF); else col.setHex(Math.random() < 0.08 ? 0x7FD0FF : 0x2E5DAA); leds.setColorAt(i, col); }
    leds.instanceColor.needsUpdate = true; }
  plantPulses.forEach(m => m.position.copy(lineFromPlant.curve.getPointAt((T * 0.12 + m.userData.o) % 1)).multiplyScalar(1));
  fans.forEach(f => f.rotation.z -= dt * (3 + q.heat) * (reduceMotion ? 0.2 : 1));
  flows.forEach(f => f.t.offset.x -= dt * f.speed * (0.55 + q.heat * 0.12));
  waterTex.offset.x += dt * 0.03; fall.material.map.offset.x -= dt * 0.6;

  // steam from towers + power plant: strongest in the cooling chapter
  const coolK = 0.4 + 0.6 * bump(p, 0.42, 0.52) + 0.15 * Math.min(1, q.heat / 5);
  emitters.forEach(e => e.sprites.forEach(s => { const u = s.userData; u.life += dt * 0.2; if (u.life > 1) { u.life = 0; u.dx = (Math.random() - 0.5) * e.spread; u.dz = (Math.random() - 0.5) * e.spread; }
    const L = u.life; s.position.set(e.x + u.dx * (0.4 + L), e.y + L * e.rise, e.z + u.dz * (0.4 + L)); s.scale.setScalar(e.size * (1.6 + L * 5)); s.material.opacity = Math.sin(L * Math.PI) * 0.7 * (e.chapter === 'cool' ? coolK : e.k); }));
  // heat rising out of the hot aisle
  const heatK = (0.25 + 0.75 * bump(p, 0.32, 0.41)) * Math.min(1, 0.35 + q.heat * 0.15);
  heat.forEach(s => { const u = s.userData; u.life += dt * 0.5; if (u.life > 1) u.life = 0; s.position.set(u.x, 4.4 + u.life * 3, u.z); s.scale.setScalar(0.8 + u.life * 1.3); s.material.opacity = Math.sin(u.life * Math.PI) * 0.8 * heatK; });

  // water chapter: bottles rain down and pile up (scroll-driven, so it rewinds)
  { const wk2 = Math.min(1, Math.max(0, (p - 0.535) / 0.06)); const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), e3 = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3();
    let shown = 0;
    for (let i = 0; i < BOT.length; i++) { const t0 = i / BOT.length * 0.7, u = Math.min(1, Math.max(0, (wk2 - t0) / 0.3));
      if (u <= 0) { sc.set(0, 0, 0); } else { sc.set(1, 1, 1); shown++; }
      const [bx, by, bz] = BOT[i], [rx, ry, h] = bRand[i];
      ps.set(bx + rx * (1 - u) * 0.3, by + (1 - easeBounce(u)) * h, bz); e3.set((1 - u) * rx, ry * (1 - u) + i * 0.3, (1 - u) * rx * 0.5); qt.setFromEuler(e3);
      m4.compose(ps, qt, sc); bottles.setMatrixAt(i, m4); }
    bottles.instanceMatrix.needsUpdate = true; pileTag.element.style.opacity = shown > BOT.length * 0.6 && wf < 0.05 && p < 1.02 ? 1 : 0; }
  // water chapter: pool tiles fill in, tanks draw down
  const wk = smooth(Math.min(1, Math.max(0, (p - 0.53) / 0.07)));
  pools.count = Math.round(POOLS * wk);
  tanks.forEach((t, i) => { t.scale.y = 1 - 0.5 * wk * (0.6 + i * 0.2); t.position.y = 0.1 + 2.3 * t.scale.y; });
  // town chapter: bars grow, wells drop
  const tk = smooth(Math.min(1, Math.max(0, (p - 0.65) / 0.06)));
  for (const [b, v, l] of [[bar12, 12, lab12], [bar33, 33, lab33]]) { b.scale.y = 0.01 + v * 0.22 * tk; b.position.y = b.scale.y / 2; l.position.y = 0.6; l.element.style.opacity = tk > 0.25 && wf < 0.05 && p < 1.02 ? 1 : 0; }
  wells.forEach(w => w.position.y = 0.58 - 0.5 * tk);

  // dollhouse: the kitchen roof lifts off when we go inside
  const lift = smooth(Math.max(bump(p, 0.72, 0.78, 0.025), bump(p, 0.92, 1.02, 0.03)));
  kitRoof.position.y = 6.3 + lift * 14; kitRoof.rotation.x = lift * 0.25;
  // the neighbor walks into the kitchen; the tap only drips
  const nw = smooth(Math.min(1, Math.max(0, (p - 0.705) / 0.03)));
  neighbor.position.copy(walkPath.getPointAt(nw)); neighbor.position.y = 0.3 + (nw > 0 && nw < 1 ? Math.abs(Math.sin(T * 8)) * 0.06 : 0);
  if (nw < 1) neighbor.lookAt(walkPath.getPointAt(Math.min(1, nw + 0.02)).setY(0.3)); else neighbor.rotation.set(0, Math.PI, 0);
  drips.forEach(d => { const L = (T * 0.55 + d.userData.o) % 1; d.position.y = 2.8 - L * L * 1.0; d.visible = L < 0.95; });
  walkers.forEach((w, i) => { const ph = T * 0.25 * w.userData.sp + i; w.position.x = w.userData.x0 + Math.sin(ph) * 4; w.rotation.y = Math.cos(ph) > 0 ? Math.PI / 2 : -Math.PI / 2; w.position.y = Math.abs(Math.sin(T * 7 + i)) * 0.12; });
  distTag.element.style.opacity = c.id === 'tap' || c.id === 'town' ? 1 : 0;
  faucetTag.element.style.opacity = c.id === 'tap' && nw > 0.9 ? 1 : 0;
  // tags
  const onFinale = p > 0.905 && p < 1.02;   // summary + sources cover the model: no scene tags peeking between the panels
  tagObjs.forEach(({ d, show }) => { d.style.opacity = !onFinale && show.includes(c.id) && (c.id === 'epi' || Math.abs(c.t - Math.round(c.t)) < 0.2) ? 1 : 0; });

  // live counter (world chapter)
  if (frame % 6 === 0) { const n = (performance.now() - state.t0) / 1000 * 2.5e9 / 86400; $('#cQ').textContent = fmt(n); $('#cE').textContent = fmt(n * Q.text.wh / 1000) + ' kWh'; $('#cW').textContent = fmt(n * Q.text.ml / 500); }

  $$('.step').forEach(s => { const v = p >= +s.dataset.a && p <= +s.dataset.b; if (v !== s.classList.contains('vis')) { s.classList.toggle('vis', v); if (v) replay(s); else s.classList.remove('play'); } });
  rain(performance.now(), c.id === 'world' && !reduceMotion);
  // epilogue: this website's bottles fall out of the sky onto the world, then the count settles
  if (p > 1.035) { epiT0 ??= performance.now(); } else epiT0 = null;
  { const e = epiT0 === null ? 0 : reduceMotion ? 1 : (performance.now() - epiT0) / 4200; let landed = 0;
    epiBottles.visible = e > 0;
    for (let i = 0; i < EPI_BOTTLES; i++) { const u = Math.min(1, Math.max(0, (e - EPI_DOT[i].t0) / 0.32)), k = easeBounce(u); if (u >= 1) landed++;
      const P = EPI_DOT[i]; _ep.copy(P.top).lerp(P.pos, k); _eq.copy(P.spin).slerp(P.rot, Math.min(1, u * 1.4));
      _em.compose(_ep, _eq, u > 0 ? _es1 : _es0); epiBottles.setMatrixAt(i, _em); }
    epiBottles.instanceMatrix.needsUpdate = true;
    $('#epiCount').textContent = fmt(landed); }
  $$('.rail i').forEach(i => { const ip = +i.dataset.p; i.classList.toggle('now', Math.abs(p - ip) < 0.055); i.classList.toggle('done', p > ip + 0.055); });
  const ni = p < 0.42 ? 0 : p < 0.64 ? 1 : p < 0.89 ? 2 : 3; $$('nav a').forEach((a, i) => a.classList.toggle('on', p > 0.08 && i === ni));

  if (frame % 3 === 0) updateTip();
  renderer.render(scene, camera); labelRenderer.render(scene, camera);
  requestAnimationFrame(tick);
}
readScroll(); progress = target;
window.__jump = p => { scrollTo(0, p * STORY * (document.documentElement.scrollHeight - innerHeight)); target = progress = p * STORY; };
requestAnimationFrame(tick);
