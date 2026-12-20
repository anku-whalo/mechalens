// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): repair workflow state machine,
// object-level augmentation (markers, guide arrows, scan effect, check marks), bucket and hose
// animations, pause/back/repeat/help, private mode and simulated expert hand-off.
// Interaction design follows the team's persona + user journey (Deliverable 2). Reviewed by the team.
//
// States (same names as the user-journey stages):
//   notice → prompt → permission → scanning → diagnosis (why) → prepare → repair → verify
//   → verifyAsk → success → finished;   expert / expertSent / stillLeaking are side branches.

import { POS, COLORS, TIMING } from './config.js';
import { tween, acceptClick } from './ui.js';
import { speech } from './speech.js';
import { buildRoom, buildWasher, buildSink, buildToilet, buildBucket, buildDrain, buildPuddle } from './environment.js';
import { buildHose } from './hose.js';

const THREE = AFRAME.THREE;

const NAMES = { washer: 'the washing machine', sink: 'the sink', toilet: 'the toilet', bucket: 'the bucket', hose: 'the hose', drain: 'the wall drain', bucketTarget: 'the target spot' };

const MESSAGES = [
  'Hello, my washing machine is leaking and displays error E20. MechaLens identified a possible drainage issue. Could you help me inspect it?',
  'Hello, my washing machine is leaking and displays error E20. MechaLens identified a possible drainage issue. Could you inspect it? I am available tomorrow after 5 pm.',
  'Hello, my washing machine is leaking and displays error E20. MechaLens identified a possible drainage issue. Could you send me a price estimate for an inspection?'
];

/* ------------------------------------------------------------------ */
/* Guide path: dashed arc + moving arrow head from object to target    */
/* ------------------------------------------------------------------ */
function makeGuide(from, to, color) {
  const mid = from.clone().lerp(to, 0.5);
  mid.y = Math.max(from.y, to.y) + 0.35;
  const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
  const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(60));
  const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color, dashSize: 0.04, gapSize: 0.03, depthTest: false, transparent: true }));
  line.computeLineDistances();
  line.renderOrder = 25;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 16), new THREE.MeshBasicMaterial({ color, depthTest: false }));
  head.renderOrder = 26;
  // bobbing "drop here" arrow above the target
  const down = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 20), new THREE.MeshBasicMaterial({ color, depthTest: false }));
  down.rotation.x = Math.PI;
  down.renderOrder = 26;
  const g = new THREE.Group();
  g.add(line, head, down);
  g.userData.tick = (time) => {
    const k = (time / 1100) % 1;
    head.position.copy(curve.getPoint(k));
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangent(k));
    down.position.set(to.x, to.y + 0.28 + Math.sin(time / 220) * 0.04, to.z);
  };
  return g;
}

