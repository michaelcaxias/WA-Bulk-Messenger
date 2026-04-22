# WhatsApp Group Members Capture

Chrome extension for WhatsApp Web that captures visible group member phone numbers while the user scrolls the `Search members` modal, then lets the user compose one fixed message and dispatch it sequentially to the captured numbers.

<img width="377" height="376" alt="image" src="https://github.com/user-attachments/assets/21f993ed-b7c2-43da-9bee-a91f1885243e" />


## Development

```bash
npm install
npm test
npm run build
```

## Load In Chrome

1. Run `npm run build`
2. Open `chrome://extensions`
3. Enable Developer Mode
4. Click `Load unpacked`
5. Select the `dist/` folder

## Manual Validation

### Part 1: Capture

1. Open WhatsApp Web in Chrome.
2. Open a group and then open the `Search members` modal.
3. Scroll through the member list.
4. Click the extension icon in Chrome and confirm that the popup opens under the toolbar icon.
5. Confirm that the counter increases only when new numbers appear.
6. Click `Confirm capture` and verify that the count stops changing.
7. Click `Copy numbers` and verify that the clipboard receives one number per line.
8. Click `Clear` and verify that the count returns to zero.

### Part 2: Compose And Dispatch

1. Capture and confirm at least two numbers.
2. Verify that the popup transitions to the compose step.
3. Write a plain-text message and click `Start dispatch`.
4. Confirm that the extension opens `New chat`, searches for the next number, opens the conversation, fills the composer, and clicks `Send`.
5. Close the popup and confirm that dispatch keeps running in the WhatsApp tab.
6. Reopen the popup and verify that it shows the live dispatch state.
7. During dispatch, click `Pause` and verify that the current recipient finishes but the next one does not start.
8. Click `Continue` and verify that the queue resumes.
9. Click `Stop` and verify that no further recipients are processed.
10. Confirm that the dispatch counters update for sent, failed, and pending recipients.
