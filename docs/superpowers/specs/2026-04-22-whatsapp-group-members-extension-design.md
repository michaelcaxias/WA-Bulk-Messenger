# WhatsApp Group Members Chrome Extension Design

## Summary

This document defines a Chrome Manifest V3 extension for WhatsApp Web that captures group member phone numbers while the user manually scrolls the "Search members" modal. The extension does not attempt to force scrolling or scrape off-screen rows in one pass; instead, it incrementally accumulates numbers from the currently rendered rows in the virtualized list and deduplicates them.

The extension includes a small in-page floating view that shows the number of captured members, indicates capture state, and lets the user confirm when scrolling is complete.

## Goals

- Capture visible group member phone numbers from the WhatsApp Web "Search members" modal.
- Keep accumulating results as the user scrolls through the virtualized member list.
- Avoid duplicates across DOM recycling and repeated renders.
- Show a small always-visible counter while capture is happening.
- Let the user explicitly confirm when capture is complete.
- Let the user copy the final list of captured numbers.

## Non-Goals

- Automatically scroll the member list.
- Guarantee complete capture without user confirmation.
- Recover hidden numbers when WhatsApp renders only display names.
- Sync captured data across devices or browsers.
- Support browsers other than Chrome in the initial version.

## User Flow

1. The user opens WhatsApp Web and enters a group.
2. The user opens the "Search members" modal.
3. The extension detects the modal and starts observing the visible member rows.
4. As the user scrolls, the extension re-scans the visible rows and adds newly seen numbers to its internal set.
5. The floating extension view shows the live count of captured members.
6. When the user believes the full list has been traversed, they click "Confirm capture".
7. The extension freezes collection, preserves the final count, and offers "Copy numbers" and "Clear".

## Assumptions

- The extension runs only on `https://web.whatsapp.com/*`.
- The WhatsApp member list is virtualized, so only the visible rows exist in the DOM at any given time.
- The validated selector already returns the visible numbers the user wants to capture:

```js
modal.querySelectorAll(`
  [data-testid^="list-item-"] [data-testid="cell-frame-container"] [data-testid="cell-frame-title"] span[title^="+"],
  [data-testid^="list-item-"] [data-testid="cell-frame-container"] [aria-colindex="1"] span[dir="auto"]
`);
```

- For this version, entries rendered without a visible phone number are ignored.

## Architecture

The extension uses a single content-script-driven architecture with a lightweight in-page floating panel. There is no background scraping workflow and no popup-first experience. The content script owns detection of the WhatsApp modal, DOM observation, number extraction, normalization, deduplication, UI updates, and final confirmation handling.

The initial version should favor simplicity and maintainability over deep Chrome extension abstractions. Because the project is greenfield, file boundaries should stay small and explicit, with DOM selectors centralized in one module to make future selector maintenance straightforward when WhatsApp changes its markup.

## Components

### 1. Manifest

The extension will use Chrome Manifest V3 with:

- host permission for `https://web.whatsapp.com/*`
- one content script injected on WhatsApp Web
- minimal extension metadata and icons placeholders if needed

No service worker is required for the first version unless export, analytics, or storage workflows later need background behavior.

### 2. Content Script

The content script is the runtime entrypoint. It should:

- wait for the WhatsApp DOM to become available
- detect when the "Search members" modal is opened
- bootstrap the collector and the floating UI
- observe DOM mutations relevant to the modal and visible rows
- stop or pause collection after explicit user confirmation

### 3. Selector Layer

The selector layer centralizes all WhatsApp-specific DOM queries. It should expose helpers for:

- finding the members modal
- finding all visible number nodes inside the modal
- reading text from those nodes

The validated modal selector is:

```js
document.querySelector('[data-testid="confirm-popup"][aria-label="Search members"]');
```

The validated visible-number selector is:

```js
`
  [data-testid^="list-item-"] [data-testid="cell-frame-container"] [data-testid="cell-frame-title"] span[title^="+"],
  [data-testid^="list-item-"] [data-testid="cell-frame-container"] [aria-colindex="1"] span[dir="auto"]
`
```

### 4. Collector

The collector owns the data model for the current tab session:

- `capturedNumbers: Set<string>`
- `isCapturing: boolean`
- `lastScanAt: number | null`

Responsibilities:

