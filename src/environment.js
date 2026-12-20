// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): procedural bathroom environment
// built from simple primitives (walls, floor, window, washing machine, sink, toilet, bucket).
// Reviewed by the team. Imported models could replace the fixtures later (see README).

import { POS, COLORS } from './config.js';
import { MODELS } from './models.js';

const THREE = AFRAME.THREE;

/* ---------- small helpers ---------- */

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.0, ...opts });
}

function box(w, h, d, material, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function cyl(rTop, rBot, h, material, x, y, z, parent, seg = 32, open = false) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Canvas tile texture (grout lines) for walls and floor. */
function tileTexture(base, grout, tilesX, tilesY, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  // subtle per-tile variation
  const tw = 512 / tilesX;
  const th = 512 / tilesY;
  for (let i = 0; i < tilesX; i++)
    for (let j = 0; j < tilesY; j++) {
      ctx.fillStyle = `rgba(0,0,0,${(Math.sin(i * 12.9 + j * 78.2) * 0.5 + 0.5) * 0.025})`;
      ctx.fillRect(i * tw, j * th, tw, th);
    }
  ctx.strokeStyle = grout;
  ctx.lineWidth = 3;
  for (let i = 0; i <= tilesX; i++) {
    ctx.beginPath();
    ctx.moveTo(i * tw, 0);
    ctx.lineTo(i * tw, 512);
    ctx.stroke();
  }
  for (let j = 0; j <= tilesY; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * th);
    ctx.lineTo(512, j * th);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 8;
  return t;
}

/** Text texture for the washing-machine display (E20 / OK). */
export function makeDisplayTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.draw = (text, color) => {
    ctx.fillStyle = '#0d1418';
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.font = '700 62px "DejaVu Sans Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 52);
    tex.needsUpdate = true;
  };
  tex.draw('E20', '#ff5a4f');
  return tex;
}

/* ---------- room ---------- */

