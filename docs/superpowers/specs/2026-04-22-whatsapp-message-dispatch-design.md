# WhatsApp Message Dispatch Extension Design

## Summary

This document defines Part 2 of the Chrome Manifest V3 extension for WhatsApp Web. After the user captures and confirms group member phone numbers in Part 1, the panel transitions into a message dispatch workflow with three stages:

1. member capture and confirmation
2. message authoring
3. controlled sequential message dispatch with pause, continue, and stop

The dispatch flow is intentionally conservative. It sends one message at a time through the WhatsApp Web UI using the existing tab, keeps the message content identical for every recipient, and gives the user continuous control over progress.

## Goals

- Reuse the captured numbers from Part 1 as the recipient list for Part 2.
- Allow the user to write one plain-text message that will be sent unchanged to every captured number.
- Send messages sequentially through WhatsApp Web using the visible UI flow.
- Keep a live queue state with sent, failed, pending, paused, and stopped status.
- Allow the user to pause, continue, and stop the dispatch at any time.
- Keep the panel as the control surface for the full workflow.

## Non-Goals

- Personalized messages with placeholders.
- Parallel or bulk sending.
- Background sending after the tab is closed or switched away from WhatsApp Web.
- Automatic recovery from every possible WhatsApp UI variation.
- Guaranteeing delivery at the network or recipient level.

## User Flow

### Step 1: Capture And Confirm Members

This remains the existing behavior from Part 1:

- the user opens the `Search members` modal
- scrolls through the virtualized list
- confirms when the capture set is complete

Once confirmed, the panel leaves capture mode and transitions to message authoring mode.

### Step 2: Compose The Message

The panel shows:

- final recipient count
- a multiline message editor
- validation that the message is not empty
- a primary action to start dispatch

The message is stored in runtime state for the current session.

### Step 3: Dispatch

After the user starts dispatch:

- the panel shows queue progress
- one number is processed at a time
- the extension can be paused before the next number
- the extension can resume from the current queue position
- the extension can stop permanently and leave remaining recipients unsent

## Assumptions

The implementation is based on the following validated selectors and user-provided DOM behavior:

### New Chat Button

- selector anchor: `button[aria-label="New chat"]`
- expected behavior: clicking opens the contact/number search flow

### Search Input For Number

- selector anchor: `input[role="textbox"][aria-label="Search name or number"]`
- expected behavior: after typing a number, the search result list is filtered to the intended recipient

### Search Result Row

- validated selector: `document.querySelector('[data-testid="cell-frame-container"]')`
- expected behavior: the filtered visible result is the intended target row

### Conversation Composer

- validated selector: `document.querySelector('[data-testid="conversation-compose-box-input"]')`
- important detail: this is a `contenteditable="true"` div, not a native input

### Send Button

- selector anchor: `button[aria-label="Send"]`
- expected behavior: clicking sends the drafted message

### Iteration Rule

For every next number:

- click `New chat` again
- search for the next number
- open that chat
- write the same message
- send it

## Architecture

Part 2 extends the current content-script-only architecture rather than introducing a service worker or external automation layer. The same runtime that already owns capture state will become a small workflow engine with two major responsibilities:

- panel state management across the three steps
- queue-driven dispatch automation through WhatsApp Web DOM interactions

The system should stay modular. DOM selectors and UI actions for dispatch must live in dedicated helpers rather than being embedded directly in the top-level runtime loop. WhatsApp selectors are expected to drift over time, so these boundaries are necessary for maintenance.

## Components

### 1. Workflow State Layer

The runtime should manage the active step:

- `capture`
- `compose`
- `dispatch`

This is separate from the dispatch execution state, because the user may be on the dispatch step without currently sending.

### 2. Dispatch Queue Layer

The queue owns:

- the ordered recipient list
- current index
- current execution state
- per-recipient result records

Suggested execution states:

- `idle`
- `ready`
- `sending`
- `paused`
- `completed`
- `stopped`

Suggested per-recipient states:

- `pending`
- `sending`
- `sent`
- `failed`
- `skipped`

### 3. WhatsApp Dispatch Selectors

Dispatch-specific DOM helpers should cover:

- finding the `New chat` button
- finding the search input
- finding the visible search result row
- finding the conversation compose box
- finding the `Send` button

These selectors should be centralized in a dedicated module separate from Part 1 capture selectors.

### 4. WhatsApp Action Helpers

Action helpers should wrap the UI interactions:

- `openNewChatSearch()`
- `fillSearchNumber(number)`
- `openRecipientConversation()`
- `fillComposeMessage(message)`
- `clickSend()`

Each helper should wait for the expected target element to appear instead of assuming immediate DOM readiness.

### 5. Panel Step Rendering

The floating panel should evolve by step:

#### Capture Step

- current member count
- confirm capture
- clear capture

#### Compose Step

- fixed member count
- message textarea
- start dispatch button
- back option if needed

#### Dispatch Step

- sent / failed / pending counters
- currently processing number
- pause button
- continue button when paused
- stop button
- copy/export results if desired later

## Data Model

