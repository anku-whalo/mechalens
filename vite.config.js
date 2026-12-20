// MechaLens — HCI HA3, Group F.
// AI-generated (Claude, Anthropic, model claude-opus-5-5, 2026-12-20): Vite config.
// base './' makes the build work under any sub-path (e.g. GitHub Pages /mechalens/).
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: true },
  build: { chunkSizeWarningLimit: 3000, copyPublicDir: false } // models are embedded via src/models.js
});
// End of AI-generated code