AFRAME.registerComponent('ml-flow', {
  init() {
    const scene = this.el;
    this.scene = scene;
    // ---------- world ----------
    const room = buildRoom(scene);
    const washer = buildWasher(scene);
    const sink = buildSink(scene);
    const toilet = buildToilet(scene);
    const bucket = buildBucket(scene);
    const drain = buildDrain(scene);
    const puddle = buildPuddle(scene);
    const hose = buildHose(scene);
    this.w = { room, washer, sink, toilet, bucket, drain, puddle, hose };

    // dimmable meshes for private mode (everything not needed for the task)
    this.privacyTargets = [...room.privacyMeshes, sink.el.object3D, toilet.el.object3D];
    this.savedColors = new Map();

    // invisible clickable target spot for the bucket
    const tgt = document.createElement('a-entity');
    tgt.setAttribute('id', 'bucketTarget');
    tgt.classList.add('clickable');
    tgt.setAttribute('position', `${POS.bucketTarget.x} 0.01 ${POS.bucketTarget.z}`);
    const tg = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 40),
      new THREE.MeshBasicMaterial({ color: COLORS.green, transparent: true, opacity: 0.35, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.215, 48), new THREE.MeshBasicMaterial({ color: COLORS.green, transparent: true, opacity: 0.95 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    const tgHit = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    tgHit.position.y = 0.25;
    tg.add(disc, ring, tgHit);
    tgt.setObject3D('mesh', tg);
    scene.appendChild(tgt);
    this.target = tgt;

    // containers for dynamic augmentation
    this.markerRoot = document.createElement('a-entity');
    scene.appendChild(this.markerRoot);
    this.guideRoot = new THREE.Group();
    scene.object3D.add(this.guideRoot);

    // world-anchored panel next to the washing machine
    this.panelEl = document.createElement('a-entity');
    this.panelEl.setAttribute('id', 'panel');
    this.panelEl.setAttribute('position', `${POS.panel.x} ${POS.panel.y} ${POS.panel.z}`);
    this.panelEl.setAttribute('rotation', `0 ${POS.panel.rotY} 0`);
    this.panelEl.setAttribute('ml-panel', { width: POS.panelWidth });
    scene.appendChild(this.panelEl);
    this.dockEl = document.createElement('a-entity');
    this.dockEl.setAttribute('id', 'dock');
    this.dockEl.setAttribute('position', `${POS.panel.x} ${POS.panel.y} ${POS.panel.z}`);
    this.dockEl.setAttribute('rotation', `0 ${POS.panel.rotY} 0`);
    scene.appendChild(this.dockEl);

    // object selection (mouse / gaze / controller all end up as 'click')
    for (const id of ['washer', 'sink', 'toilet', 'bucket', 'drain', 'hose', 'bucketTarget']) {
      const el = scene.querySelector('#' + id);
      el.addEventListener('click', () => {
        if (acceptClick()) this.select(id);
      });
    }
    scene.addEventListener('ml-action', (e) => this.action(e.detail.action));

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'r') this.restart();
      if (k === 'm') this.toggleMute();
    });

    this.leakActive = true;
    this.anim = null;
    scene.addEventListener('loaded', () => {
      this.hud = document.querySelector('[ml-hud]').components['ml-hud'];
      this.restart(true);
    });
  },

  /* ---------------- helpers ---------------- */

  pnl() {
    return this.panelEl.components['ml-panel'];
  },

  say(text, tone = 'info', speak = true) {
    this.lastCaption = { text, tone };
    this.hud && this.hud.set({ caption: text, captionTone: tone });
    if (speak) speech.say(text);
  },

  marker(id, pos, opts) {
    let el = this.markerRoot.querySelector('#m-' + id);
    if (el) el.parentNode.removeChild(el);
    el = document.createElement('a-entity');
    el.setAttribute('id', 'm-' + id);
    el.setAttribute('position', `${pos.x} ${pos.y} ${pos.z}`);
    el.setAttribute('ml-marker', { billboard: true, ...opts });
    this.markerRoot.appendChild(el);
    return el;
  },
  removeMarker(id) {
    const el = this.markerRoot.querySelector('#m-' + id);
    if (el) el.parentNode.removeChild(el);
  },
  clearMarkers() {
    while (this.markerRoot.firstChild) this.markerRoot.removeChild(this.markerRoot.firstChild);
  },
  showGuide(from, to, color) {
    this.clearGuide();
    this.guideRoot.add(makeGuide(from, to, color));
  },
  clearGuide() {
    this.guideRoot.children.slice().forEach((c) => {
      this.guideRoot.remove(c);
      c.traverse((o) => {
        o.geometry && o.geometry.dispose();
        o.material && o.material.dispose();
      });
    });
  },
  setBucketHighlight(on) {
    for (const m of this.w.bucket.materials) {
      m.emissive.set(on ? COLORS.cyan : '#000000');
      m.emissiveIntensity = on ? 0.28 : 0;
    }
  },
  setDisplay(text, color) {
    this.w.washer.displayTex.draw(text, color);
  },
  setPrivate(on) {
    this.privateMode = on;
    for (const root of this.privacyTargets) {
      root.traverse((o) => {
        if (!o.isMesh || !o.material || !o.material.color) return;
        if (!this.savedColors.has(o.material)) this.savedColors.set(o.material, o.material.color.clone());
        const base = this.savedColors.get(o.material);
        o.material.color.copy(on ? base.clone().multiplyScalar(0.12) : base);
      });
    }
    this.hudStatus();
  },
  hudStatus() {
    this.renderDock();
    if (!this.hud) return;
    const cam = this.cameraOn;
    this.hud.set({
      session: this.state === 'notice' || this.state === 'finished' ? 'Standby' : 'Assisting',
      privacy: this.privateMode ? (cam ? 'Private · camera on' : 'Private mode') : cam ? 'Camera on' : 'Camera off',
      privacyTone: cam ? 'warn' : this.privateMode ? 'info' : 'neutral',
      stage: this.stage,
      muted: speech.muted,
      paused: this.paused
    });
  },
  toggleMute() {
    speech.setMuted(!speech.muted);
    this.hudStatus();
    this.say(speech.muted ? 'Voice guidance off – instructions stay visible as text.' : 'Voice guidance on.', 'info', !speech.muted);
    if (this.state && this.pnl().spec && this.pnl().spec.buttons) this.render();
  },

  /* ---------------- world reset per state (keeps Back/Restart consistent) ---------------- */

  setWorld({ bucketPlaced, hoseConnected, leak }) {
    const b = bucketPlaced ? POS.bucketTarget : POS.bucketStart;
    this.w.bucket.el.object3D.position.set(b.x, b.y, b.z);
    this.setBucketHighlight(false);
    this.w.hose.setT(hoseConnected ? 1 : 0);
    this.w.hose.setHighlight(null);
    this.leakActive = leak;
    this.w.puddle.water.opacity = leak ? 0.45 : 0;
    this.w.puddle.el.object3D.visible = leak;
    this.setDisplay(leak ? 'E20' : 'OK', leak ? '#ff5a4f' : '#4ade80');
    this.target.object3D.visible = false;
    this.clearMarkers();
    this.clearGuide();
  },

  restart(first = false) {
    this.scene.systems['ml-tween'].cancelAll();
    this.removeScan();
    this.paused = false;
    this.helpOpen = false;
    this.cameraOn = false;
    this.msgIndex = 0;
    this.setPrivate(false);
    this.setWorld({ bucketPlaced: false, hoseConnected: false, leak: true });
    this.go('notice');
    if (!first) this.say('Demo restarted.', 'info', false);
  },

  /* ---------------- state machine ---------------- */

  go(state, sub = null) {
    this.state = state;
    this.sub = sub;
    this.helpOpen = false;
    this.paused = false;
    const stageOf = { notice: 0, prompt: 0, permission: 1, scanning: 1, diagnosis: 1, why: 1, prepare: 2, repair: 3, verify: 4, verifying: 4, verifyAsk: 4, stillLeaking: 4, success: 5, finished: 5, expert: this.stage, expertSent: this.stage };
    this.stage = stageOf[state] ?? this.stage;
    this.enter(state);
    this.hudStatus();
  },

  enter(state) {
    const W = this.w;
    switch (state) {
      case 'notice':
        this.pnl().hide();
        this.marker('washer', { x: POS.washer.x, y: 1.08, z: POS.washer.z + 0.32 }, { color: COLORS.cyan, size: 0.16, icon: 'i', label: 'Select for help' });
        this.say('Select the washing machine to get help.', 'info', false);
        break;
      case 'prompt':
        this.removeMarker('washer');
        this.render();
        this.say('Washing machine detected. Would you like assistance?');
        break;
      case 'permission':
        this.render();
        this.say('Allow the camera for this session? Only the washing machine area is analysed.');
        break;
      case 'scanning':
        this.cameraOn = true;
        this.render();
        this.say('Inspecting the washing machine…', 'info');
        this.startScan(() => this.go('diagnosis'));
        break;
      case 'diagnosis':
      case 'why': {
        this.setWorld({ bucketPlaced: false, hoseConnected: false, leak: true });
        W.hose.setHighlight('warn');
        const e = W.hose.endPoint();
        this.marker('hose', e, { color: COLORS.amber, dashed: true, size: 0.3, label: 'Hose end · disconnected?' });
        this.marker('drain', { x: POS.drain.x, y: POS.drain.y, z: POS.drain.z + 0.1 }, { color: COLORS.amber, dashed: true, size: 0.22, pulse: false });
        this.render();
        if (state === 'diagnosis') this.say('Possible drainage issue. The drain hose appears disconnected. The cause is not confirmed.', 'warn');
        else this.say('This is what I saw. You decide how to continue.', 'warn');
        break;
      }
      case 'prepare':
        this.setWorld({ bucketPlaced: false, hoseConnected: false, leak: true });
        this.sub = 'pick';
        this.guidePrepare();
        this.render();
        this.say('Step 1 of 3. Get the bucket next to the sink.');
        break;
      case 'repair':
        this.setWorld({ bucketPlaced: true, hoseConnected: false, leak: true });
        this.marker('bucketDone', { x: POS.bucketTarget.x, y: 0.45, z: POS.bucketTarget.z }, { color: COLORS.green, icon: '✓', size: 0.12, pulse: false });
        this.sub = 'pick';
        this.guideRepair();
        this.render();
        this.say('Step 2 of 3. Take the loose hose end.');
        break;
      case 'verify':
        this.setWorld({ bucketPlaced: true, hoseConnected: true, leak: true });
        this.marker('hoseDone', { x: POS.drain.x, y: POS.drain.y + 0.2, z: POS.drain.z + 0.12 }, { color: COLORS.green, icon: '✓', size: 0.12, pulse: false });
        this.render();
        this.say('Step 3 of 3. Verify the result. Select Start test.');
        break;
      case 'verifying':
        this.runVerification();
        break;
      case 'verifyAsk':
        this.render();
        this.say('Test passed. Is the problem resolved?', 'success');
        break;
      case 'stillLeaking':
        this.render();
        this.say('Okay – let’s not guess. Scan again, or ask an expert.', 'warn');
        break;
      case 'success':
        this.cameraOn = false;
        this.clearMarkers();
        this.marker('success', { x: POS.washer.x, y: 1.1, z: POS.washer.z + 0.32 }, { color: COLORS.green, icon: '✓', size: 0.2, label: 'Problem resolved' });
        this.render();
        this.say('Problem resolved. Guided repair completed.', 'success');
        break;
      case 'finished':
        this.cameraOn = false;
        this.setPrivate(false);
        this.render();
        this.say('Session ended. Camera off. No images were stored.', 'success');
        break;
      case 'expert':
        this.clearGuide();
        this.render();
        this.say('I drafted a message for a professional. Review, edit, or send it.');
        break;
      case 'expertSent':
        this.cameraOn = false;
        this.render();
        this.say('Request sent – simulated. No real message left this device.', 'success');
        break;
    }
  },

  guidePrepare() {
    const W = this.w;
    this.clearMarkers();
    this.clearGuide();
    const s = POS.bucketStart;
    if (this.sub === 'pick') {
      this.setBucketHighlight(false);
      this.marker('bucket', { x: s.x, y: 0.16, z: s.z }, { color: COLORS.cyan, size: 0.46, label: 'Bucket' });
    } else if (this.sub === 'place') {
      this.setBucketHighlight(true);
      this.target.object3D.visible = true;
      this.marker('target', { x: POS.bucketTarget.x, y: 0.5, z: POS.bucketTarget.z }, { color: COLORS.green, size: 0.12, label: 'Place here', pulse: false });
      this.showGuide(new THREE.Vector3(s.x, 0.35, s.z), new THREE.Vector3(POS.bucketTarget.x, 0.05, POS.bucketTarget.z), COLORS.green);
    } else if (this.sub === 'done') {
      this.setBucketHighlight(false);
      this.target.object3D.visible = false;
      this.marker('bucketDone', { x: POS.bucketTarget.x, y: 0.45, z: POS.bucketTarget.z }, { color: COLORS.green, icon: '✓', size: 0.14, label: 'Placed', pulse: false });
    }
    void W;
  },

  guideRepair() {
    const W = this.w;
    this.removeMarker('hose');
    this.removeMarker('drain');
    this.clearGuide();
    const e = W.hose.endPoint();
    const d = new THREE.Vector3(POS.drain.x, POS.drain.y, POS.drain.z + 0.1);
    if (this.sub === 'pick') {
      W.hose.setHighlight('selected');
      this.marker('hose', e, { color: COLORS.cyan, dashed: true, size: 0.3, label: 'Loose hose end' });
    } else if (this.sub === 'connect') {
      W.hose.setHighlight('selected');
      this.marker('drain', d, { color: COLORS.green, size: 0.24, label: 'Wall drain' });
      this.showGuide(e.clone().add(new THREE.Vector3(0, 0.08, 0)), d, COLORS.green);
    } else if (this.sub === 'done') {
      W.hose.setHighlight('success');
      this.marker('hoseDone', { x: d.x, y: d.y + 0.2, z: d.z + 0.02 }, { color: COLORS.green, icon: '✓', size: 0.14, label: 'Connected', pulse: false });
    }
  },

  /* ---------------- selections in the world ---------------- */

  select(id) {
    if (this.paused) {
      this.say('Paused – select Resume to continue.', 'warn', false);
      return;
    }
    const st = this.state;
    if (st === 'notice' && (id === 'washer' || id === 'hose' || id === 'drain')) return this.go('prompt');
    if (st === 'prepare') {
      if (this.sub === 'pick' && id === 'bucket') {
        this.sub = 'place';
        this.guidePrepare();
        this.render();
        return this.say('Put the bucket on the green spot under the hose.');
      }
      if (this.sub === 'place' && id === 'bucketTarget') return this.moveBucket();
      return this.wrong(id, this.sub === 'pick' ? 'the highlighted bucket near the sink' : 'the green spot next to the hose');
    }
    if (st === 'repair') {
      if (this.sub === 'pick' && id === 'hose') {
        this.sub = 'connect';
        this.guideRepair();
        this.render();
        return this.say('Push the hose onto the green wall drain.');
      }
      if (this.sub === 'connect' && id === 'drain') return this.connectHose();
      return this.wrong(id, this.sub === 'pick' ? 'the highlighted hose end' : 'the green wall drain');
    }
  },

  wrong(id, hint) {
    if (this.sub === 'done' || this.anim) return;
    this.say(`That’s ${NAMES[id] || 'not it'}. Please select ${hint}.`, 'warn');
    // re-emphasise the correct target
    const m = this.markerRoot.querySelector(this.state === 'prepare' ? (this.sub === 'pick' ? '#m-bucket' : '#m-target') : this.sub === 'pick' ? '#m-hose' : '#m-drain');
    if (m) {
      const o = m.object3D;
      tween(this.scene, 500, (t) => o.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.35));
    }
  },

  moveBucket() {
    const o = this.w.bucket.el.object3D;
    const a = POS.bucketStart;
    const b = POS.bucketTarget;
    this.clearGuide();
    this.removeMarker('target');
    this.target.object3D.visible = false;
    this.anim = tween(
      this.scene,
      TIMING.bucketMoveMs,
      (t) => o.position.set(a.x + (b.x - a.x) * t, Math.sin(Math.PI * t) * 0.25, a.z + (b.z - a.z) * t),
      () => {
        this.anim = null;
        this.sub = 'done';
        this.renderDock();
        this.guidePrepare();
        this.render();
        this.say('Bucket detected in place. Select Done.', 'success');
      }
    );
  },

  connectHose() {
    this.clearGuide();
    this.removeMarker('drain');
    this.removeMarker('hose');
    this.anim = tween(
      this.scene,
      TIMING.hoseMoveMs,
      (t) => this.w.hose.setT(t),
      () => {
        this.anim = null;
        this.sub = 'done';
        this.renderDock();
        this.guideRepair();
        this.render();
        this.say('Connection detected. Select Done.', 'success');
      }
    );
  },

  /* ---------------- effects ---------------- */

  startScan(done) {
    this.removeScan();
    const { w, h, d } = POS.washer;
    const g = new THREE.Group();
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.04, h + 0.04, d + 0.04)),
      new THREE.LineBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.9, depthTest: false })
    );
    edges.position.y = h / 2;
    edges.renderOrder = 22;
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.5, 0.05),
      new THREE.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })
    );
    beam.renderOrder = 23;
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.5, 0.006, d + 0.35),
      new THREE.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.85, depthWrite: false })
    );
    g.add(edges, beam, glow);
    g.position.set(POS.washer.x + 0.2, 0, POS.washer.z);
    beam.position.set(0, 0, d / 2 + 0.06);
    this.scene.object3D.add(g);
    this.scanGroup = g;
    this.anim = tween(
      this.scene,
      TIMING.scanMs,
      (t, raw) => {
        const y = 1.0 - raw * 0.95;
        beam.position.y = y;
        glow.position.y = y;
        edges.material.opacity = 0.5 + 0.4 * Math.sin(raw * Math.PI * 6);
      },
      () => {
        this.anim = null;
        this.removeScan();
        done();
      }
    );
  },
  removeScan() {
    if (this.anim && this.state === 'scanning') this.anim.cancelled = true;
    if (this.scanGroup) {
      this.scene.object3D.remove(this.scanGroup);
      this.scanGroup.traverse((o) => {
        o.geometry && o.geometry.dispose();
        o.material && o.material.dispose();
      });
      this.scanGroup = null;
    }
  },

  runVerification() {
    this.verifyProgress = 0;
    this.render();
    this.say('Running a short test drain…', 'info');
    let lastRender = 0;
    this.anim = tween(
      this.scene,
      TIMING.verifyMs,
      (t, raw) => {
        this.w.puddle.water.opacity = 0.45 * (1 - raw);
        if (raw > 0.25) this.leakActive = false;
        if (raw - lastRender > 0.24 || raw === 1) {
          lastRender = raw;
          this.verifyProgress = raw;
          this.render();
        }
      },
      () => {
        this.anim = null;
        this.w.puddle.el.object3D.visible = false;
        this.setDisplay('OK', '#4ade80');
        this.w.hose.setHighlight(null);
        this.marker('hoseDone', { x: POS.drain.x, y: POS.drain.y + 0.2, z: POS.drain.z + 0.12 }, { color: COLORS.green, icon: '✓', size: 0.14, label: 'No leak detected', pulse: false });
        this.go('verifyAsk');
      }
    );
  },

  tick(time) {
    // leaking water: falling drops + expanding ripples
    const P = this.w.puddle;
    if (!P || !P.el.object3D.visible) return;
    const end = this.w.hose.endPoint();
    const base = P.el.object3D.position;
    P.drops.forEach((dm) => {
      const k = ((time / 900 + dm.userData.phase) % 1);
      dm.visible = this.leakActive;
      dm.position.set(end.x - base.x, Math.max(0.005, end.y - 0.01 - k * k * 0.12), end.z - base.z + 0.02);
    });
    P.ripples.forEach((r) => {
      const k = ((time / 1500 + r.userData.phase) % 1);
      r.visible = this.leakActive;
      r.position.set(end.x - base.x, 0.005, end.z - base.z + 0.02);
      r.scale.setScalar(1 + k * 4);
      r.material.opacity = 0.6 * (1 - k);
    });
    this.guideRoot.children.forEach((c) => c.userData.tick && c.userData.tick(time));
  },

  /* ---------------- panel content per state ---------------- */

  /* Persistent control dock above the panel – same place on every screen
     (team feedback: Back top-left + Pause always reachable, not mixed with task buttons). */
  backTarget() {
    const map = { prompt: 'notice', permission: 'prompt', scanning: 'prompt', diagnosis: 'prompt', why: 'diagnosis', prepare: 'diagnosis', repair: 'prepare', verify: 'repair', verifyAsk: 'verify', stillLeaking: 'verify', success: 'verify', expert: this.expertReturn || 'diagnosis' };
    return map[this.state] || null;
  },
  renderDock() {
    const dock = this.dockEl;
    if (!dock) return;
    while (dock.firstChild) dock.removeChild(dock.firstChild);
    const show = !['notice', 'finished', 'expertSent'].includes(this.state);
    dock.object3D.visible = show;
    if (!show) return;
    const W = POS.panelWidth;
    const h = 0.07;
    const items = [
      { label: 'Back', icon: 'back', action: 'back', w: 0.09, variant: 'dock', disabled: !this.backTarget() || !!this.anim },
      { label: this.paused ? '▶ Resume' : '❚❚ Pause', action: this.paused ? 'resume' : 'pause', w: 0.16, variant: this.paused ? 'primary' : 'dock' },
      { gap: true },
      { label: '? Help', action: 'help', w: 0.12, variant: 'dock' },
      { label: speech.muted ? 'Unmute' : 'Mute', icon: speech.muted ? 'sound-off' : 'sound-on', action: 'mute', w: 0.09, variant: speech.muted ? 'warn' : 'dock' }
    ];
    const used = items.reduce((t, i) => t + (i.w || 0), 0) + 0.012 * 4;
    let x = -W / 2;
    for (const it of items) {
      if (it.gap) {
        x += W - used;
        continue;
      }
      const el = document.createElement('a-entity');
      el.setAttribute('ml-button', { label: it.label, icon: it.icon || '', action: it.action, variant: it.variant, width: it.w, height: h, disabled: !!it.disabled });
      el.setAttribute('position', `${x + it.w / 2} ${h / 2 + 0.012} 0.004`);
      dock.appendChild(el);
      x += it.w + 0.012;
    }
  },

  render() {
    const s = this.state;
    const sub = this.sub;
    const privBtn = { label: this.privateMode ? '◉ Private: on' : '○ Private mode', action: 'private', variant: 'secondary', active: this.privateMode };
    let spec;

    if (this.paused) {
      spec = {
        eyebrow: 'Paused',
        tone: 'warn',
        title: 'Take your time',
        body: ['Your progress is saved. Nothing moves on until you resume.'],
        buttons: [[{ label: '▶ Resume', action: 'resume', variant: 'primary' }]]
      };
      return this.pnl().show(spec);
    }
    if (this.helpOpen) {
      const help = {
        prepare: 'A bucket catches the water still in the hose. You carry it to the green spot yourself – MechaLens only shows where and checks that it is there. In this prototype, selecting the bucket and then the spot stands in for doing it with your hands.',
        repair: 'The drain hose carries waste water into the wall drain. You push the hose end onto the green drain yourself – MechaLens shows where and confirms the connection. In this prototype, selecting the hose and then the drain stands in for your hands.',
        verify: 'The test drain shows whether water still escapes. Watch the connection, then tell MechaLens what you see.'
      }[s] || 'Select highlighted objects with a click (desktop), by looking at them for 1.5 s (glasses) or with the controller ray.';
      spec = {
        eyebrow: 'Help',
        tone: 'info',
        title: 'How this step works',
        body: [help, { text: 'The bar above this panel is always there: ← Back · Pause · Help · speaker icon (mute/unmute). Keyboard: R restarts.', color: COLORS.muted, size: 28 }],
        buttons: [[{ label: 'Close help', action: 'closeHelp', variant: 'primary' }]]
      };
      return this.pnl().show(spec);
    }

    switch (s) {
      case 'prompt':
        spec = {
          eyebrow: '1 Notice',
          title: 'Washing machine detected',
          body: ['Water on the floor and error E20 on the display.', { text: 'Would you like assistance?', bold: true }],
          buttons: [[{ label: 'Start inspection', action: 'start', variant: 'primary' }], [privBtn, { label: 'Dismiss', action: 'dismiss', variant: 'ghost' }]]
        };
        break;
      case 'permission':
        spec = {
          eyebrow: '2 Assess · Permission',
          title: 'Use the camera for this session?',
          body: [
            'Only the washing machine area is analysed. Nothing is stored or shared.',
            this.privateMode
              ? { text: 'Private mode is on: your surroundings are hidden.', color: COLORS.cyan }
              : { text: 'Tip: Private mode hides your surroundings.', color: COLORS.muted }
          ],
          buttons: [[{ label: 'Allow & scan', action: 'allow', variant: 'primary' }], [privBtn, { label: 'Cancel', action: 'cancel', variant: 'ghost' }]]
        };
        break;
      case 'scanning':
        spec = {
          eyebrow: '2 Assess',
          title: 'Inspecting…',
          body: [{ text: '● Camera active – this session only', color: COLORS.amber }],
          buttons: [[{ label: '■ Stop inspection', action: 'stop', variant: 'warn' }]]
        };
        break;
      case 'diagnosis':
        spec = {
          eyebrow: '2 Assess · Result',
          tone: 'warn',
          title: 'Possible drainage issue',
          body: ['The drain hose appears disconnected.', { text: 'Cause not confirmed · confidence: medium', color: COLORS.amber }, { text: 'Not sure? “Scan again” repeats the inspection before you act – so you don’t repair the wrong part.', color: COLORS.muted, size: 27 }],
          buttons: [
            [{ label: 'Why?', action: 'why' }, { label: '↻ Scan again', action: 'recheck' }],
            [{ label: 'Fix myself', action: 'fix', variant: 'primary' }, { label: 'Expert help', action: 'expert', variant: 'warn' }]
          ]
        };
        break;
      case 'why':
        spec = {
          eyebrow: '2 Assess · Why?',
          tone: 'warn',
          title: 'What I saw (simulated)',
          body: [
            '1  Water pooling next to the loose hose end',
            '2  Hose end on the floor – the wall drain is empty',
            '3  Error E20 points to drainage – a hint, not proof',
            { text: 'Not checked: pump filter, hose damage.', color: COLORS.amber }
          ],
          buttons: [
            [{ label: '← Result', action: 'backResult', variant: 'ghost' }, { label: '↻ Scan again', action: 'recheck' }],
            [{ label: 'Fix myself', action: 'fix', variant: 'primary' }, { label: 'Expert help', action: 'expert', variant: 'warn' }]
          ]
        };
        break;
      case 'prepare':
        spec = {
          eyebrow: '3 Prepare · Step 1 of 3',
          tone: sub === 'done' ? 'success' : 'info',
          title: 'Prepare the equipment',
          body: [
            sub === 'pick' ? 'Get the highlighted bucket next to the sink.' : sub === 'place' ? 'Put it on the green spot under the hose.' : 'Bucket detected under the hose end.',
            { text: 'Prototype: a click stands in for your hands.', color: COLORS.muted, size: 25 }
          ],
          checklist: [
            { text: 'Bucket picked up', done: sub !== 'pick' },
            { text: 'Under the hose end', done: sub === 'done' }
          ],
          buttons: [[{ label: '✓ Done', action: 'next', variant: 'primary', disabled: sub !== 'done' }]]
        };
        break;
      case 'repair':
        spec = {
          eyebrow: '4 Repair · Step 2 of 3',
          tone: sub === 'done' ? 'success' : 'info',
          title: 'Reconnect the highlighted hose',
          body: [
            sub === 'pick' ? 'Take the loose hose end.' : sub === 'connect' ? 'Push it onto the green wall drain.' : 'Connection detected – the hose is on the drain.',
            { text: 'Prototype: a click stands in for your hands.', color: COLORS.muted, size: 25 }
          ],
          checklist: [
            { text: 'Hose end in hand', done: sub !== 'pick' },
            { text: 'On the wall drain', done: sub === 'done' }
          ],
          buttons: [[{ label: '✓ Done', action: 'next', variant: 'primary', disabled: sub !== 'done' }]]
        };
        break;
      case 'verify':
        spec = {
          eyebrow: '5 Verify · Step 3 of 3',
          title: 'Verify the result',
          body: ['Run a short test drain and watch the connection.'],
          buttons: [[{ label: '▶ Start test', action: 'test', variant: 'primary' }]]
        };
        break;
      case 'verifying':
        spec = {
          eyebrow: '5 Verify · Step 3 of 3',
          title: 'Testing…',
          body: ['Simulated test drain running.'],
          progress: this.verifyProgress || 0.02,
          buttons: []
        };
        break;
      case 'verifyAsk':
        spec = {
          eyebrow: '5 Verify · Step 3 of 3',
          tone: 'success',
          title: 'Is the problem resolved?',
          body: [{ text: '✓ Test passed: no water at the connection.', color: COLORS.green }, 'Please check with your own eyes, too.'],
          buttons: [
            [{ label: '✓ Resolved', action: 'resolved', variant: 'success' }, { label: 'Still leaking', action: 'still', variant: 'warn' }]
          ]
        };
        break;
      case 'stillLeaking':
        spec = {
          eyebrow: '5 Verify',
          tone: 'warn',
          title: 'Still leaking',
          body: ['Thanks for checking. The cause may be elsewhere (e.g. pump filter).', 'Scan again, or let a professional take a look.'],
          buttons: [[{ label: '↻ Scan again', action: 'recheck' }, { label: 'Expert help', action: 'expert', variant: 'warn' }]]
        };
        break;
      case 'success':
        spec = {
          eyebrow: 'Done',
          tone: 'success',
          title: 'Problem resolved',
          body: [{ text: 'Guided repair completed.', color: COLORS.green }],
          checklist: [
            { text: 'Inspected (camera off again)', done: true },
            { text: 'Bucket placed', done: true },
            { text: 'Drain hose reconnected', done: true },
            { text: 'Test drain: no leak', done: true }
          ],
          buttons: [[{ label: 'Finish', action: 'finish', variant: 'success' }, { label: '↺ Restart demo', action: 'restart', variant: 'ghost' }]]
        };
        break;
      case 'finished':
        spec = {
          eyebrow: 'Session ended',
          tone: 'success',
          title: 'See you next time, Daniel',
          body: ['Camera off. No images were stored.'],
          buttons: [[{ label: '↺ Restart demo', action: 'restart', variant: 'secondary' }]]
        };
        break;
      case 'expert':
        spec = {
          eyebrow: 'Expert help',
          tone: 'warn',
          title: 'Message to a professional',
          body: [
            { text: 'To: Repair service (simulated contact)', color: COLORS.muted, size: 28 },
            { text: '“' + MESSAGES[this.msgIndex] + '”', size: 30 },
            { text: `Version ${this.msgIndex + 1} of ${MESSAGES.length} · Edit switches versions`, color: COLORS.muted, size: 26 }
          ],
          buttons: [
            [{ label: 'Review', action: 'review' }, { label: '✎ Edit', action: 'edit' }],
            [{ label: 'Send', action: 'send', variant: 'primary' }, { label: 'Cancel', action: 'cancelExpert', variant: 'ghost' }]
          ]
        };
        if (this.sub === 'review')
          spec.body.splice(2, 0, { text: 'Attached: model, error E20, 1 photo of the hose area only.', color: COLORS.cyan, size: 28 });
        break;
      case 'expertSent':
        spec = {
          eyebrow: 'Expert help',
          tone: 'success',
          title: 'Request sent (simulated)',
          body: ['No real message was sent – this is a prototype.', 'You will be notified when the service replies.'],
          buttons: [[{ label: '↺ Restart demo', action: 'restart', variant: 'secondary' }]]
        };
        break;
      default:
        return this.pnl().hide();
    }
    this.pnl().show(spec);
  },

  /* ---------------- button actions ---------------- */

  action(a) {
    const s = this.state;
    switch (a) {
      case 'start':
        return this.go('permission');
      case 'private':
        this.setPrivate(!this.privateMode);
        this.say(this.privateMode ? 'Private mode on. Surroundings are hidden.' : 'Private mode off.', 'info');
        return this.render();
      case 'dismiss':
        this.go('notice');
        return this.say('Dismissed. Select the washing machine to reopen.', 'info', false);
      case 'cancel':
        this.cameraOn = false;
        return this.go('prompt');
      case 'allow':
        return this.go('scanning');
      case 'stop':
        this.removeScan();
        this.anim = null;
        this.cameraOn = false;
        this.go('prompt');
        return this.say('Inspection stopped. Camera off.', 'warn');
      case 'why':
        return this.go('why');
      case 'backResult':
        return this.go('diagnosis');
      case 'recheck':
        this.setWorld({ bucketPlaced: false, hoseConnected: false, leak: true });
        return this.go('scanning');
      case 'fix':
        return this.go('prepare');
      case 'expert':
        this.expertReturn = s;
        this.msgIndex = 0;
        return this.go('expert');
      case 'review':
        this.sub = 'review';
        this.render();
        return this.say('Only the hose area photo is attached. Your surroundings are not included.', 'info');
      case 'edit':
        this.msgIndex = (this.msgIndex + 1) % MESSAGES.length;
        this.render();
        return this.say(`Message version ${this.msgIndex + 1} of ${MESSAGES.length}.`, 'info', false);
      case 'send':
        return this.go('expertSent');
      case 'cancelExpert':
        return this.go(this.expertReturn || 'diagnosis');
      case 'next':
        if (s === 'prepare' && this.sub === 'done') return this.go('repair');
        if (s === 'repair' && this.sub === 'done') return this.go('verify');
        return;
      case 'back': {
        if (this.anim && s !== 'scanning') return;
        const t = this.backTarget();
        if (!t) return;
        if (s === 'scanning') return this.action('stop');
        if (t === 'prompt' || t === 'notice') this.cameraOn = false;
        if (t === 'notice') return this.action('dismiss');
        this.go(t);
        return this.say('Went back one step.', 'info', false);
      }
      case 'repeat':
        if (s === 'prepare') this.guidePrepare();
        if (s === 'repair') this.guideRepair();
        this.markerRoot.querySelectorAll('[ml-marker]').forEach((m) => {
          const o = m.object3D;
          tween(this.scene, 600, (t) => o.scale.setScalar(0.4 + 0.6 * t));
        });
        this.render();
        return this.say(this.lastInstruction());
      case 'pause':
        this.paused = true;
        speech.stop();
        this.hudStatus();
        this.render();
        return this.say('Paused. Your progress is saved.', 'warn', false);
      case 'resume':
        this.paused = false;
        this.hudStatus();
        this.render();
        return this.say('Resumed. ' + this.lastInstruction());
      case 'help':
        this.helpOpen = true;
        return this.render();
      case 'closeHelp':
        this.helpOpen = false;
        return this.render();
      case 'mute':
        return this.toggleMute();
      case 'test':
        return this.go('verifying');
      case 'resolved':
        return this.go('success');
      case 'still':
        this.expertReturn = 'stillLeaking';
        return this.go('stillLeaking');
      case 'finish':
        return this.go('finished');
      case 'restart':
        return this.restart();
    }
  },

  lastInstruction() {
    const s = this.state;
    const sub = this.sub;
    if (s === 'prepare') return sub === 'pick' ? 'Get the bucket next to the sink.' : sub === 'place' ? 'Put the bucket on the green spot under the hose.' : 'Bucket detected. Select Done.';
    if (s === 'repair') return sub === 'pick' ? 'Take the loose hose end.' : sub === 'connect' ? 'Push the hose onto the green wall drain.' : 'Connection detected. Select Done.';
    if (s === 'verify') return 'Select Start test.';
    if (s === 'verifyAsk') return 'Is the problem resolved?';
    return this.lastCaption ? this.lastCaption.text : '';
  }
});

// End of AI-generated code
