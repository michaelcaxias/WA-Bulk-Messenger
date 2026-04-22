import { describe, expect, test, vi } from 'vitest';
import { createWhatsAppDispatcher } from '../../src/content-script/dispatcher.js';

describe('whatsapp dispatcher', () => {
  test('opens a chat, writes the message and clicks send', async () => {
    document.body.innerHTML = `<button aria-label="New chat"></button>`;

    const newChatButton = document.querySelector('button[aria-label="New chat"]');
    const sentMessages = [];

    newChatButton.addEventListener('click', () => {
      document.body.insertAdjacentHTML(
        'beforeend',
        `<input role="textbox" aria-label="Search name or number" />`
      );

      const input = document.querySelector('input[aria-label="Search name or number"]');
      input.addEventListener('input', () => {
        if (!document.querySelector('[data-testid="cell-frame-container"]')) {
          document.body.insertAdjacentHTML(
            'beforeend',
            `<div data-testid="cell-frame-container"></div>`
          );
        }
      });
    });

    const dispatcher = createWhatsAppDispatcher({
      delay: () => Promise.resolve(),
      waitForElement: async (resolver) => {
        const result = resolver();

        if (!result) {
          throw new Error('element not found in test');
        }

        return result;
      }
    });

    document.body.addEventListener('click', (event) => {
      const resultRow = event.target.closest('[data-testid="cell-frame-container"]');

      if (resultRow && !document.querySelector('[data-testid="conversation-compose-box-input"]')) {
        document.body.insertAdjacentHTML(
          'beforeend',
          `
            <div
              data-testid="conversation-compose-box-input"
              contenteditable="true"
            ></div>
            <button aria-label="Send"></button>
          `
        );

        document.querySelector('button[aria-label="Send"]').addEventListener('click', () => {
          sentMessages.push(
            document.querySelector('[data-testid="conversation-compose-box-input"]').textContent
          );
        });
      }
    });

    await dispatcher.sendMessageToRecipient('+558499750506', 'Oi, tudo bem?');

    expect(document.querySelector('input[aria-label="Search name or number"]').value).toBe('+558499750506');
    expect(document.querySelector('[data-testid="conversation-compose-box-input"]').textContent).toBe('Oi, tudo bem?');
    expect(sentMessages).toEqual(['Oi, tudo bem?']);
  });

  test('fails when required elements cannot be found', async () => {
    document.body.innerHTML = '';
    const dispatcher = createWhatsAppDispatcher({
      delay: () => Promise.resolve(),
      waitForElement: async (resolver) => {
        const result = resolver();

        if (!result) {
          throw new Error('missing element');
        }

        return result;
      }
    });

    await expect(dispatcher.sendMessageToRecipient('+558499750506', 'Oi')).rejects.toThrow('missing element');
  });
});
