function createUnavailableState(errorMessage = 'Open WhatsApp Web in the active tab') {
  return {
    type: 'unavailable',
    message: errorMessage
  };
}

function normalizeUnavailableMessage(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.startsWith('Open WhatsApp Web in the active tab')
    ? message
    : 'Open WhatsApp Web in the active tab';
}

function renderUnavailable(state) {
  return `
    <div data-zapscript-popup="card">
      <div data-zapscript-popup="title">ZapScript</div>
      <div data-zapscript-popup="status">${state.message}</div>
    </div>
  `;
}

function renderCapture(state) {
  return `
    <div data-zapscript-popup="card">
      <div data-zapscript-popup="title">ZapScript</div>
      <div data-zapscript-popup="count">${state.capture.count} membros capturados</div>
      <div data-zapscript-popup="status">${state.capture.status}</div>
      <div data-zapscript-popup="actions">
        <button type="button" data-action="confirm-capture">Confirm capture</button>
        <button type="button" data-action="copy-numbers">Copy numbers</button>
        <button type="button" data-action="clear-capture">Clear</button>
      </div>
    </div>
  `;
}

function renderCompose(state) {
  const disabled = state.compose.canStart ? '' : 'disabled';

  return `
    <div data-zapscript-popup="card">
      <div data-zapscript-popup="title">ZapScript</div>
      <div data-zapscript-popup="count">Mensagem única para ${state.capture.count} membros</div>
      <div data-zapscript-popup="status">Compose your message</div>
      <label data-zapscript-popup="field">
        <span data-zapscript-popup="field-label">Message</span>
        <textarea data-zapscript-popup="message-input" rows="4">${state.compose.message ?? ''}</textarea>
      </label>
      <div data-zapscript-popup="actions">
        <button type="button" data-action="start-dispatch" ${disabled}>Start dispatch</button>
      </div>
    </div>
  `;
}

function renderDispatch(state) {
  const actionButton =
    state.dispatch.status === 'paused'
      ? '<button type="button" data-action="resume-dispatch">Continue</button>'
      : state.dispatch.status === 'completed' || state.dispatch.status === 'stopped'
        ? ''
        : '<button type="button" data-action="pause-dispatch">Pause</button>';

  const stopButton =
    state.dispatch.status === 'completed'
      ? ''
      : '<button type="button" data-action="stop-dispatch">Stop</button>';

  const currentRecipient = state.dispatch.currentRecipient
    ? `<div data-zapscript-popup="current-recipient">${state.dispatch.currentRecipient}</div>`
    : '';

  return `
    <div data-zapscript-popup="card">
      <div data-zapscript-popup="title">ZapScript</div>
      <div data-zapscript-popup="status">${state.dispatch.status}</div>
      <div data-zapscript-popup="stats">
        <div>${state.dispatch.sentCount} enviados</div>
        <div>${state.dispatch.failedCount} falharam</div>
        <div>${state.dispatch.pendingCount} pendentes</div>
      </div>
      ${currentRecipient}
      <div data-zapscript-popup="actions">
        ${actionButton}
        ${stopButton}
      </div>
    </div>
  `;
}

function render(root, state) {
  if (state.type === 'unavailable') {
    root.innerHTML = renderUnavailable(state);
    return;
  }

  if (state.step === 'compose') {
    root.innerHTML = renderCompose(state);
    return;
  }

  if (state.step === 'dispatch') {
    root.innerHTML = renderDispatch(state);
    return;
  }

  root.innerHTML = renderCapture(state);
}

async function queryActiveTab(chromeApi) {
  return new Promise((resolve, reject) => {
    chromeApi.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const error = chromeApi.runtime?.lastError;

      if (error) {
        reject(new Error(error.message));
        return;
      }

      const tab = tabs?.[0];

      if (!tab?.id || !tab.url?.startsWith('https://web.whatsapp.com/')) {
        reject(new Error('Open WhatsApp Web in the active tab'));
        return;
      }

      resolve(tab);
    });
  });
}

async function sendTabMessage(chromeApi, message) {
  const tab = await queryActiveTab(chromeApi);

  return new Promise((resolve, reject) => {
    chromeApi.tabs.sendMessage(tab.id, message, (response) => {
      const error = chromeApi.runtime?.lastError;

      if (error) {
        reject(new Error(error.message));
        return;
      }

      if (!response) {
        reject(new Error('No response from WhatsApp tab'));
        return;
      }

      if (response.error) {
        reject(new Error(response.error));
        return;
      }

      resolve(response);
    });
  });
}

