# MechaLens: WebXR prototype (HCI HA3, Group F)

**Live demo:** https://claude.ai/artifact/7q2zguU9qwXZBa3RAx3BYv (hosted build of this code)  ·  **Run locally:** see below

## Quick start
- **Windows:** double-click `START-Windows.bat`
- **Mac:** double-click `START-Mac.command` (first time: right-click → Open)

Both install everything on the first run (needs [Node.js](https://nodejs.org)) and open the prototype in your browser.

**30-second recording:** `MechaLens_30s_demo.mp4` (in the submission)

MechaLens is a smart-glasses assistant set in 2032. It helps people find and fix simple mechanical problems themselves. This prototype shows the **core interaction** from our persona and user journey (Deliverable 2): **Daniel Weber** (42, office administrator, Berlin) uses it to fix a leaking washing machine whose drain hose has come loose.

The prototype is an A-Frame WebXR scene. A simulated bathroom stands in for the "real world" seen through the glasses, and the MechaLens interface sits on top of it as augmentation. AI diagnosis, camera recognition and contacting a professional are **simulated**. The disconnected-hose scenario is an illustration only. It is **not** verified repair guidance.

## The red thread: same stages as our user journey

| Journey stage (D2) | Prototype state | What Daniel does |
|---|---|---|
| 1 Notice | `notice` → `prompt` | Sees the puddle and E20 error. Selects the washing machine: *Start inspection / Private mode / Dismiss* |
| 2 Assess | `permission` → `scanning` → `diagnosis` / `why` | Allows the camera for this session only and watches the scan. Gets *Possible drainage issue, cause not confirmed*. Options: *Why? / ↻ Scan again / Fix myself / Expert help* |
| 3 Prepare (Step 1 of 3) | `prepare` | Selects the bucket, then the green target. In reality Daniel carries it; in the prototype the click stands in for his hands and MechaLens confirms "Bucket detected". Then **✓ Done** (label from our sketch) |
| 4 Repair (Step 2 of 3) | `repair` | Selects the loose hose end, then the green wall drain. Daniel pushes the hose on (the click stands in for his hands); MechaLens confirms the connection (800 ms animation) |
| 5 Verify (Step 3 of 3) | `verify` → `verifyAsk` | *Start test* (2 s): the drops stop, the puddle fades, E20 turns into OK. *Resolved / Still leaking* |
| Expert hand-off | `expert` → `expertSent` | Reviews the drafted message, switches between versions with *Edit*, then *Send* (simulated) or *Cancel* |

Pain-point markers from D2 and how the prototype addresses them:
- **(A) Privacy:** permission is asked first. A camera indicator is always visible in the HUD. *Private mode* dims everything not needed for the task. *Stop inspection* is always available.
- **(B) Uncertain advice:** *cause not confirmed* and a confidence level are shown. *Why?* lists the evidence, and E20 is presented as a hint, not as proof. *Recheck* repeats the scan. *Still leaking* and *Expert help* are always offered.
- **(C) Interruption:** a **persistent control bar** sits above the panel on every screen: *← (back arrow, top left)*, *Pause/Resume*, *Help* and a *speaker icon* for mute/unmute. Repeat was dropped after team review, because it duplicated Back. Pause blocks any progress. Nothing moves on without Daniel's confirmation.

## Controls

| Desktop | Immersive (WebXR, e.g. Meta Quest 3S) |
|---|---|
| Drag the mouse to look, **WASD** to move | Head tracking |
| **Click** to select objects and buttons | **Gaze dwell 1.5 s** with a filling ring, or **controller ray + trigger** |
| **R** restarts the demo, **M** turns voice on/off | VR button bottom right |

Spoken guidance uses the browser's SpeechSynthesis API and is optional. Every instruction is also shown as a caption, which serves as the text fallback.

## Run locally

```bash
npm install
npm run dev       # http://localhost:5173 (also on your LAN IP for the headset)
npm run build     # static build in dist/
npm run preview
```

`vite.config.js` uses `base: './'`, so the build works under any sub-path, including GitHub Pages. `.github/workflows/deploy.yml` publishes the site automatically on every push to `main`. To enable it: *Settings → Pages → Source: GitHub Actions*.

## Project structure

| File | Purpose |
|---|---|
| `src/config.js` | All positions, colours, hose control points and durations in one place |
| `src/environment.js` | Procedural bathroom and fixtures (washing machine, sink, toilet, bucket, drain, puddle) |
| `src/hose.js` | Drain hose: `TubeGeometry` along a `CatmullRomCurve3`, interpolated between two configurations |
| `src/ui.js` | Spatial UI: canvas-rendered panels and buttons, markers, head-locked HUD, gaze ring, tweens |
| `src/flow.js` | Workflow state machine and all interactions (bucket/hose animations, pause/back/repeat/help, private mode, expert hand-off) |
| `src/speech.js` | Optional speech output |
| `src/main.js` | Scene setup (camera, cursor/gaze/controller rays) |

## AI declaration (short)

**AI tools were used.** All files in `src/` (except the generated `src/models.js`), plus `index.html`, `tools/embed-models.mjs`, `vite.config.js`, the GitHub workflow and these docs, were generated with **Claude (Anthropic, model `claude-opus-5-5`, via the Claude app's agent mode) on 2026-12-20**, based on our group's specification prompt (written by the group with help from ChatGPT). ChatGPT/Codex (version not known) was also used by a group member for a parallel prototype, from which only the 3D model choice was reused. Code, texts and flow were reviewed and tested by Anton and Aryan (desktop browser, no headset test). Every AI-generated file is marked with `AI-generated (…)` at the start and `End of AI-generated code` at the end. **We** wrote the persona, user journey, sketches and interaction concept (Deliverables 1–2), defined the requirements, reviewed the code, tested the flow and chose the design. See **[AI.md](AI.md)** for the approach, prompts, testing and what still needs human checking. Third-party code (A-Frame, three.js, Vite) is not AI-generated. The four 3D models are CC0 assets by Kenney and Quaternius (see [ASSET_CREDITS.md](ASSET_CREDITS.md)). They were selected and downloaded by a group member with help from ChatGPT/Codex.
