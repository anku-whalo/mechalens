// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): procedural drain hose
// (THREE.TubeGeometry along a THREE.CatmullRomCurve3) with interpolation between the
// predefined "disconnected" and "connected" configurations. No physics. Reviewed by the team.

import { HOSE, COLORS } from './config.js';

const THREE = AFRAME.THREE;

export function buildHose(sceneEl) {
  const material = new THREE.MeshStandardMaterial({ color: '#8d959c', roughness: 0.6, emissive: '#000000' });
  const connMat = new THREE.MeshStandardMaterial({ color: '#6c747b', roughness: 0.45, emissive: '#000000' });
  const group = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), material);
  tube.castShadow = true;
  const connector = new THREE.Mesh(new THREE.CylinderGeometry(HOSE.radius * 1.5, HOSE.radius * 1.5, 0.06, 20), connMat);
  connector.castShadow = true;
  group.add(tube, connector);

  // Invisible, generous hitbox around the loose end (small objects are hard to hit).
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
  );
  group.add(hit);

  const el = document.createElement('a-entity');
  el.setAttribute('id', 'hose');
  el.classList.add('clickable');
  sceneEl.appendChild(el);
  el.setObject3D('mesh', group);

  const a = HOSE.disconnected.map((p) => new THREE.Vector3(...p));
  const b = HOSE.connected.map((p) => new THREE.Vector3(...p));
  let t = 0;

  /** t = 0 → disconnected, t = 1 → connected */
  function setT(value) {
    t = value;
    const pts = a.map((p, i) => p.clone().lerp(b[i], t));
    // lift the middle a little during the move so the hose "arcs" instead of clipping
    const lift = Math.sin(Math.PI * t) * 0.12;
    pts[2].y += lift;
    pts[3].y += lift * 0.6;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
    tube.geometry.dispose();
    tube.geometry = new THREE.TubeGeometry(curve, 64, HOSE.radius, 12, false);
    const end = curve.getPoint(1);
    const tangent = curve.getTangent(1);
    connector.position.copy(end).addScaledVector(tangent, -0.02);
    connector.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    hit.position.copy(end);
  }

  function setHighlight(mode) {
    // mode: null | 'selected' | 'warn' | 'success'
    const c = mode === 'selected' ? COLORS.cyan : mode === 'warn' ? COLORS.amber : mode === 'success' ? COLORS.green : '#000000';
    const intensity = mode ? 0.55 : 0;
    [material, connMat].forEach((m) => {
      m.emissive.set(c);
      m.emissiveIntensity = intensity;
    });
  }

  function endPoint() {
    return hit.position.clone();
  }

  setT(0);
  return { el, setT, getT: () => t, setHighlight, endPoint };
}

// End of AI-generated code