export function createChromeTabBridge({ chromeApi = globalThis.chrome } = {}) {
  return {
    getState() {
      return sendTabMessage(chromeApi, { type: 'GET_STATE' });
    },
    sendCommand(type, payload) {
      return sendTabMessage(chromeApi, { type, payload });
    }
  };
}

export function createPopupApp({
  root = document.body,
  bridge = createChromeTabBridge(),
  clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined,
  pollIntervalMs = 1000,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval
} = {}) {
  let currentState = null;
  let pollHandle = null;
  let refreshInFlight = false;
  let composeDraft = '';

  function getComposeInput() {
    return root.querySelector('[data-zapscript-popup="message-input"]');
  }

  function isEditingComposeMessage() {
    const input = getComposeInput();
    return Boolean(input) && document.activeElement === input;
  }

  function syncComposeDraftFromDom() {
    const input = getComposeInput();

    if (input) {
      composeDraft = input.value;
    }
  }

  function mergeComposeDraft(state) {
    if (state?.type === 'unavailable' || state?.step !== 'compose') {
      composeDraft = '';
      return state;
    }

    const nextMessage = isEditingComposeMessage() ? composeDraft : state.compose.message;
    composeDraft = nextMessage;

    return {
      ...state,
      compose: {
        ...state.compose,
        message: nextMessage,
        canStart: state.capture.count > 0 && nextMessage.trim().length > 0
      }
    };
  }

  function renderCurrentState() {
    const stateToRender = mergeComposeDraft(currentState);
    render(root, stateToRender);
    bindEvents();
  }

  async function refresh() {
    if (refreshInFlight) {
      return currentState;
    }

    refreshInFlight = true;

    try {
      currentState = await bridge.getState();
    } catch (error) {
      currentState = createUnavailableState(normalizeUnavailableMessage(error));
    } finally {
      refreshInFlight = false;
    }

    if (!isEditingComposeMessage()) {
      renderCurrentState();
    }

    return currentState;
  }

  async function applyCommand(type, payload) {
    try {
      currentState = await bridge.sendCommand(type, payload);
    } catch (error) {
      currentState = createUnavailableState(normalizeUnavailableMessage(error));
    }

    if (type !== 'SET_MESSAGE' || !isEditingComposeMessage()) {
      renderCurrentState();
    }
  }

  function bindEvents() {
    root.querySelector('[data-action="confirm-capture"]')?.addEventListener('click', () => {
      void applyCommand('CONFIRM_CAPTURE');
    });

    root.querySelector('[data-action="copy-numbers"]')?.addEventListener('click', () => {
      if (currentState?.type === 'unavailable' || !currentState?.capture?.numbers?.length) {
        return;
      }

      clipboard?.writeText?.(currentState.capture.numbers.join('\n'));
    });

    root.querySelector('[data-action="clear-capture"]')?.addEventListener('click', () => {
      void applyCommand('CLEAR_CAPTURE');
    });

    root.querySelector('[data-zapscript-popup="message-input"]')?.addEventListener('input', (event) => {
      composeDraft = event.target.value;
      syncComposeDraftFromDom();
      void applyCommand('SET_MESSAGE', { message: event.target.value });
    });

    root.querySelector('[data-action="start-dispatch"]')?.addEventListener('click', () => {
      void applyCommand('START_DISPATCH');
    });

    root.querySelector('[data-action="pause-dispatch"]')?.addEventListener('click', () => {
      void applyCommand('PAUSE_DISPATCH');
    });

    root.querySelector('[data-action="resume-dispatch"]')?.addEventListener('click', () => {
      void applyCommand('RESUME_DISPATCH');
    });

    root.querySelector('[data-action="stop-dispatch"]')?.addEventListener('click', () => {
      void applyCommand('STOP_DISPATCH');
    });
  }

  return {
    async start() {
      await refresh();
      renderCurrentState();
      pollHandle = setIntervalFn(() => {
        void refresh();
      }, pollIntervalMs);
    },
    stop() {
      if (pollHandle !== null) {
        clearIntervalFn(pollHandle);
        pollHandle = null;
      }
    }
  };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const root = document.querySelector('#app');

  if (root) {
    const app = createPopupApp({ root });
    void app.start();
  }
}
