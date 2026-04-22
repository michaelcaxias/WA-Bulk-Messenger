import { beforeEach, describe, expect, test } from 'vitest';
import {
  findComposeBox,
  findNewChatButton,
  findSearchInput,
  findSearchResultRow,
  findSendButton
} from '../../src/core/dispatch-selectors.js';

describe('dispatch selectors', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('finds the main dispatch elements by validated selectors', () => {
    document.body.innerHTML = `
      <button aria-label="New chat"></button>
      <input role="textbox" aria-label="Search name or number" />
      <div data-testid="cell-frame-container"></div>
      <div data-testid="conversation-compose-box-input" contenteditable="true"></div>
      <button aria-label="Send"></button>
    `;

    expect(findNewChatButton()).not.toBeNull();
    expect(findSearchInput()).not.toBeNull();
    expect(findSearchResultRow()).not.toBeNull();
    expect(findComposeBox()).not.toBeNull();
    expect(findSendButton()).not.toBeNull();
  });
});
