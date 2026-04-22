# WhatsApp Group Members Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Chrome Manifest V3 extension for WhatsApp Web that captures visible group member phone numbers while the user scrolls the "Search members" modal, deduplicates them, and shows a small floating counter with confirmation and copy actions.

**Architecture:** The extension will run entirely from a content script on `web.whatsapp.com`, with a small in-page floating panel. Core logic is split into selector helpers, normalization/deduplication utilities, a collector runtime, and the panel UI. Build output is emitted to a `dist/` folder, and pure logic is covered with unit tests.

**Tech Stack:** Vanilla JavaScript, Chrome Manifest V3, esbuild for bundling, Vitest with jsdom for tests.

---

### Task 1: Project Scaffold And Tooling

**Files:**
- Create: `package.json`
- Create: `scripts/build.mjs`
- Create: `vitest.config.js`
- Create: `manifest.json`
- Create: `README.md`

- [ ] **Step 1: Write the failing smoke test plan target**

Define the first verification target as a test command that currently cannot run because the project has no package metadata or test runner.

- [ ] **Step 2: Add package metadata and scripts**

Create `package.json` with `build` and `test` scripts and dev dependencies for `esbuild`, `vitest`, and `jsdom`.

- [ ] **Step 3: Add build script and Vitest config**

Create `scripts/build.mjs` to bundle `src/content-script/index.js` and `src/content-script/styles.css` into `dist/`, and create `vitest.config.js` with jsdom environment.

- [ ] **Step 4: Add extension manifest and project readme**

Create `manifest.json` with Chrome MV3 config for `web.whatsapp.com`, and a short `README.md` with local load instructions.

- [ ] **Step 5: Install dependencies**

Run: `npm install`
Expected: package lock created and install exits with code 0.

### Task 2: Core Parsing And Deduplication Utilities With TDD

**Files:**
- Create: `src/core/selectors.js`
- Create: `src/core/phone.js`
- Create: `src/core/collector.js`
- Test: `tests/core/phone.test.js`
- Test: `tests/core/collector.test.js`

- [ ] **Step 1: Write the failing normalization tests**

Create tests covering:
- canonical key generation from spaced and dashed phone numbers
- rejecting empty/non-phone content
- stable deduplication keys

- [ ] **Step 2: Run normalization tests to verify they fail**

Run: `npm test -- tests/core/phone.test.js`
Expected: FAIL because the phone utility module does not exist yet.

- [ ] **Step 3: Implement minimal phone utility**

Create helpers to:
- detect candidate phone text
- normalize display values
- generate canonical dedupe keys

- [ ] **Step 4: Run normalization tests to verify they pass**

Run: `npm test -- tests/core/phone.test.js`
Expected: PASS.

- [ ] **Step 5: Write the failing collector tests**

Create tests covering:
- adding visible numbers into a set
- ignoring duplicates
- returning sorted final values
- freezing capture after confirmation

- [ ] **Step 6: Run collector tests to verify they fail**

Run: `npm test -- tests/core/collector.test.js`
Expected: FAIL because the collector implementation does not exist yet.

- [ ] **Step 7: Implement minimal collector**

Create collector state and methods for:
- `scanTexts(...)`
- `confirm()`
- `clear()`
- `getCount()`
- `getNumbers()`

- [ ] **Step 8: Run collector tests to verify they pass**

Run: `npm test -- tests/core/collector.test.js`
Expected: PASS.

### Task 3: WhatsApp DOM Selectors And Extraction With TDD

**Files:**
- Modify: `src/core/selectors.js`
- Test: `tests/core/selectors.test.js`

- [ ] **Step 1: Write the failing selector extraction tests**

Create HTML fixtures in jsdom covering:
- modal detection via `[data-testid="confirm-popup"][aria-label="Search members"]`
- extraction from `span[title^="+"]`
- extraction from `[aria-colindex="1"] span[dir="auto"]`
- duplicate visible matches in one scan

- [ ] **Step 2: Run selector tests to verify they fail**

Run: `npm test -- tests/core/selectors.test.js`
Expected: FAIL because selector helpers are incomplete.

- [ ] **Step 3: Implement minimal selector helpers**

Implement helpers to:
- find the members modal
- query visible number nodes using the validated selector
- return raw visible texts from the current modal

- [ ] **Step 4: Run selector tests to verify they pass**

Run: `npm test -- tests/core/selectors.test.js`
Expected: PASS.

### Task 4: Floating Panel UI

**Files:**
- Create: `src/content-script/panel.js`
- Create: `src/content-script/styles.css`
- Test: `tests/content-script/panel.test.js`

- [ ] **Step 1: Write the failing panel tests**

Create tests covering:
- panel mount
- count rendering
- status rendering
- button presence

- [ ] **Step 2: Run panel tests to verify they fail**

Run: `npm test -- tests/content-script/panel.test.js`
Expected: FAIL because the panel module does not exist yet.

- [ ] **Step 3: Implement minimal panel renderer**

Render a floating UI with:
- title
- live count
- capture status
- buttons for confirm, copy, and clear

- [ ] **Step 4: Add panel styling**

Add a compact, fixed-position style that is visible but unobtrusive on WhatsApp Web.

- [ ] **Step 5: Run panel tests to verify they pass**

Run: `npm test -- tests/content-script/panel.test.js`
Expected: PASS.

### Task 5: Content Script Runtime Integration

**Files:**
- Create: `src/content-script/index.js`
- Modify: `manifest.json`
- Test: `tests/content-script/runtime.test.js`

- [ ] **Step 1: Write the failing runtime tests**

Create tests covering:
- modal detection
- scanning visible numbers into the collector
- observer-triggered rescans
- frozen state after confirmation

- [ ] **Step 2: Run runtime tests to verify they fail**

Run: `npm test -- tests/content-script/runtime.test.js`
Expected: FAIL because the runtime wiring does not exist yet.

- [ ] **Step 3: Implement runtime bootstrap**

Wire together:
- modal detection
- DOM observation
- selector extraction
- collector updates
- panel callbacks

- [ ] **Step 4: Implement clipboard copy behavior**

Add copy handling that writes the final sorted numbers joined by newlines.

- [ ] **Step 5: Run runtime tests to verify they pass**

Run: `npm test -- tests/content-script/runtime.test.js`
Expected: PASS.

### Task 6: End-To-End Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: all tests pass with exit code 0.

- [ ] **Step 2: Run the production build**

Run: `npm run build`
Expected: `dist/` contains the bundled content script, stylesheet, and manifest assets with exit code 0.

- [ ] **Step 3: Document manual validation**

Update `README.md` with:
- how to load the unpacked extension
- how to open WhatsApp Web
- how to validate live count, confirmation, copy, and clear

- [ ] **Step 4: Re-run build after docs-sensitive changes if needed**

Run: `npm run build`
Expected: build still exits with code 0.