export function buildRoom(sceneEl) {
  const room = new THREE.Group();
  const privacyMeshes = []; // meshes dimmed in "Private mode"

  const wallTex = tileTexture('#efebe5', 'rgba(170,160,150,0.55)', 4, 4, 5 / 1.2, 2.6 / 1.2);
  const wallMat = mat('#ffffff', { map: wallTex, roughness: 0.4 });
  const floorTex = tileTexture('#c8cacc', 'rgba(110,110,115,0.6)', 2, 2, 5 / 1.2, 5 / 1.2);
  const floorMat = mat('#ffffff', { map: floorTex, roughness: 0.7 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), mat('#fafafa'));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 2.6;
  room.add(ceil);

  const H = 2.6;
  const walls = [
    { w: 5, pos: [0, H / 2, -2.5], rot: 0 }, // back
    { w: 5, pos: [0, H / 2, 2.5], rot: Math.PI }, // front
    { w: 5, pos: [-2.5, H / 2, 0], rot: Math.PI / 2 }, // left
    { w: 5, pos: [2.5, H / 2, 0], rot: -Math.PI / 2 } // right
  ];
  for (const wd of walls) {
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(wd.w, H), wallMat);
    wm.position.set(...wd.pos);
    wm.rotation.y = wd.rot;
    wm.receiveShadow = true;
    room.add(wm);
    privacyMeshes.push(wm);
  }

  // skirting boards
  const skirt = mat('#e2ddd6');
  box(5, 0.08, 0.02, skirt, 0, 0.04, -2.49, room);
  box(0.02, 0.08, 5, skirt, -2.49, 0.04, 0, room);
  box(0.02, 0.08, 5, skirt, 2.49, 0.04, 0, room);

  // window on the right wall (soft daylight)
  const frameMat = mat('#f4f4f4');
  const win = new THREE.Group();
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.0),
    new THREE.MeshBasicMaterial({ color: '#cfe8ff', toneMapped: false })
  );
  win.add(glass);
  box(1.2, 0.06, 0.06, frameMat, 0, 0.53, 0.01, win);
  box(1.2, 0.06, 0.06, frameMat, 0, -0.53, 0.01, win);
  box(0.06, 1.1, 0.06, frameMat, -0.58, 0, 0.01, win);
  box(0.06, 1.1, 0.06, frameMat, 0.58, 0, 0.01, win);
  box(0.03, 1.0, 0.04, frameMat, 0, 0, 0.01, win);
  box(1.3, 0.04, 0.16, frameMat, 0, -0.57, 0.06, win); // sill
  win.position.set(2.49, 1.6, -0.6);
  win.rotation.y = -Math.PI / 2;
  room.add(win);
  privacyMeshes.push(glass);

  // door frame on the left wall (architectural detail)
  const door = new THREE.Group();
  box(0.9, 2.05, 0.02, mat('#e9e6e1'), 0, 1.025, 0, door);
  box(0.06, 2.1, 0.05, frameMat, -0.48, 1.05, 0.01, door);
  box(0.06, 2.1, 0.05, frameMat, 0.48, 1.05, 0.01, door);
  box(1.02, 0.06, 0.05, frameMat, 0, 2.1, 0.01, door);
  cyl(0.02, 0.02, 0.12, mat('#9aa3ab', { metalness: 0.8, roughness: 0.3 }), 0.34, 1.0, 0.06, door).rotation.z = Math.PI / 2;
  door.position.set(-2.49, 0, 0.9);
  door.rotation.y = Math.PI / 2;
  room.add(door);

  // ceiling lamp
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 40), new THREE.MeshBasicMaterial({ color: '#fffdf5' }));
  lamp.position.set(0, 2.585, -1.0);
  room.add(lamp);

  // towel rail + towel on the left wall
  const chrome = mat('#c8ced4', { metalness: 0.85, roughness: 0.25 });
  cyl(0.012, 0.012, 0.6, chrome, -2.44, 1.2, -1.2, room).rotation.x = Math.PI / 2;
  const towel = box(0.03, 0.5, 0.45, mat('#9fc5c9'), -2.42, 0.98, -1.2, room);
  privacyMeshes.push(towel);

  // bath mat
  const mat1 = box(0.8, 0.012, 0.5, mat('#dfe6e8', { roughness: 0.95 }), -0.2, 0.006, -0.6, room);
  privacyMeshes.push(mat1);

  // small shelf above the washing machine with detergent
  box(0.75, 0.025, 0.2, mat('#d8c8b0'), 0, 1.32, -2.4, room);
  privacyMeshes.push(box(0.09, 0.2, 0.07, mat('#3f8fd0'), -0.2, 1.435, -2.4, room));
  privacyMeshes.push(box(0.08, 0.15, 0.08, mat('#f2f2f2'), -0.05, 1.41, -2.4, room));
  privacyMeshes.push(cyl(0.04, 0.04, 0.17, mat('#7bbf8e'), 0.18, 1.42, -2.4, room));

  // plant in the corner (personal object -> hidden in private mode)
  const pot = cyl(0.11, 0.08, 0.22, mat('#d9d4cc'), 2.2, 0.11, 1.4, room);
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), mat('#5f9a6b', { flatShading: true }));
  leaves.position.set(2.2, 0.42, 1.4);
  leaves.castShadow = true;
  room.add(leaves);
  privacyMeshes.push(pot, leaves);

  // lights
  const hemi = new THREE.HemisphereLight('#ffffff', '#b9b4ad', 1.15);
  room.add(hemi);
  const sun = new THREE.DirectionalLight('#fff6e8', 1.6);
  sun.position.set(2.2, 3.2, 0.6);
  sun.target.position.set(0, 0, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -3;
  sun.shadow.camera.right = 3;
  sun.shadow.camera.top = 3;
  sun.shadow.camera.bottom = -3;
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 4;
  room.add(sun, sun.target);
  const fill = new THREE.PointLight('#fff8ee', 0.6, 6);
  fill.position.set(0, 2.4, -1);
  room.add(fill);

  const el = document.createElement('a-entity');
  el.setAttribute('id', 'room');
  sceneEl.appendChild(el);
  el.setObject3D('mesh', room);
  return { el, privacyMeshes };
}

/* ---------- interactive fixtures (each is its own entity) ---------- */

