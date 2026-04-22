# WhatsApp Message Dispatch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the current WhatsApp Web Chrome extension with a second phase that composes one fixed message and sends it sequentially to all captured numbers with pause, continue, and stop controls.

**Architecture:** The current content-script runtime will be extended into a three-step workflow (`capture`, `compose`, `dispatch`). The new work is split into a dispatch queue state module, WhatsApp dispatch selectors and DOM action helpers, a panel renderer that supports all workflow steps, and a runtime coordinator that bridges capture and dispatch safely.

**Tech Stack:** Vanilla JavaScript, Chrome Manifest V3, esbuild, Vitest with jsdom.

---

### Task 1: Dispatch Queue State

**Files:**
- Create: `src/core/dispatch-queue.js`
- Test: `tests/core/dispatch-queue.test.js`

- [ ] **Step 1: Write the failing queue tests**
- [ ] **Step 2: Run `npm test -- tests/core/dispatch-queue.test.js` and verify it fails**
- [ ] **Step 3: Implement queue state transitions for message, start, pause, resume, stop, sent, and failed**
- [ ] **Step 4: Re-run `npm test -- tests/core/dispatch-queue.test.js` and verify it passes**

### Task 2: WhatsApp Dispatch DOM Helpers

**Files:**
- Create: `src/core/dispatch-selectors.js`
- Create: `src/content-script/dispatcher.js`
- Test: `tests/core/dispatch-selectors.test.js`
- Test: `tests/content-script/dispatcher.test.js`

- [ ] **Step 1: Write the failing selector and dispatcher tests**
- [ ] **Step 2: Run `npm test -- tests/core/dispatch-selectors.test.js tests/content-script/dispatcher.test.js` and verify it fails**
- [ ] **Step 3: Implement selector helpers for New chat, search input, result row, compose box, and send button**
- [ ] **Step 4: Implement DOM actions to open a chat, type a number, write into the contenteditable composer, and click Send**
- [ ] **Step 5: Re-run `npm test -- tests/core/dispatch-selectors.test.js tests/content-script/dispatcher.test.js` and verify it passes**

### Task 3: Multi-Step Panel

**Files:**
- Modify: `src/content-script/panel.js`
- Modify: `src/content-script/styles.css`
- Modify: `tests/content-script/panel.test.js`

- [ ] **Step 1: Write the failing panel tests for capture, compose, and dispatch steps**
- [ ] **Step 2: Run `npm test -- tests/content-script/panel.test.js` and verify it fails**
- [ ] **Step 3: Implement panel rendering for the three workflow steps**
- [ ] **Step 4: Update the styling without breaking the existing WhatsApp-aligned visual direction**
- [ ] **Step 5: Re-run `npm test -- tests/content-script/panel.test.js` and verify it passes**

### Task 4: Runtime Workflow Integration

**Files:**
- Modify: `src/content-script/index.js`
- Modify: `tests/content-script/runtime.test.js`

- [ ] **Step 1: Write the failing runtime tests for transition from capture to compose to dispatch**
- [ ] **Step 2: Run `npm test -- tests/content-script/runtime.test.js` and verify it fails**
- [ ] **Step 3: Integrate the queue, panel, and dispatcher into a step-based runtime**
- [ ] **Step 4: Implement pause, continue, and stop as cooperative controls**
- [ ] **Step 5: Re-run `npm test -- tests/content-script/runtime.test.js` and verify it passes**

### Task 5: Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update manual validation instructions for Part 2**
- [ ] **Step 2: Run `npm test` and verify all tests pass**
- [ ] **Step 3: Run `npm run build` and verify the extension still bundles**
