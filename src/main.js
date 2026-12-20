// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): entry point – loads A-Frame,
// registers the MechaLens components and creates the WebXR scene. Reviewed by the team.

import 'aframe';
import './ui.js';
import './flow.js';
import { POS } from './config.js';
import './style.css';

// Components must be registered before the scene is created, so the scene is built here in JS.
const c = POS.camera;
document.querySelector('#app').innerHTML = `
<a-scene
  renderer="antialias: true; colorManagement: true; toneMapping: ACESFilmic; exposure: 1.05"
  shadow="type: pcfsoft"
  light="defaultLightsEnabled: false"
  background="color: #dfe7ee"
  cursor="rayOrigin: mouse; fuse: false"
  raycaster="objects: .clickable; far: 12"
  webxr="optionalFeatures: local-floor, hand-tracking"
  xr-mode-ui="enabled: true"
  loading-screen="dotsColor: #22d3ee; backgroundColor: #0b1830"
  ml-flow>
  <a-entity id="rig" position="${c.x} 0 ${c.z}">
    <a-entity id="camera" camera="fov: 62; near: 0.03" position="0 ${c.y} 0"
      look-controls="pointerLockEnabled: false; magicWindowTrackingEnabled: false"
      wasd-controls="acceleration: 14">
      <!-- head-locked status information (always visible, also in XR) -->
      <a-entity ml-hud position="0 0 -1"></a-entity>
      <!-- gaze cursor: only active in immersive mode (1.5 s dwell) -->
      <a-entity id="gaze" position="0 0 -0.6" visible="false"
        cursor="fuse: true; fuseTimeout: 1500"
        raycaster="objects: .clickable; far: 8; enabled: false"
        ml-gaze-ring></a-entity>
    </a-entity>
    <!-- controller rays where supported -->
    <a-entity id="leftHand" laser-controls="hand: left" raycaster="objects: .clickable; far: 8; lineColor: #22d3ee; lineOpacity: 0.7"></a-entity>
    <a-entity id="rightHand" laser-controls="hand: right" raycaster="objects: .clickable; far: 8; lineColor: #22d3ee; lineOpacity: 0.7"></a-entity>
  </a-entity>
</a-scene>
<div id="help">
  <b>MechaLens</b> · drag to look · <b>WASD</b> move · <b>click</b> to select · <b>R</b> restart · <b>M</b> voice on/off
</div>`;

const scene = document.querySelector('a-scene');
scene.addEventListener('loaded', () => {
  // look slightly down at the washing machine on start
  const cam = document.querySelector('#camera');
  const lc = cam.components['look-controls'];
  if (lc) lc.pitchObject.rotation.x = -0.3;
});
// Switch from mouse selection to gaze selection inside an immersive session.
scene.addEventListener('enter-vr', () => {
  const gaze = document.querySelector('#gaze');
  gaze.setAttribute('visible', true);
  gaze.setAttribute('raycaster', 'enabled', true);
  document.querySelector('#help').style.display = 'none';
});
scene.addEventListener('exit-vr', () => {
  const gaze = document.querySelector('#gaze');
  gaze.setAttribute('visible', false);
  gaze.setAttribute('raycaster', 'enabled', false);
  document.querySelector('#help').style.display = '';
});

// End of AI-generated code
