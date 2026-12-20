// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): spatial UI components
// (canvas-rendered panels, buttons, markers, head-locked HUD, tween system). Reviewed by the team.
//
// Why canvas textures? Text drawn into a CanvasTexture works the same on desktop and
// inside an immersive WebXR session, needs no external font files and stays crisp.

import { COLORS, TIMING } from './config.js';

const THREE = AFRAME.THREE;
const PX = 1200; // canvas pixels per metre
const FONT = '"Inter", "Segoe UI", system-ui, -apple-system, "DejaVu Sans", sans-serif';

/* ------------------------------------------------------------------ */
/* Canvas helpers                                                      */
/* ------------------------------------------------------------------ */

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function makeTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

/** Creates a plane mesh whose texture is drawn by `draw(ctx, w, h)`. */
function canvasPlane(wM, hM, draw, renderOrder = 10) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wM * PX);
  canvas.height = Math.round(hM * PX);
  const ctx = canvas.getContext('2d');
  draw(ctx, canvas.width, canvas.height);
  const tex = makeTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), mat);
  mesh.renderOrder = renderOrder;
  return {
    mesh,
    redraw(fn) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      fn(ctx, canvas.width, canvas.height);
      tex.needsUpdate = true;
    },
    dispose() {
      tex.dispose();
      mat.dispose();
      mesh.geometry.dispose();
    }
  };
}

const TONE_COLOR = {
  info: COLORS.cyan,
  warn: COLORS.amber,
  success: COLORS.green,
  danger: COLORS.red,
  neutral: COLORS.muted
};

/* ------------------------------------------------------------------ */
/* Tween system – runs inside A-Frame's render loop (also works in XR) */
/* ------------------------------------------------------------------ */

AFRAME.registerSystem('ml-tween', {
  init() {
    this.tweens = [];
  },
  add(duration, onUpdate, onDone) {
    const tw = { t0: null, duration, onUpdate, onDone, cancelled: false };
    this.tweens.push(tw);
    return tw;
  },
  cancelAll() {
    this.tweens.forEach((t) => (t.cancelled = true));
    this.tweens = [];
  },
  tick(time) {
    if (!this.tweens.length) return;
    const keep = [];
    for (const tw of this.tweens) {
      if (tw.cancelled) continue;
      if (tw.t0 === null) tw.t0 = time;
      const k = Math.min(1, (time - tw.t0) / tw.duration);
      const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; // easeInOutCubic
      tw.onUpdate(eased, k);
      if (k < 1) keep.push(tw);
      else if (tw.onDone) tw.onDone();
    }
    this.tweens = keep;
  }
});

export function tween(scene, duration, onUpdate, onDone) {
  return scene.systems['ml-tween'].add(duration, onUpdate, onDone);
}

/* ------------------------------------------------------------------ */
/* Global click guard: ignore clicks after a mouse drag (look around)  */
/* and prevent rapid repeated activations (gaze / controller).          */
/* ------------------------------------------------------------------ */

const pointer = { downX: 0, downY: 0, dragged: false };
window.addEventListener('mousedown', (e) => {
  pointer.downX = e.clientX;
  pointer.downY = e.clientY;
  pointer.dragged = false;
});
window.addEventListener('mousemove', (e) => {
  if (e.buttons && Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY) > 6) pointer.dragged = true;
});
let lastActivation = 0;
export function acceptClick() {
  const now = performance.now();
  if (pointer.dragged) {
    pointer.dragged = false;
    return false;
  }
  if (now - lastActivation < TIMING.clickCooldownMs) return false;
  lastActivation = now;
  return true;
}

/* ------------------------------------------------------------------ */
/* Button                                                              */
/* ------------------------------------------------------------------ */

