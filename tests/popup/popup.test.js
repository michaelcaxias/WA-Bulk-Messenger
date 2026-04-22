import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createPopupApp } from '../../src/popup/index.js';

function createBridge(state) {
  return {
    getState: vi.fn().mockResolvedValue(state),
    sendCommand: vi.fn().mockImplementation(async (_type, _payload) => state)
  };
}

describe('popup app', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });

  test('renders the capture step and copies visible numbers', async () => {
    const state = {
      step: 'capture',
      capture: {
        count: 2,
        numbers: ['+558499750506', '+5511955983407'],
        status: 'Capturing'
      },
      compose: {
        message: '',
        canStart: false
      },
      dispatch: {
        status: null,
        totalCount: 0,
        sentCount: 0,
        failedCount: 0,
        pendingCount: 0,
        currentRecipient: null
      }
    };
    const bridge = createBridge(state);
    const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
    const app = createPopupApp({
      root: document.querySelector('#app'),
      bridge,
      clipboard,
      pollIntervalMs: 1000
    });

    await app.start();
    document.querySelector('[data-action="copy-numbers"]').click();

    expect(document.body.textContent).toContain('2 membros capturados');
    expect(clipboard.writeText).toHaveBeenCalledWith('+558499750506\n+5511955983407');
  });

  test('renders the compose step and sends message updates and start command', async () => {
    const firstState = {
      step: 'compose',
      capture: {
        count: 2,
        numbers: ['+558499750506', '+5511955983407'],
        status: 'Capture confirmed'
      },
      compose: {
        message: 'Olá',
        canStart: true
      },
      dispatch: {
        status: null,
        totalCount: 0,
        sentCount: 0,
        failedCount: 0,
        pendingCount: 0,
        currentRecipient: null
      }
    };
    const secondState = {
      ...firstState,
      dispatch: {
        status: 'sending',
        totalCount: 2,
        sentCount: 0,
        failedCount: 0,
        pendingCount: 2,
        currentRecipient: '+558499750506'
      },
      step: 'dispatch'
    };
    const bridge = {
      getState: vi.fn().mockResolvedValue(firstState),
      sendCommand: vi
        .fn()
        .mockResolvedValueOnce({ ...firstState, compose: { message: 'Nova', canStart: true } })
        .mockResolvedValueOnce(secondState)
    };
    const app = createPopupApp({
      root: document.querySelector('#app'),
      bridge,
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
      pollIntervalMs: 1000
    });

    await app.start();

    const textarea = document.querySelector('[data-zapscript-popup="message-input"]');
    textarea.value = 'Nova';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-action="start-dispatch"]').click();
    await Promise.resolve();

    expect(bridge.sendCommand.mock.calls).toEqual([
      ['SET_MESSAGE', { message: 'Nova' }],
      ['START_DISPATCH', undefined]
    ]);
    expect(document.body.textContent).toContain('enviados');
  });

  test('shows an unavailable message when no WhatsApp tab can be reached', async () => {
    const app = createPopupApp({
      root: document.querySelector('#app'),
      bridge: {
        getState: vi.fn().mockRejectedValue(new Error('no-active-tab')),
        sendCommand: vi.fn()
      },
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
      pollIntervalMs: 1000
    });

    await app.start();

    expect(document.body.textContent).toContain('Open WhatsApp Web in the active tab');
  });

  test('keeps the compose textarea editable across polling and message sync', async () => {
    const composeState = {
      step: 'compose',
      capture: {
        count: 2,
        numbers: ['+558499750506', '+5511955983407'],
        status: 'Capture confirmed'
      },
      compose: {
        message: '',
        canStart: false
      },
      dispatch: {
        status: null,
        totalCount: 0,
        sentCount: 0,
        failedCount: 0,
        pendingCount: 0,
        currentRecipient: null
      }
    };
    let intervalCallback = null;
    const bridge = {
      getState: vi.fn().mockResolvedValue(composeState),
      sendCommand: vi.fn().mockResolvedValue({
        ...composeState,
        compose: {
          message: 'Oi',
          canStart: true
        }
      })
    };
    const app = createPopupApp({
      root: document.querySelector('#app'),
      bridge,
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
      pollIntervalMs: 1000,
      setIntervalFn: vi.fn((callback) => {
        intervalCallback = callback;
        return 1;
      }),
      clearIntervalFn: vi.fn()
    });

    await app.start();

    const textarea = document.querySelector('[data-zapscript-popup="message-input"]');
    textarea.focus();
    textarea.value = 'Oi';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));

    await intervalCallback();
    await Promise.resolve();

    expect(document.activeElement).toBe(textarea);
    expect(textarea.value).toBe('Oi');
    expect(bridge.sendCommand).toHaveBeenCalledWith('SET_MESSAGE', { message: 'Oi' });
  });
});
