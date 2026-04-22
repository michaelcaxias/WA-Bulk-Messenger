import {
  findComposeBox,
  findNewChatButton,
  findSearchInput,
  findSearchResultRow,
  findSendButton
} from '../core/dispatch-selectors.js';

function defaultDelay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function defaultWaitForElement(resolver, { timeoutMs = 3000, intervalMs = 50 } = {}) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const element = resolver();

    if (element) {
      return element;
    }

    await defaultDelay(intervalMs);
  }

  throw new Error('required element not found');
}

function dispatchInputEvent(element) {
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function setInputValue(input, value) {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  descriptor?.set?.call(input, value);
  dispatchInputEvent(input);
}

function setContentEditableText(element, value) {
  element.focus();
  element.textContent = value;
  dispatchInputEvent(element);
}

export function createWhatsAppDispatcher({
  doc = document,
  waitForElement = defaultWaitForElement,
  delay = defaultDelay
} = {}) {
  return {
    async sendMessageToRecipient(number, message) {
      const newChatButton = await waitForElement(() => findNewChatButton(doc));
      newChatButton.click();
      await delay(0);

      const searchInput = await waitForElement(() => findSearchInput(doc));
      setInputValue(searchInput, '');
      setInputValue(searchInput, number);
      await delay(0);

      const resultRow = await waitForElement(() => findSearchResultRow(doc));
      resultRow.click();
      await delay(0);

      const composeBox = await waitForElement(() => findComposeBox(doc));
      setContentEditableText(composeBox, message);
      await delay(0);

      const sendButton = await waitForElement(() => {
        const button = findSendButton(doc);
        return button && button.getAttribute('aria-disabled') !== 'true' ? button : null;
      });
      sendButton.click();
    }
  };
}