const VARIANTS = {
  primary: { bg: COLORS.cyan, fg: '#04202a', border: COLORS.cyan },
  secondary: { bg: 'rgba(34, 211, 238, 0.10)', fg: COLORS.white, border: 'rgba(34, 211, 238, 0.55)' },
  warn: { bg: 'rgba(251, 191, 36, 0.14)', fg: COLORS.amber, border: 'rgba(251, 191, 36, 0.7)' },
  success: { bg: COLORS.green, fg: '#052e1f', border: COLORS.green },
  ghost: { bg: 'rgba(255,255,255,0.06)', fg: COLORS.muted, border: 'rgba(255,255,255,0.18)' },
  dock: { bg: 'rgba(11, 24, 48, 0.88)', fg: COLORS.white, border: 'rgba(34, 211, 238, 0.45)' }
};

AFRAME.registerComponent('ml-button', {
  schema: {
    label: { type: 'string' },
    action: { type: 'string' },
    variant: { default: 'secondary' },
    width: { default: 0.24 },
    height: { default: 0.075 },
    disabled: { default: false },
    active: { default: false },
    icon: { default: '' } // 'sound-on' | 'sound-off': drawn speaker icon instead of a text label
  },
  init() {
    this.hover = false;
    this.el.classList.add('clickable');
    this.plane = canvasPlane(this.data.width, this.data.height, (c, w, h) => this.paint(c, w, h), 12);
    this.el.setObject3D('mesh', this.plane.mesh);
    this.onEnter = () => {
      if (this.data.disabled) return;
      this.hover = true;
      this.refresh();
      this.el.object3D.scale.set(1.04, 1.04, 1);
    };
    this.onLeave = () => {
      this.hover = false;
      this.refresh();
      this.el.object3D.scale.set(1, 1, 1);
    };
    this.onClick = (e) => {
      if (this.data.disabled || !acceptClick()) return;
      e.stopPropagation && e.stopPropagation();
      this.el.sceneEl.emit('ml-action', { action: this.data.action });
    };
    this.el.addEventListener('mouseenter', this.onEnter);
    this.el.addEventListener('mouseleave', this.onLeave);
    this.el.addEventListener('click', this.onClick);
  },
  update(old) {
    if (old && Object.keys(old).length) this.refresh();
  },
  refresh() {
    this.plane.redraw((c, w, h) => this.paint(c, w, h));
  },
  paint(ctx, w, h) {
    const v = VARIANTS[this.data.variant] || VARIANTS.secondary;
    const pad = 6;
    ctx.globalAlpha = this.data.disabled ? 0.35 : 1;
    roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, (h - pad * 2) / 2);
    ctx.fillStyle = v.bg;
    ctx.fill();
    ctx.lineWidth = this.hover || this.data.active ? 7 : 3;
    ctx.strokeStyle = this.hover || this.data.active ? COLORS.white : v.border;
    ctx.stroke();
    ctx.fillStyle = v.fg;
    let fs = Math.round(h * 0.36);
    ctx.font = `600 ${fs}px ${FONT}`;
    while (ctx.measureText(this.data.label).width > w - 40 && fs > 12) {
      fs -= 1;
      ctx.font = `600 ${fs}px ${FONT}`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (this.data.icon === 'back') this.paintBack(ctx, w, h, v.fg);
    else if (this.data.icon) this.paintSpeaker(ctx, w, h, v.fg, this.data.icon === 'sound-off');
    else ctx.fillText(this.data.label, w / 2, h / 2 + 2);
    ctx.globalAlpha = 1;
  },
  /** Back arrow icon. */
  paintBack(ctx, w, h, color) {
    const u = h * 0.11;
    const cx = w / 2;
    const cy = h / 2;
    ctx.strokeStyle = color;
    ctx.lineWidth = u * 0.7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + u * 2.2, cy);
    ctx.lineTo(cx - u * 2.2, cy);
    ctx.moveTo(cx - u * 0.6, cy - u * 1.7);
    ctx.lineTo(cx - u * 2.3, cy);
    ctx.lineTo(cx - u * 0.6, cy + u * 1.7);
    ctx.stroke();
  },
  /** Speaker icon (mute / unmute) drawn on the canvas – no emoji font needed. */
  paintSpeaker(ctx, w, h, color, off) {
    const u = h * 0.11;
    const cx = w / 2 - u * 1.2;
    const cy = h / 2;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - u * 1.6, cy - u * 0.9);
    ctx.lineTo(cx - u * 0.6, cy - u * 0.9);
    ctx.lineTo(cx + u * 0.8, cy - u * 2.1);
    ctx.lineTo(cx + u * 0.8, cy + u * 2.1);
    ctx.lineTo(cx - u * 0.6, cy + u * 0.9);
    ctx.lineTo(cx - u * 1.6, cy + u * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = u * 0.55;
    if (off) {
      ctx.beginPath();
      ctx.moveTo(cx + u * 1.8, cy - u * 1.1);
      ctx.lineTo(cx + u * 3.8, cy + u * 1.1);
      ctx.moveTo(cx + u * 3.8, cy - u * 1.1);
      ctx.lineTo(cx + u * 1.8, cy + u * 1.1);
      ctx.stroke();
    } else {
      for (const r of [1.6, 2.8]) {
        ctx.beginPath();
        ctx.arc(cx + u * 0.9, cy, u * r, -Math.PI / 4, Math.PI / 4);
        ctx.stroke();
      }
    }
  },
  remove() {
    this.el.removeEventListener('mouseenter', this.onEnter);
    this.el.removeEventListener('mouseleave', this.onLeave);
    this.el.removeEventListener('click', this.onClick);
    this.el.removeObject3D('mesh');
    this.plane.dispose();
  }
});

