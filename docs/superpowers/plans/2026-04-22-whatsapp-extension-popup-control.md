# WhatsApp Extension Popup Control Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the in-page floating panel with a Chrome extension popup while keeping capture and dispatch running inside the WhatsApp Web tab even when the popup is closed.

**Architecture:** The content script becomes a UI-agnostic runtime that owns capture, compose state, dispatch queue, and DOM automation. A new popup reads serialized state from the active WhatsApp tab and sends commands back through Chrome messaging.

**Tech Stack:** Vanilla JavaScript, Chrome Manifest V3, esbuild, Vitest with jsdom.

---

### Task 1: Runtime Message Boundary

**Files:**
- Modify: `src/content-script/index.js`
- Create: `src/content-script/runtime-state.js`
- Test: `tests/content-script/runtime.test.js`

- [ ] **Step 1: Write failing runtime tests for serializable state snapshots and command handling without any in-page UI**
- [ ] **Step 2: Run `npm test -- tests/content-script/runtime.test.js` and verify it fails**
- [ ] **Step 3: Refactor the runtime to expose `GET_STATE`, `CONFIRM_CAPTURE`, `COPY_NUMBERS`, `CLEAR_CAPTURE`, `SET_MESSAGE`, `START_DISPATCH`, `PAUSE_DISPATCH`, `RESUME_DISPATCH`, and `STOP_DISPATCH`**
- [ ] **Step 4: Register the Chrome message handler in the content script and keep the dispatch loop independent from popup lifecycle**
- [ ] **Step 5: Re-run `npm test -- tests/content-script/runtime.test.js` and verify it passes**

### Task 2: Popup UI

**Files:**
- Create: `src/popup/index.js`
- Create: `src/popup/popup.css`
- Create: `src/popup/popup.html`
- Test: `tests/popup/popup.test.js`

- [ ] **Step 1: Write failing popup tests for capture, compose, dispatch, and unavailable-tab states**
- [ ] **Step 2: Run `npm test -- tests/popup/popup.test.js` and verify it fails**
- [ ] **Step 3: Implement popup rendering and command dispatch to the active WhatsApp tab**
- [ ] **Step 4: Poll or refresh state after commands so reopening the popup shows the live queue state**
- [ ] **Step 5: Re-run `npm test -- tests/popup/popup.test.js` and verify it passes**

### Task 3: Remove In-Page Panel Wiring

**Files:**
- Delete: `src/content-script/panel.js`
- Delete: `src/content-script/styles.css`
- Delete: `tests/content-script/panel.test.js`

- [ ] **Step 1: Remove the floating panel module and its tests**
- [ ] **Step 2: Remove in-page CSS injection from the extension entrypoints**
- [ ] **Step 3: Re-run the targeted runtime tests to verify no panel dependency remains**

### Task 4: Manifest And Build

**Files:**
- Modify: `manifest.json`
- Modify: `scripts/build.mjs`

- [ ] **Step 1: Add `action.default_popup` and keep the content script on `web.whatsapp.com`**
- [ ] **Step 2: Bundle popup JavaScript and copy popup HTML and CSS into `dist/`**
- [ ] **Step 3: Remove any obsolete content-script CSS output**

### Task 5: Documentation And Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update usage instructions to explain the popup-only control flow**
- [ ] **Step 2: Run `npm test` and verify all tests pass**
- [ ] **Step 3: Run `npm run build` and verify popup assets are emitted in `dist/`**
