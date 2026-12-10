# AGENTS.md

Lean operational guide for AI agents working on the `open-psgc-api` codebase.

## Project Overview
Philippine Standard Geographic Code (PSGC) API. Converts raw CSV data into static JSON and HTML endpoints under `public/`.

## Tech Stack & Commands
- **Runtime:** Node.js
- **Testing:** `npm test` (Jest)
- **Local Dev:** `npm start` (serves `public/`)
- **Data Generation:**
  - `npm run build` (`index.js`)

## Codebase Structure
- `src/`: Core transformation & writer logic (`psgcTransformer.js`, `psgcWriter.js`)
- `tests/`: Jest test suites (`psgc.test.js`)
- `public/`: Output directory for generated static JSON / HTML API endpoints

## Guidelines for Agents
1. **Tests:** Run `npm test` to verify changes. Add unit tests for new functionality in `tests/`.
2. **Code Style:** Keep changes minimal, clean, and consistent with existing CommonJS modules and functional patterns (e.g. Ramda).
3. **Validation:** Always verify builds and test runs before completing tasks.
