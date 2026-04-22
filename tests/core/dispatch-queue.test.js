import { describe, expect, test } from 'vitest';
import { createDispatchQueue } from '../../src/core/dispatch-queue.js';

describe('dispatch queue', () => {
  test('starts only when there are recipients and a non-empty message', () => {
    const queue = createDispatchQueue(['+558499750506', '+5511955983407']);

    queue.setMessage('  ');
    queue.start();
    expect(queue.getState().status).toBe('idle');

    queue.setMessage('Oi');
    queue.start();
    expect(queue.getState().status).toBe('sending');
  });

  test('marks recipients as sent and completes after the last item', () => {
    const queue = createDispatchQueue(['+558499750506', '+5511955983407']);

    queue.setMessage('Oi');
    queue.start();
    queue.markCurrentSending();
    queue.markCurrentSent();

    let state = queue.getState();
    expect(state.currentIndex).toBe(1);
    expect(state.recipients[0].status).toBe('sent');
    expect(state.status).toBe('sending');

    queue.markCurrentSending();
    queue.markCurrentSent();

    state = queue.getState();
    expect(state.status).toBe('completed');
    expect(state.recipients[1].status).toBe('sent');
  });

  test('supports pause, resume, stop and failure tracking', () => {
    const queue = createDispatchQueue(['+558499750506', '+5511955983407']);

    queue.setMessage('Oi');
    queue.start();
    queue.markCurrentSending();
    queue.pause();
    queue.markCurrentFailed('timeout');

    let state = queue.getState();
    expect(state.status).toBe('paused');
    expect(state.recipients[0]).toEqual({
      number: '+558499750506',
      status: 'failed',
      error: 'timeout'
    });

    queue.resume();
    expect(queue.getState().status).toBe('sending');

    queue.stop();
    expect(queue.getState().status).toBe('stopped');
  });
});