Suggested runtime state:

```ts
type WorkflowStep = 'capture' | 'compose' | 'dispatch';

type DispatchStatus =
  | 'idle'
  | 'ready'
  | 'sending'
  | 'paused'
  | 'completed'
  | 'stopped';

type RecipientResultStatus =
  | 'pending'
  | 'sending'
  | 'sent'
  | 'failed'
  | 'skipped';

type RecipientResult = {
  number: string;
  status: RecipientResultStatus;
  error: string | null;
};

type DispatchState = {
  step: WorkflowStep;
  message: string;
  status: DispatchStatus;
  currentIndex: number;
  recipients: RecipientResult[];
};
```

Derived values:

- `totalRecipients`
- `sentCount`
- `failedCount`
- `pendingCount`
- `currentRecipient`

## Dispatch Strategy

### Sequential Sending

The extension should process exactly one recipient at a time. This is the recommended approach because it:

- keeps control logic simple
- makes pause and stop semantics deterministic
- reduces the chance of UI races
- makes failures attributable to a single recipient step

### Conservative Timing

The extension should not blast through the queue as fast as the DOM allows. It should introduce small waits between phases:

- after opening `New chat`
- after typing the number
- after opening the conversation
- after filling the contenteditable composer
- after clicking `Send`

The goal is not stealth, but stability. Small controlled waits reduce race conditions and make pause/stop safer.

### Pause Semantics

Pause should be cooperative, not interruptive. The extension should:

- finish the current low-level DOM action safely if already in progress
- stop before starting the next recipient

This avoids leaving the UI in a half-typed or half-clicked state.

### Stop Semantics

Stop should:

- prevent any future recipients from being processed
- preserve already collected results
- mark remaining untouched recipients as still pending or explicitly stopped, depending on chosen UI wording

The spec recommends preserving untouched rows as `pending` and exposing the global state as `stopped`.

## DOM Interaction Design

### Opening A Recipient

Recommended flow:

1. find and click `button[aria-label="New chat"]`
2. wait for `input[role="textbox"][aria-label="Search name or number"]`
3. clear any previous search value
4. type the canonical phone number
5. wait for the visible result row
6. click the row to open the conversation

### Writing The Message

The composer is a `contenteditable` div, not a native input. The implementation should treat it as rich editable content:

- focus the compose element
- insert text using DOM-safe interaction rather than assuming `.value`
- dispatch input-related events if the WhatsApp UI requires them

This is a key risk area and should be verified manually against the live app.

### Sending

Recommended primary send path:

- locate `button[aria-label="Send"]`
- verify it is enabled
- click it

Fallback behavior such as simulating `Enter` can be considered later, but should not be the primary design for the first version.

## Success Criteria Per Recipient

For the first version, a recipient can be marked `sent` when:

- the conversation opened successfully
- the message was inserted into the composer
- the send button was clicked without immediate UI failure

This is intentionally defined as UI-level submission success, not guaranteed message delivery.

A recipient should be marked `failed` when any of the required steps times out or cannot find the expected DOM target.

## Error Handling

The dispatch flow should explicitly handle:

- `New chat` button not found
- search input not found
- result row not found for the target number
- conversation composer not found
- message insertion failure into the contenteditable div
- send button not found or disabled
- timeout while waiting for the next expected UI state

Failures should be isolated to the current recipient so the queue can continue unless the user pauses or stops.

## Panel Behavior

### Compose Mode

The panel should display:

- final captured count from Part 1
- a textarea for the message
- a character-preserving draft view
- a disabled `Start dispatch` button until the message has non-whitespace content

### Dispatch Mode

The panel should display:

- total recipients
- sent count
- failed count
- pending count
- current number being processed
- global dispatch state
- pause / continue / stop controls

The current panel should remain compact, but the information hierarchy should clearly favor progress and control.

## Testing Strategy

Because DOM automation is involved, testing should be split into pure logic and controlled DOM tests.

### Unit Tests

Test pure workflow logic for:

- queue initialization from captured numbers
- state transitions
- pause, continue, and stop behavior
- per-recipient result updates

### DOM Integration Tests

Use jsdom-based tests for:

- locating dispatch elements with the validated selectors
- sequencing through the DOM helper calls
- panel transitions between steps

### Manual Verification

Manual checks in WhatsApp Web should validate:

- the panel transitions from capture to compose after confirmation
- the same message is sent to each intended number
- pause stops before the next recipient
- continue resumes correctly
- stop prevents further sends
- failures are counted without crashing the queue

## Risks

- WhatsApp DOM structure may change at any time.
- The `contenteditable` message composer may require more than simple text insertion.
- Search result ambiguity could appear if the search UI changes behavior.
- Aggressive sending behavior may create account or platform risk even when the code works technically.

## Recommended Next Step

Write a dedicated implementation plan for Part 2 that:

- extends the current runtime without breaking Part 1 capture
- introduces a workflow step machine
- adds dispatch selectors and action helpers
- adds queue state management
- updates the panel for compose and dispatch phases
- covers queue logic and DOM helpers with tests before implementation