/* ------------------------------------------------------------------ */
/* World-anchored panel                                                */
/* spec = { eyebrow, title, body: [string | {text, color}], tone,      */
/*          checklist: [{text, done}], progress: 0..1,                 */
/*          buttons: [[{label, action, variant}], ...], note }         */
/* ------------------------------------------------------------------ */

AFRAME.registerComponent('ml-panel', {
  schema: { width: { default: 0.82 } },
  init() {
    this.bg = null;
    this.buttonEls = [];
  },
  hide() {
    this.clear();
    this.el.object3D.visible = false;
  },
  clear() {
    if (this.bg) {
      this.el.object3D.remove(this.bg.mesh);
      this.bg.dispose();
      this.bg = null;
    }
    (this.buttonEls || []).forEach((b) => b.parentNode && b.parentNode.removeChild(b));
    this.buttonEls = [];
  },
  show(spec) {
    this.clear();
    this.spec = spec;
    this.el.object3D.visible = true;
    const W = this.data.width;
    const wPx = Math.round(W * PX);
    const padPx = 46;
    const tone = TONE_COLOR[spec.tone || 'info'];

    // 1) measure content height
    const m = document.createElement('canvas').getContext('2d');
    let y = padPx;
    const ops = [];
    if (spec.eyebrow) {
      ops.push({ kind: 'eyebrow', y });
      y += 46;
    }
    if (spec.title) {
      m.font = `700 54px ${FONT}`;
      const lines = wrapText(m, spec.title, wPx - padPx * 2 - 20);
      ops.push({ kind: 'title', y, lines });
      y += lines.length * 64 + 8;
    }
    for (const item of spec.body || []) {
      const text = typeof item === 'string' ? item : item.text;
      const color = typeof item === 'string' ? COLORS.white : item.color || COLORS.white;
      const size = item.size || 34;
      m.font = `${item.bold ? 600 : 400} ${size}px ${FONT}`;
      const lines = wrapText(m, text, wPx - padPx * 2 - 20);
      ops.push({ kind: 'text', y, lines, color, size, bold: item.bold });
      y += lines.length * (size + 12) + 10;
    }
    if (spec.checklist) {
      y += 6;
      for (const it of spec.checklist) {
        ops.push({ kind: 'check', y, item: it });
        y += 50;
      }
    }
    if (spec.progress !== undefined) {
      y += 8;
      ops.push({ kind: 'progress', y });
      y += 40;
    }
    const contentH = y + 8;
    const rows = spec.buttons || [];
    const btnH = 0.075;
    const btnGap = 0.016;
    const buttonsH = rows.length ? rows.length * (btnH + btnGap) + 0.02 : 0.02;
    const H = contentH / PX + buttonsH;

    // 2) draw background + text
    this.bg = canvasPlane(W, H, (ctx, w, h) => {
      roundRect(ctx, 4, 4, w - 8, h - 8, 44);
      ctx.fillStyle = COLORS.navyAlpha;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = COLORS.navyLine;
      ctx.stroke();
      // tone accent bar
      roundRect(ctx, 4, 4, 14, h - 8, 7);
      ctx.fillStyle = tone;
      ctx.fill();
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      for (const op of ops) {
        if (op.kind === 'eyebrow') {
          ctx.font = `700 28px ${FONT}`;
          ctx.fillStyle = tone;
          ctx.fillText(spec.eyebrow.toUpperCase(), padPx + 10, op.y);
        } else if (op.kind === 'title') {
          ctx.font = `700 54px ${FONT}`;
          ctx.fillStyle = COLORS.white;
          op.lines.forEach((l, i) => ctx.fillText(l, padPx + 10, op.y + i * 64));
        } else if (op.kind === 'text') {
          ctx.font = `${op.bold ? 600 : 400} ${op.size}px ${FONT}`;
          ctx.fillStyle = op.color;
          op.lines.forEach((l, i) => ctx.fillText(l, padPx + 10, op.y + i * (op.size + 12)));
        } else if (op.kind === 'check') {
          const done = op.item.done;
          ctx.beginPath();
          ctx.arc(padPx + 28, op.y + 20, 17, 0, Math.PI * 2);
          ctx.fillStyle = done ? COLORS.green : 'rgba(255,255,255,0.08)';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = done ? COLORS.green : COLORS.muted;
          ctx.stroke();
          if (done) {
            ctx.strokeStyle = '#052e1f';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(padPx + 19, op.y + 20);
            ctx.lineTo(padPx + 26, op.y + 28);
            ctx.lineTo(padPx + 38, op.y + 12);
            ctx.stroke();
          }
          ctx.font = `400 32px ${FONT}`;
          ctx.fillStyle = done ? COLORS.white : COLORS.muted;
          ctx.fillText(op.item.text, padPx + 62, op.y + 3);
        } else if (op.kind === 'progress') {
          roundRect(ctx, padPx + 10, op.y, w - padPx * 2 - 20, 18, 9);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fill();
          roundRect(ctx, padPx + 10, op.y, Math.max(18, (w - padPx * 2 - 20) * spec.progress), 18, 9);
          ctx.fillStyle = tone;
          ctx.fill();
        }
      }
    });
    this.bg.mesh.position.y = -H / 2;
    this.el.object3D.add(this.bg.mesh);

    // 3) buttons as real entities (so A-Frame's cursor / raycaster can hit them)
    let by = -contentH / PX - btnH / 2;
    for (const row of rows) {
      const total = row.length;
      const gap = 0.018;
      const bw = Math.min(0.3, (W - 0.09 - gap * (total - 1)) / total);
      const rowW = bw * total + gap * (total - 1);
      row.forEach((b, i) => {
        const el = document.createElement('a-entity');
        el.setAttribute('ml-button', {
          label: b.label,
          action: b.action,
          variant: b.variant || 'secondary',
          width: bw,
          height: btnH,
          disabled: !!b.disabled,
          active: !!b.active
        });
        el.setAttribute('position', `${-rowW / 2 + bw / 2 + i * (bw + gap)} ${by} 0.004`);
        this.el.appendChild(el);
        this.buttonEls.push(el);
      });
      by -= btnH + btnGap;
    }
    // subtle "appear" animation
    const o = this.el.object3D;
    o.scale.set(0.96, 0.96, 0.96);
    tween(this.el.sceneEl, 160, (t) => o.scale.setScalar(0.96 + 0.04 * t));
  }
});

