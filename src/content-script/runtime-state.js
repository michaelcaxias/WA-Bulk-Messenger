function createEmptyDispatchState() {
  return {
    status: null,
    totalCount: 0,
    sentCount: 0,
    failedCount: 0,
    pendingCount: 0,
    currentRecipient: null
  };
}

export function createStateSnapshot({ captureState, workflowState }) {
  const numbers = Array.from(captureState.numbers);
  const canStart = numbers.length > 0 && workflowState.message.trim().length > 0;

  if (!workflowState.dispatch) {
    return {
      step: workflowState.step,
      capture: {
        count: numbers.length,
        numbers,
        status: captureState.status
      },
      compose: {
        message: workflowState.message,
        canStart
      },
      dispatch: createEmptyDispatchState()
    };
  }

  const dispatch = workflowState.dispatch.getState();
  const sentCount = dispatch.recipients.filter((recipient) => recipient.status === 'sent').length;
  const failedCount = dispatch.recipients.filter((recipient) => recipient.status === 'failed').length;
  const pendingCount = dispatch.recipients.filter((recipient) => recipient.status === 'pending').length;
  const currentRecipient = dispatch.recipients[dispatch.currentIndex]?.number ?? null;

  return {
    step: workflowState.step,
    capture: {
      count: numbers.length,
      numbers,
      status: captureState.status
    },
    compose: {
      message: workflowState.message,
      canStart
    },
    dispatch: {
      status: dispatch.status,
      totalCount: dispatch.recipients.length,
      sentCount,
      failedCount,
      pendingCount,
      currentRecipient
    }
  };
}
