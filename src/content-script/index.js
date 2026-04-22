import { createDispatchQueue } from '../core/dispatch-queue.js';
import { canonicalizePhone } from '../core/phone.js';
import { getVisibleNumberTexts } from '../core/selectors.js';
import { createWhatsAppDispatcher } from './dispatcher.js';
import { createStateSnapshot } from './runtime-state.js';

function copyText(text, clipboard) {
  if (clipboard?.writeText) {
    return clipboard.writeText(text);
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
  return Promise.resolve();
}

function defaultBetweenRecipientsDelay() {
  return Promise.resolve();
}

export function createRuntime({
  clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined,
  dispatcher = createWhatsAppDispatcher(),
  betweenRecipientsDelay = defaultBetweenRecipientsDelay,
  doc = document,
  observerFactory = (callback) => new MutationObserver(callback)
} = {}) {
  const captureState = {
    numbers: new Set(),
    status: 'Capturing'
  };

  const workflowState = {
    step: 'capture',
    message: '',
    dispatch: null
  };

  let observer = null;
  let scanScheduled = false;
  let dispatchLoopRunning = false;

  function scanNow() {
    scanScheduled = false;

    if (workflowState.step !== 'capture') {
      return;
    }

    for (const text of getVisibleNumberTexts(doc)) {
      const phone = canonicalizePhone(text);

      if (phone) {
        captureState.numbers.add(phone);
      }
    }
  }

  function scheduleScan() {
    if (scanScheduled) {
      return;
    }

    scanScheduled = true;
    setTimeout(scanNow, 0);
  }

  async function runDispatchLoop() {
    if (dispatchLoopRunning || !workflowState.dispatch) {
      return;
    }

    dispatchLoopRunning = true;

    try {
      while (workflowState.dispatch.getState().status === 'sending') {
        const queueState = workflowState.dispatch.getState();
        const recipient = queueState.recipients[queueState.currentIndex];

        if (!recipient) {
          break;
        }

        workflowState.dispatch.markCurrentSending();

        try {
          await dispatcher.sendMessageToRecipient(recipient.number, queueState.message);
          workflowState.dispatch.markCurrentSent();
        } catch (error) {
          workflowState.dispatch.markCurrentFailed(error instanceof Error ? error.message : String(error));
        }
        await betweenRecipientsDelay();

        if (workflowState.dispatch.getState().status !== 'sending') {
          break;
        }
      }
    } finally {
      dispatchLoopRunning = false;
    }
  }

  function resetCaptureWorkflow() {
    captureState.numbers.clear();
    captureState.status = 'Capturing';
    workflowState.step = 'capture';
    workflowState.message = '';
    workflowState.dispatch = null;
  }

  function getStateSnapshot() {
    return createStateSnapshot({ captureState, workflowState });
  }

  async function handleCommand(message = {}) {
    switch (message.type) {
      case 'GET_STATE':
        return getStateSnapshot();

      case 'CONFIRM_CAPTURE':
        workflowState.step = 'compose';
        captureState.status = 'Capture confirmed';
        return getStateSnapshot();

      case 'COPY_NUMBERS':
        await copyText(Array.from(captureState.numbers).join('\n'), clipboard);
        return getStateSnapshot();

      case 'CLEAR_CAPTURE':
        resetCaptureWorkflow();
        scanNow();
        return getStateSnapshot();

      case 'SET_MESSAGE':
        workflowState.message = message.payload?.message ?? '';
        return getStateSnapshot();

      case 'START_DISPATCH': {
        const numbers = Array.from(captureState.numbers);

        if (!workflowState.message.trim() || numbers.length === 0) {
          return getStateSnapshot();
        }

        workflowState.dispatch = createDispatchQueue(numbers);
        workflowState.dispatch.setMessage(workflowState.message);
        workflowState.dispatch.start();
        workflowState.step = 'dispatch';
        void runDispatchLoop();
        return getStateSnapshot();
      }

      case 'PAUSE_DISPATCH':
        workflowState.dispatch?.pause();
        return getStateSnapshot();

      case 'RESUME_DISPATCH':
        workflowState.dispatch?.resume();
        void runDispatchLoop();
        return getStateSnapshot();

      case 'STOP_DISPATCH':
        workflowState.dispatch?.stop();
        return getStateSnapshot();

      default:
        return getStateSnapshot();
    }
  }

  function start() {
    observer = observerFactory(() => scheduleScan());
    observer.observe(doc.body, { childList: true, subtree: true });
    scanNow();
  }

  function stop() {
    observer?.disconnect();
    observer = null;
  }

  return {
    handleCommand,
    getStateSnapshot,
    start,
    stop,
    getCaptureCount() {
      return captureState.numbers.size;
    },
    getWorkflowState() {
      return {
        step: workflowState.step,
        message: workflowState.message,
        dispatch: workflowState.dispatch?.getState() ?? null
      };
    }
  };
}

export function attachChromeRuntimeBridge(
  runtime,
  { chromeRuntime = typeof chrome !== 'undefined' ? chrome.runtime : undefined } = {}
) {
  if (!chromeRuntime?.onMessage?.addListener) {
    return () => {};
  }

  const listener = (message, _sender, sendResponse) => {
    Promise.resolve(runtime.handleCommand(message))
      .then((response) => sendResponse(response))
      .catch((error) => {
        sendResponse({
          error: error instanceof Error ? error.message : String(error)
        });
      });

    return true;
  };

  chromeRuntime.onMessage.addListener(listener);

  return () => {
    chromeRuntime.onMessage.removeListener?.(listener);
  };
}

if (typeof window !== 'undefined' && window.location?.hostname === 'web.whatsapp.com') {
  const runtime = createRuntime();
  runtime.start();
  attachChromeRuntimeBridge(runtime);
}