/* ------------------------------------------------------------------ */
/* Object-level augmentation: billboard ring marker                    */
/* (solid or dashed, optional label, pulse)                            */
/* ------------------------------------------------------------------ */

AFRAME.registerComponent('ml-marker', {
  schema: {
    color: { default: COLORS.cyan },
    dashed: { default: false },
    size: { default: 0.3 },
    label: { default: '' },
    icon: { default: '' }, // '!', '✓' or ''
    pulse: { default: true },
    billboard: { default: true }
  },
  init() {
    this.build();
  },
  update(old) {
    if (old && Object.keys(old).length) {
      this.el.removeObject3D('mesh');
      this.plane.dispose();
      this.build();
    }
  },
  build() {
    const d = this.data;
    const hasLabel = !!d.label;
    const h = Math.max(d.size, hasLabel ? 0.09 : 0); // ring diameter / canvas height (m)
    const ringR = d.size / 2;
    const labelPx = 0.036 * PX; // fixed label text size: 3.6 cm, readable at ~2 m
    const m = document.createElement('canvas').getContext('2d');
    m.font = `600 ${labelPx}px ${FONT}`;
    const labelW = hasLabel ? (m.measureText(d.label).width + 0.05 * PX) / PX : 0;
    const w = h + (hasLabel ? labelW + 0.02 : 0);
    this.plane = canvasPlane(w, h, (ctx, cw, ch) => {
      const cx = ch / 2;
      const cy = ch / 2;
      const r = ringR * PX - 10;
      ctx.lineWidth = Math.max(6, r * 0.09);
      ctx.strokeStyle = d.color;
      ctx.shadowColor = d.color;
      ctx.shadowBlur = 16;
      if (d.dashed) ctx.setLineDash([r * 0.18, r * 0.12]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;
      if (d.icon) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.fillStyle = COLORS.navy;
        ctx.font = `800 ${Math.round(r * 0.8)}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.icon, cx, cy + 3);
      }
      if (hasLabel) {
        const lx = ch + 0.01 * PX;
        const lh = labelPx * 1.7;
        roundRect(ctx, lx, cy - lh / 2, labelW * PX, lh, lh / 2);
        ctx.fillStyle = COLORS.navyAlpha;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = d.color;
        ctx.stroke();
        ctx.fillStyle = COLORS.white;
        ctx.font = `600 ${labelPx}px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.label, lx + 0.025 * PX, cy + 2);
      }
    }, 20);
    // keep the ring centred on the entity even when a label extends to the right
    this.plane.mesh.position.x = (w - h) / 2;
    this.plane.mesh.material.depthTest = false; // markers stay visible through geometry
    this.el.setObject3D('mesh', this.plane.mesh);
  },
  tick(time) {
    if (this.data.billboard) {
      const cam = this.el.sceneEl.camera;
      if (cam) {
        const p = new THREE.Vector3();
        cam.getWorldPosition(p);
        this.el.object3D.lookAt(p);
      }
    }
    if (this.data.pulse) {
      const s = 1 + Math.sin(time / 260) * 0.06;
      this.plane.mesh.scale.set(s, s, 1);
    }
  },
  remove() {
    this.el.removeObject3D('mesh');
    this.plane.dispose();
  }
});