- scan the current modal for visible number nodes
- normalize the extracted text into a canonical number format
- add unique numbers to the set
- expose derived values such as `count` and `sortedNumbers`

### 5. Floating Panel

The floating panel is a small in-page widget positioned in a stable corner of the viewport. It should display:

- title or short label for the extension
- current member count
- status text: `Capturing` or `Capture confirmed`
- button: `Confirm capture`
- button: `Copy numbers`
- button: `Clear`

The panel must be readable but unobtrusive and should not depend on the extension popup being open.

## Data Model

The first version can keep state in memory inside the content script, because the capture workflow is local to the current WhatsApp tab and user session.

Canonical state:

```ts
type CaptureState = {
  isCapturing: boolean;
  capturedNumbers: Set<string>;
  confirmedAt: number | null;
};
```

Derived state:

- `memberCount = capturedNumbers.size`
- `numbersForClipboard = Array.from(capturedNumbers).sort()`

This version does not need persistent storage unless the user refreshes the page and expects recovery. That can be added later through `chrome.storage.local`.

## Extraction and Normalization

Each scan should:

1. locate the modal
2. locate visible number nodes with the validated selector
3. read text from `title` when present or from `textContent`
4. normalize the number before deduplication

Recommended normalization rules:

- trim whitespace
- collapse repeated spaces
- preserve leading `+`
- preserve digits only after the plus, or preserve a readable canonical form like `+55 84 9975-0506`

Because the user-facing output is a phone list, the safest canonical dedupe key is digits with leading plus retained. For example:

- raw: `+55 84 9975-0506`
- canonical key: `+558499750506`

The UI may still display a formatted version, but deduplication should use the canonical key.

## Observation Strategy

The member list is virtualized, so relying on a one-time query is incorrect. The extension should react to DOM changes while the modal stays open.

Recommended strategy:

- detect the modal with a document-level `MutationObserver`
- once the modal exists, attach a modal-scoped observer
- rescan on relevant subtree mutations
- optionally debounce rescans with a small delay to avoid excessive work during rapid scroll updates

This keeps the implementation robust even when WhatsApp recycles the visible `list-item-*` nodes on scroll or layout changes caused by zoom level.

## UI Behavior

### Capturing State

When the modal is open and not yet confirmed:

- panel shows `Capturing`
- count updates live
- scans continue on DOM changes

### Confirmed State

After the user clicks `Confirm capture`:

- panel shows `Capture confirmed`
- collector stops adding new entries
- final count remains fixed
- copy action uses the frozen result set

### Clear State

When the user clicks `Clear`:

- current set is emptied
- count resets to zero
- if the modal is still open and not confirmed, collection can resume immediately

## Error Handling

The first version should handle the following cases cleanly:

- modal not found: panel can stay hidden or show idle state
- selector returns no numbers: count remains unchanged
- duplicate numbers appear again: ignored by the set
- modal closes before confirmation: data can remain in memory until cleared or page reload
- selector drift after WhatsApp update: panel should fail quietly rather than breaking the page

The content script should never throw uncaught runtime errors into the page interaction loop.

## Privacy and Safety

This extension operates on personal phone numbers, so its scope should stay intentionally narrow:

- process data locally in the tab
- do not transmit captured numbers anywhere
- do not auto-export without explicit user action
- do not inject remote scripts

The initial version should copy numbers only to the clipboard when the user explicitly clicks the copy action.

## Testing Strategy

Because the project starts empty, testing should combine unit tests and manual verification.

### Unit Tests

Test the pure logic for:

- number normalization
- canonical dedupe key generation
- extraction from representative HTML snippets
- collector behavior when the same number appears multiple times

### Manual Verification

Manual checks on WhatsApp Web should confirm:

- panel appears only in the intended context
- count increases as the user scrolls
- duplicates are not added
- confirmation freezes the final count
- copy action returns the expected final list
- clear resets state and allows a fresh capture

## Open Risks

- WhatsApp can rename `data-testid` values or change row structure at any time.
- Some rows may render differently for contacts with status rings, admin markers, or partial metadata.
- If WhatsApp later stops rendering visible numbers in the modal, this version will lose coverage by design.

## Recommended Next Step

Write an implementation plan for a small Chrome MV3 extension with:

- one content script
- one selector module
- one collector/state module
- one floating panel module
- unit tests for parsing and deduplication
- a short setup/readme for local loading in Chrome