function entityWith(sceneEl, id, group, x, y, z, hitbox) {
  const el = document.createElement('a-entity');
  el.setAttribute('id', id);
  el.setAttribute('position', `${x} ${y} ${z}`);
  sceneEl.appendChild(el);
  el.setObject3D('mesh', group);
  if (hitbox) {
    // generous invisible hitbox for easier selection (mouse, gaze, controller)
    const hb = new THREE.Mesh(
      new THREE.BoxGeometry(...hitbox.size),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
    );
    hb.position.set(...(hitbox.offset || [0, 0, 0]));
    el.setObject3D('hitbox', hb);
  }
  el.classList.add('clickable');
  return el;
}

/**
 * Loads a CC0 glTF model (see ASSET_CREDITS.md) as a child of `parentEl`, scales it uniformly
 * to `height`, centres it on the parent and pushes its back against the wall (z = wallZ).
 * Calls onReady(obj, box) with the local bounding box after normalisation.
 */
function attachModel(parentEl, url, { height, rotY = 0, wallZ = -2.49, colors = {}, onReady }) {
  const child = document.createElement('a-entity');
  parentEl.appendChild(child);
  // Models are embedded as base64 (src/models.js) and parsed locally – no fetch needed.
  const key = url.split('/').pop().replace('.glb', '');
  const bin = Uint8Array.from(atob(MODELS[key]), (c) => c.charCodeAt(0)).buffer;
  const parse = () =>
    new THREE.GLTFLoader().parse(bin, '', (gltf) => {
      child.setObject3D('mesh', gltf.scene);
      child.emit('model-loaded', { format: 'gltf', model: gltf.scene });
    }, (err) => console.error('Model failed to load:', key, err));
  if (child.hasLoaded) parse();
  else child.addEventListener('loaded', parse, { once: true });
  child.addEventListener('model-loaded', () => {
    const obj = child.getObject3D('mesh');
    obj.rotation.y = rotY;
    const box = () => {
      obj.updateWorldMatrix(true, true); // include the parents (their matrices may still be stale here)
      return new THREE.Box3().setFromObject(obj);
    };
    obj.scale.multiplyScalar(height / box().getSize(new THREE.Vector3()).y);
    const b = box();
    const p = new THREE.Vector3();
    parentEl.object3D.getWorldPosition(p);
    const mid = b.getCenter(new THREE.Vector3());
    obj.position.x -= mid.x - p.x;
    obj.position.y -= b.min.y - p.y;
    // back of the object touches the wall, otherwise centre it on the parent
    obj.position.z -= wallZ !== null ? b.min.z - wallZ : mid.z - p.z;
    obj.traverse((n) => {
      if (!n.isMesh) return;
      n.castShadow = true;
      n.receiveShadow = true;
      n.material = n.material.clone(); // own material per object (highlight / private mode)
      n.material.metalness = Math.min(n.material.metalness ?? 0, 0.2);
      if (colors[n.material.name]) n.material.color.set(colors[n.material.name]);
    });
    const lb = box();
    lb.translate(p.clone().negate()); // local box relative to the parent entity
    if (onReady) onReady(obj, lb);
  });
  return child;
}

export function buildWasher(sceneEl) {
  const { h } = POS.washer;
  const g = new THREE.Group();
  const tex = makeDisplayTexture();
  // simulated E20 display, positioned on the model's control panel once it is loaded
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.05), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  disp.visible = false;
  g.add(disp);
  const el = entityWith(sceneEl, 'washer', g, POS.washer.x, 0, POS.washer.z, {
    size: [0.8, 1.0, 0.75],
    offset: [0, 0.5, 0]
  });
  attachModel(el, 'models/washer.glb', {
    height: h,
    rotY: Math.PI,
    colors: { glass: '#203d52' },
    onReady: (obj, b) => {
      disp.position.set(b.min.x + (b.max.x - b.min.x) * 0.62, b.max.y - 0.075, b.max.z + 0.004);
      disp.visible = true;
    }
  });
  return { el, displayTex: tex };
}