/* ------------------------------------------------------------------ */
/* Head-locked HUD (status bar + journey stepper + captions)           */
/* ------------------------------------------------------------------ */

AFRAME.registerComponent('ml-hud', {
  init() {
    this.state = {
      session: 'Standby',
      privacy: 'Camera off',
      privacyTone: 'neutral',
      stage: -1,
      caption: '',
      captionTone: 'info',
      muted: false,
      paused: false
    };
    this.top = canvasPlane(1.22, 0.085, (c, w, h) => this.paintTop(c, w, h), 30);
    this.top.mesh.position.set(0, 0.45, 0);
    this.cap = canvasPlane(1.14, 0.075, (c, w, h) => this.paintCaption(c, w, h), 30);
    this.cap.mesh.position.set(0, -0.49, 0);
    [this.top.mesh, this.cap.mesh].forEach((m) => {
      m.material.depthTest = false;
      this.el.object3D.add(m);
    });
  },
  set(patch) {
    Object.assign(this.state, patch);
    this.top.redraw((c, w, h) => this.paintTop(c, w, h));
    this.cap.redraw((c, w, h) => this.paintCaption(c, w, h));
  },
  paintTop(ctx, w, h) {
    // Layout: [logo] | [● status  ● camera] | [① Notice — ② Assess — …]
    // Everything is measured first so the bar hugs its content and stays centred.
    const s = this.state;
    const cy = h / 2;
    const pad = 34;
    const gapGroup = 26;
    const fBrand = `700 32px ${FONT}`;
    const fStatus = `600 23px ${FONT}`;
    const fStep = `600 22px ${FONT}`;
    const stages = ['Notice', 'Assess', 'Prepare', 'Repair', 'Verify'];
    const status = [
      { text: s.paused ? 'Paused' : s.session, color: s.paused ? COLORS.amber : s.session === 'Standby' ? COLORS.muted : COLORS.cyan },
      { text: s.privacy, color: TONE_COLOR[s.privacyTone] }
    ];
    if (s.muted) status.push({ text: 'Muted', color: COLORS.muted });

    const mw = (font, t) => {
      ctx.font = font;
      return ctx.measureText(t).width;
    };
    const brandW = 36; // small logo mark only – no wordmark, keeps the view clear
    const statusW = status.reduce((t, it, k) => t + (k === 1 ? 26 : 22) + mw(fStatus, it.text), 0) + (status.length - 1) * 20;
    const stepItems = stages.map((name, i) => {
      const active = i === s.stage;
      const label = active ? `${i + 1}  ${name}` : `${i + 1}`;
      const tw = mw(fStep, label);
      return { i, name, active, done: s.stage > i, label, w: active ? tw + 34 : 34 };
    });
    const conn = 16;
    const stepsW = stepItems.reduce((t, it) => t + it.w, 0) + conn * (stages.length - 1);
    const total = pad + brandW + gapGroup * 2 + 2 + statusW + gapGroup * 2 + 2 + stepsW + pad;
    const x0 = Math.max(4, (w - total) / 2);

    roundRect(ctx, x0, 4, Math.min(w - 8, total), h - 8, (h - 8) / 2);
    ctx.fillStyle = 'rgba(11, 24, 48, 0.8)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.navyLine;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    let x = x0 + pad;
    // brand
    ctx.beginPath();
    ctx.arc(x + 18, cy, 14, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = COLORS.cyan;
    ctx.stroke();
    x += brandW + gapGroup;
    const divider = () => {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, cy - 18, 2, 36);
      x += 2 + gapGroup;
    };
    divider();
    // status
    ctx.font = fStatus;
    status.forEach((it, k) => {
      ctx.fillStyle = it.color;
      if (k === 1) {
        // small camera glyph for the camera/privacy status
        roundRect(ctx, x - 4, cy - 7, 15, 14, 3);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + 11, cy - 1);
        ctx.lineTo(x + 17, cy - 6);
        ctx.lineTo(x + 17, cy + 6);
        ctx.lineTo(x + 11, cy + 1);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x + 6, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = COLORS.white;
      ctx.fillText(it.text, x + (k === 1 ? 26 : 22), cy + 1);
      x += (k === 1 ? 26 : 22) + ctx.measureText(it.text).width + (k < status.length - 1 ? 20 : 0);
    });
    x += gapGroup;
    divider();
    // journey stepper (same five stages as the user journey)
    ctx.font = fStep;
    stepItems.forEach((it, k) => {
      if (it.active) {
        roundRect(ctx, x, cy - 17, it.w, 34, 17);
        ctx.fillStyle = COLORS.cyan;
        ctx.fill();
        ctx.fillStyle = COLORS.navy;
        ctx.textAlign = 'center';
        ctx.fillText(it.label, x + it.w / 2, cy + 1);
      } else {
        ctx.beginPath();
        ctx.arc(x + 17, cy, 15, 0, Math.PI * 2);
        if (it.done) {
          ctx.fillStyle = COLORS.green;
          ctx.fill();
          ctx.strokeStyle = COLORS.navy;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x + 10, cy);
          ctx.lineTo(x + 15, cy + 6);
          ctx.lineTo(x + 25, cy - 6);
          ctx.stroke();
        } else {
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.textAlign = 'center';
          ctx.fillText(it.label, x + 17, cy + 1);
        }
      }
      ctx.textAlign = 'left';
      x += it.w;
      if (k < stepItems.length - 1) {
        ctx.fillStyle = it.done ? COLORS.green : 'rgba(255,255,255,0.25)';
        ctx.fillRect(x + 3, cy - 1.5, conn - 6, 3);
        x += conn;
      }
    });
  },
  paintCaption(ctx, w, h) {
    const s = this.state;
    if (!s.caption) return;
    let fs = 34;
    ctx.font = `500 ${fs}px ${FONT}`;
    while (ctx.measureText(s.caption).width + 80 > w - 20 && fs > 18) {
      fs -= 1;
      ctx.font = `500 ${fs}px ${FONT}`;
    }
    const tw = Math.min(w - 20, ctx.measureText(s.caption).width + 80);
    roundRect(ctx, (w - tw) / 2, 8, tw, h - 16, (h - 16) / 2);
    ctx.fillStyle = 'rgba(11, 24, 48, 0.8)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = TONE_COLOR[s.captionTone];
    ctx.stroke();
    ctx.fillStyle = COLORS.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.caption, w / 2, h / 2 + 1);
  }
});

