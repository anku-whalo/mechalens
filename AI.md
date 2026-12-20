# AI use – MechaLens (HCI HA3, Group F)

## Tools
| Tool | Version | Date | What for |
|---|---|---|---|
| Claude (Anthropic) | claude-opus-5-5 | 20.12.2026 | Wrote the prototype code, these docs, the screen recording and a first draft of the slides |
| ChatGPT (OpenAI) | unknown | 20.12.2026 | Helped us write the prompt for the prototype |
| Codex (OpenAI) | unknown | 20.12.2026 | Parallel test version by a group member. We only kept the choice of the four 3D models from it, no code |


## How we worked
1. We wrote one long prompt with our scenario, the steps from our user journey, the UI rules and the tech stack (A-Frame, Vite, no backend). Full prompt: `docs/prompt.txt`.
2. Claude built the prototype from it and clicked through it automatically in a browser to find bugs.
3. We tested it ourselves, compared it with the Codex version and gave feedback. Claude then changed it.

## What we changed after our own testing
- Back and Pause moved into one fixed bar on every screen, with Back at the top left. Before, they were mixed in with the other buttons.
- "Recheck" was unclear, so it became "Scan again".
- We removed "Repeat" because it did the same as Back.
- We simplified the header: only the logo, "Camera on" instead of "Camera on (session)", and icons for Back and Mute.
- We fixed texts that sounded as if the bucket moves by itself. Now Daniel does it and the glasses only show where and confirm it.
- We used the same words as in our sketch, for example "Done" instead of "Continue".

## Problems we ran into
- Some bugs on load and clicks that did not register. Claude fixed them after its test runs.
- 3D models could not be downloaded in Claude's environment, so we used the models from the Codex version (CC0, see `ASSET_CREDITS.md`).

## Which files are AI-generated
All code in `src/`, plus `index.html`, `vite.config.js`, `tools/embed-models.mjs`, the two START scripts and the docs. Each file is marked at the start and end, for example:
`// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): … (reviewed by the team)` … `// End of AI-generated code`.
`src/models.js` only contains the converted 3D model files.

## What we checked ourselves
Anton and Aryan clicked through the whole flow in the browser, read all texts and checked the AI labels in the code. We did not test on a VR headset.