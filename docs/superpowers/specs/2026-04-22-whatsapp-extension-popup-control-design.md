# WhatsApp Extension Popup Control Design

## Summary

This document defines a UX and architecture migration for the current Chrome Manifest V3 WhatsApp Web extension. The existing in-page floating panel will be removed and replaced by a standard Chrome extension popup opened from the browser toolbar icon.

The content script will remain the execution engine. It will continue to own member capture, message composition state, dispatch queue execution, and pause/continue/stop behavior inside the WhatsApp Web tab. The popup becomes a control and visualization layer only. Closing the popup must not interrupt capture or dispatch.

## Goals

- Remove the in-page floating panel from WhatsApp Web.
- Show the extension UI only when the user clicks the extension icon in Chrome.
- Keep capture and dispatch running normally even when the popup is closed.
- Reopen the popup at any time and show the live state of the active WhatsApp tab.
- Let the popup send commands to the active WhatsApp tab for:
  - confirm capture
  - clear capture
  - update message
  - start dispatch
  - pause dispatch
  - continue dispatch
  - stop dispatch

## Non-Goals

- Move capture or dispatch execution into the popup.
- Require the popup to stay open while the queue is running.
- Support multiple WhatsApp tabs in one aggregated dashboard in the first version.
- Add persistent cloud sync or cross-browser state sharing.

## User Flow

### Opening The Extension

1. The user opens WhatsApp Web in Chrome.
2. The content script starts normally and tracks capture and dispatch state in the tab.
3. The user clicks the extension icon in the Chrome toolbar.
4. Chrome opens `popup.html` below the extension icon in the upper-right browser chrome area.
5. The popup reads the state from the active WhatsApp tab and renders the correct step view.

### While The Popup Is Closed

- capture can continue inside the tab
- dispatch can continue inside the tab
- queue progress continues to update in the content script

The popup is a window into state, not the owner of state.

### Reopening The Popup

When the user reopens the popup during capture or dispatch, the popup should query the active tab and immediately render:

- current workflow step
- captured member count
- current message draft
- dispatch status
- sent / failed / pending counts
- current recipient if dispatch is active

## Architecture

The architecture is split into two surfaces with a message boundary:

### 1. Content Script

Runs on `https://web.whatsapp.com/*` and owns:

- member capture observation
- captured number set
- workflow step state
- dispatch queue
- DOM automation for message sending
- serializable status snapshot for the popup

### 2. Popup

Runs only when the user clicks the extension icon and owns:

- rendering the current state snapshot
- collecting user input such as message text
- sending commands to the active WhatsApp tab

### 3. Message Contract

Popup and content script communicate via Chrome extension messaging. The content script must expose a small message API rather than leaking internal runtime objects.

## Manifest Changes

The extension manifest should be updated to:

- add `action.default_popup = "popup.html"`
- include popup assets in the build output
- keep the existing content script on `web.whatsapp.com`

No background service worker is required for this migration.

## State Ownership

The current runtime state remains in the content script. The popup must never become the source of truth.

Suggested content-script-owned state:

```ts
type WorkflowStep = 'capture' | 'compose' | 'dispatch';

type ContentScriptState = {
  step: WorkflowStep;
  capture: {
    count: number;
    numbers: string[];
    status: string;
  };
  compose: {
    message: string;
    canStart: boolean;
  };
  dispatch: {
    status: 'idle' | 'ready' | 'sending' | 'paused' | 'completed' | 'stopped' | null;
    totalCount: number;
    sentCount: number;
    failedCount: number;
    pendingCount: number;
    currentRecipient: string | null;
  };
};
```

The popup should only render a serialized snapshot of this state.

## Message Protocol

The first version should define a narrow message contract.

### Popup To Content Script

- `GET_STATE`
- `CONFIRM_CAPTURE`
- `CLEAR_CAPTURE`
- `SET_MESSAGE`
- `START_DISPATCH`
- `PAUSE_DISPATCH`
- `RESUME_DISPATCH`
- `STOP_DISPATCH`

### Content Script To Popup

The popup can operate request-response style in the first version. After every command, it can request the newest snapshot again.

Optional future enhancement:

- tab-to-popup push updates via long-lived port connection

That is not required for the first version if polling or request-after-command is sufficient.

## Popup Views

The popup should render the same three logical steps as the old panel, but inside `popup.html`.

### Step 1: Capture View

Displays:

- captured member count
- capture status text
- button `Confirm capture`
- button `Copy numbers`
- button `Clear`

### Step 2: Compose View

Displays:

- captured member count
- one textarea for the fixed message
- disabled/enabled `Start dispatch` button depending on message validity

### Step 3: Dispatch View

Displays:

- dispatch status
- sent / failed / pending counters
- current recipient
- `Pause`, `Continue`, and `Stop` controls depending on queue state

The popup should preserve the WhatsApp-inspired visual language already established in the current CSS, but sized appropriately for a Chrome extension popup.

## Runtime Refactor Requirements

The current content script runtime is tightly coupled to `createFloatingPanel(...)`. This migration requires:

- removing the direct dependency on the in-page panel renderer
- extracting state serialization into a dedicated helper
- exposing explicit command handlers
- keeping the dispatch loop independent from popup lifecycle

The runtime should become UI-agnostic. It should own state transitions and expose them through messages.

## Popup Lifecycle Design

The popup is ephemeral. Chrome destroys it when closed, so the design must assume:

- local popup component state is disposable
- every popup open must bootstrap from the active tab state
- any in-progress dispatch must already be running in the content script

This is the main reason the popup cannot own the queue.

## Error Handling

The popup should handle these cases cleanly:

- no active tab
- active tab is not `web.whatsapp.com`
- active tab has no content script state yet
- command fails because the queue is in the wrong state

Recommended behavior:

- show a simple “Open WhatsApp Web in the active tab” message when the popup cannot connect
- disable irrelevant actions when the current state does not allow them

## Testing Strategy

### Unit Tests

Test:

- content-script message handlers
- state snapshot serialization
- popup rendering logic for each step
- popup command dispatch helpers

### Integration Tests

Test:

- popup requesting state from a mocked content script bridge
- command round-trips updating the rendered popup
- dispatch continues in runtime even when popup is recreated between calls

### Manual Verification

Manual checks should confirm:

- no panel is injected into the WhatsApp page
- clicking the extension icon opens the popup under the Chrome toolbar icon
- closing the popup does not interrupt dispatch
- reopening the popup shows the latest live state
- pause, continue, and stop commands still work from the popup

## Risks

- popup-to-tab messaging can fail when the active tab is not WhatsApp Web
- popup lifecycle is short-lived, so stale assumptions about local state will break UX
- the current runtime needs a real decoupling from the in-page panel rather than a superficial rename

## Recommended Next Step

Write an implementation plan that:

- adds popup assets and manifest wiring
- replaces in-page panel rendering with popup rendering
- introduces a message API between popup and content script
- refactors runtime into a UI-agnostic state engine
- preserves Part 1 and Part 2 behavior while changing only the visualization/control surface
