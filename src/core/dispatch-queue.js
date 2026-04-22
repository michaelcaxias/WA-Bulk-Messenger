function buildRecipient(number) {
  return {
    number,
    status: 'pending',
    error: null
  };
}

export function createDispatchQueue(numbers) {
  const recipients = Array.isArray(numbers) ? numbers.map(buildRecipient) : [];

  const state = {
    message: '',
    status: 'idle',
    currentIndex: 0,
    recipients
  };

  function getCurrentRecipient() {
    return state.recipients[state.currentIndex] ?? null;
  }

  function advanceAfterResult() {
    state.currentIndex += 1;

    if (state.currentIndex >= state.recipients.length && state.status !== 'paused' && state.status !== 'stopped') {
      state.status = 'completed';
    }
  }

  return {
    setMessage(message) {
      state.message = message;
    },

    start() {
      if (state.recipients.length === 0 || !state.message.trim()) {
        return;
      }

      state.status = 'sending';
    },

    markCurrentSending() {
      const recipient = getCurrentRecipient();

      if (recipient) {
        recipient.status = 'sending';
      }
    },

    markCurrentSent() {
      const recipient = getCurrentRecipient();

      if (!recipient) {
        return;
      }

      recipient.status = 'sent';
      recipient.error = null;
      advanceAfterResult();
    },

    markCurrentFailed(error) {
      const recipient = getCurrentRecipient();

      if (!recipient) {
        return;
      }

      recipient.status = 'failed';
      recipient.error = error;
      advanceAfterResult();
    },

    pause() {
      state.status = 'paused';
    },

    resume() {
      if (state.status === 'paused' && state.currentIndex < state.recipients.length) {
        state.status = 'sending';
      }
    },

    stop() {
      state.status = 'stopped';
    },

    getState() {
      return {
        message: state.message,
        status: state.status,
        currentIndex: state.currentIndex,
        recipients: state.recipients.map((recipient) => ({ ...recipient }))
      };
    }
  };
}