/* ------------------------------------------------------------------ */
/* Gaze dwell feedback for immersive mode (ring that fills in 1.5 s)   */
/* ------------------------------------------------------------------ */

AFRAME.registerComponent('ml-gaze-ring', {
  init() {
    const ringBg = new THREE.Mesh(
      new THREE.RingGeometry(0.012, 0.018, 40),
      new THREE.MeshBasicMaterial({ color: COLORS.white, transparent: true, opacity: 0.6, depthTest: false })
    );
    this.fill = new THREE.Mesh(
      new THREE.RingGeometry(0.012, 0.018, 40, 1, Math.PI / 2, 0.0001),
      new THREE.MeshBasicMaterial({ color: COLORS.cyan, depthTest: false })
    );
    ringBg.renderOrder = this.fill.renderOrder = 40;
    this.el.object3D.add(ringBg, this.fill);
    this.start = null;
    this.el.addEventListener('fusing', () => (this.start = performance.now()));
    const reset = () => {
      this.start = null;
      this.setProgress(0);
    };
    this.el.addEventListener('mouseleave', reset);
    this.el.addEventListener('click', reset);
  },
  setProgress(p) {
    this.fill.geometry.dispose();
    this.fill.geometry = new THREE.RingGeometry(0.012, 0.018, 40, 1, Math.PI / 2, Math.max(0.0001, -Math.PI * 2 * p));
  },
  tick() {
    if (this.start !== null) this.setProgress(Math.min(1, (performance.now() - this.start) / TIMING.gazeDwellMs));
  }
});

// End of AI-generated code