export function buildSink(sceneEl) {
  const g = new THREE.Group();
  // mirror + lamp above the CC0 sink model
  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.75),
    new THREE.MeshStandardMaterial({ color: '#cfdde6', metalness: 0.1, roughness: 0.15, emissive: '#9fb4c2', emissiveIntensity: 0.35 })
  );
  mirror.position.set(0, 1.5, -2.485 - POS.sink.z);
  g.add(mirror);
  box(0.5, 0.025, 0.05, mat('#ffffff', { emissive: '#fff7e0', emissiveIntensity: 0.8 }), 0, 1.92, -2.46 - POS.sink.z, g);
  const el = entityWith(sceneEl, 'sink', g, POS.sink.x, 0, POS.sink.z, { size: [0.8, 1.0, 0.5], offset: [0, 0.5, 0] });
  attachModel(el, 'models/sink.glb', { height: 0.92, colors: { White: '#fafaf7' } });
  return { el, privacy: [mirror] };
}

export function buildToilet(sceneEl) {
  const g = new THREE.Group();
  const el = entityWith(sceneEl, 'toilet', g, POS.toilet.x, 0, POS.toilet.z, { size: [0.55, 0.95, 0.75], offset: [0, 0.47, 0] });
  attachModel(el, 'models/toilet.glb', { height: 0.8, colors: { White: '#fafaf7' } });
  return { el };
}

export function buildBucket(sceneEl) {
  const g = new THREE.Group();
  const p = POS.bucketStart;
  const el = entityWith(sceneEl, 'bucket', g, p.x, p.y, p.z, { size: [0.45, 0.6, 0.45], offset: [0, 0.25, 0] });
  const materials = [];
  attachModel(el, 'models/bucket.glb', {
    height: 0.32,
    wallZ: null,
    colors: { Wood: '#e48a32' },
    onReady: (obj) => obj.traverse((n) => n.isMesh && materials.push(n.material))
  });
  return { el, materials };
}

/** Wall drainage connection (wall plate, pipe stub, rim). */
export function buildDrain(sceneEl) {
  const g = new THREE.Group();
  const white = mat('#f2f2f2', { roughness: 0.35 });
  box(0.16, 0.16, 0.012, white, 0, 0, 0.006, g);
  const stub = cyl(0.03, 0.03, 0.08, mat('#cfd4d8', { roughness: 0.3 }), 0, 0, 0.05, g);
  stub.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 10, 32), mat('#aab2b9', { metalness: 0.6 }));
  rim.position.z = 0.09;
  g.add(rim);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), mat('#1b2228'));
  hole.position.z = 0.0905;
  g.add(hole);
  const d = POS.drain;
  return entityWith(sceneEl, 'drain', g, d.x, d.y, d.z, { size: [0.32, 0.32, 0.3], offset: [0, 0, 0.1] });
}

/** Translucent puddle + ripple rings near the loose hose end. */
export function buildPuddle(sceneEl) {
  const g = new THREE.Group();
  const water = new THREE.MeshStandardMaterial({
    color: COLORS.water,
    transparent: true,
    opacity: 0.45,
    roughness: 0.05,
    metalness: 0.2,
    depthWrite: false
  });
  const p = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40), water);
  p.rotation.x = -Math.PI / 2;
  p.scale.set(1.1, 0.75, 1);
  p.position.y = 0.003;
  g.add(p);
  const p2 = new THREE.Mesh(new THREE.CircleGeometry(0.14, 30), water);
  p2.rotation.x = -Math.PI / 2;
  p2.position.set(-0.28, 0.003, -0.12);
  g.add(p2);
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.03, 0.036, 32),
      new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.6, depthWrite: false })
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(-0.03, 0.005, -0.06);
    r.userData.phase = i / 3;
    g.add(r);
    ripples.push(r);
  }
  const drops = [];
  for (let i = 0; i < 3; i++) {
    const dm = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.9 })
    );
    dm.scale.y = 1.6;
    dm.userData.phase = i / 3;
    g.add(dm);
    drops.push(dm);
  }
  const el = document.createElement('a-entity');
  el.setAttribute('id', 'puddle');
  el.setAttribute('position', `${POS.puddle.x} 0 ${POS.puddle.z}`);
  sceneEl.appendChild(el);
  el.setObject3D('mesh', g);
  return { el, water, ripples, drops };
}

// End of AI-generated code
