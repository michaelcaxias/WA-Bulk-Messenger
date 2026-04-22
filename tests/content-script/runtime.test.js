import { beforeEach, describe, expect, test, vi } from 'vitest';
import { attachChromeRuntimeBridge, createRuntime } from '../../src/content-script/index.js';

function createModalHtml(numbers) {
  return `
    <div data-testid="confirm-popup" aria-label="Search members">
      ${numbers
        .map(
          (number, index) => `
            <div data-testid="list-item-${index + 1}">
              <div data-testid="cell-frame-container">
                <div aria-colindex="1">
                  <span dir="auto">${number}</span>
                </div>
              </div>
            </div>
          `
        )
        .join('')}
    </div>
  `;
}

function createDeferred() {
  let resolve;
  const promise = new Promise((innerResolve) => {
    resolve = innerResolve;
  });

  return { promise, resolve };
}

function flushTimers() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createChromeRuntimeMock() {
  const listeners = [];

  return {
    onMessage: {
      addListener(listener) {
        listeners.push(listener);
      }
    },
    listeners
  };
}

describe('content script runtime', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('serializes capture and compose state through commands', async () => {
    document.body.innerHTML = createModalHtml(['+55 84 9975-0506']);
    const runtime = createRuntime({
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
      dispatcher: { sendMessageToRecipient: vi.fn() }
    });

    runtime.start();

    expect(runtime.getStateSnapshot()).toEqual({
      step: 'capture',
      capture: {
        count: 1,
        numbers: ['+558499750506'],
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
    });

    const composeState = await runtime.handleCommand({ type: 'CONFIRM_CAPTURE' });
    expect(composeState.step).toBe('compose');

    const updatedState = await runtime.handleCommand({ type: 'SET_MESSAGE', payload: { message: 'Oi' } });
    expect(updatedState.compose).toEqual({
      message: 'Oi',
      canStart: true
    });
  });

  test('runs dispatch sequentially and allows pause/resume through commands', async () => {
    document.body.innerHTML = createModalHtml(['+55 84 9975-0506', '+55 11 95598-3407']);
    const firstDispatch = createDeferred();
    const dispatcher = {
      sendMessageToRecipient: vi
        .fn()
        .mockImplementationOnce(() => firstDispatch.promise)
        .mockResolvedValueOnce(undefined)
    };

    const runtime = createRuntime({
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
      dispatcher
    });

    runtime.start();
    await runtime.handleCommand({ type: 'CONFIRM_CAPTURE' });
    await runtime.handleCommand({ type: 'SET_MESSAGE', payload: { message: 'Oi' } });
    const startedState = await runtime.handleCommand({ type: 'START_DISPATCH' });

    expect(startedState.step).toBe('dispatch');
    expect(startedState.dispatch.status).toBe('sending');

    await flushTimers();
    expect(dispatcher.sendMessageToRecipient).toHaveBeenCalledWith('+558499750506', 'Oi');

    await runtime.handleCommand({ type: 'PAUSE_DISPATCH' });
    firstDispatch.resolve();
    await flushTimers();
    await flushTimers();

    expect(runtime.getStateSnapshot().dispatch.status).toBe('paused');
    expect(dispatcher.sendMessageToRecipient).toHaveBeenCalledTimes(1);

    await runtime.handleCommand({ type: 'RESUME_DISPATCH' });
    await flushTimers();
    await flushTimers();

    expect(dispatcher.sendMessageToRecipient.mock.calls).toEqual([
      ['+558499750506', 'Oi'],
      ['+5511955983407', 'Oi']
    ]);
    expect(runtime.getStateSnapshot().dispatch.status).toBe('completed');
  });

  test('attaches a chrome message bridge that serves runtime state', async () => {
    document.body.innerHTML = createModalHtml(['+55 84 9975-0506']);
    const runtime = createRuntime({
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
      dispatcher: { sendMessageToRecipient: vi.fn() }
    });
    const chromeRuntime = createChromeRuntimeMock();

    runtime.start();
    attachChromeRuntimeBridge(runtime, { chromeRuntime });

    const listener = chromeRuntime.listeners[0];
    const response = await new Promise((resolve) => {
      const shouldKeepChannelOpen = listener({ type: 'GET_STATE' }, {}, resolve);
      expect(shouldKeepChannelOpen).toBe(true);
    });

    expect(response.step).toBe('capture');
    expect(response.capture.count).toBe(1);
  });
});
