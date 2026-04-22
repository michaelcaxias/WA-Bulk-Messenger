import { beforeEach, describe, expect, test } from 'vitest';
import { findMembersModal, getVisibleNumberTexts } from '../../src/core/selectors.js';

describe('selectors', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  test('finds the search members modal', () => {
    document.body.innerHTML = `
      <div data-testid="confirm-popup" aria-label="Search members"></div>
    `;

    expect(findMembersModal()).not.toBeNull();
  });

  test('extracts visible numbers from title and side column nodes', () => {
    document.body.innerHTML = `
      <div data-testid="confirm-popup" aria-label="Search members">
        <div data-testid="list-item-1">
          <div data-testid="cell-frame-container">
            <div data-testid="cell-frame-title">
              <span title="+55 34 9314-7860">+55 34 9314-7860</span>
            </div>
          </div>
        </div>
        <div data-testid="list-item-2">
          <div data-testid="cell-frame-container">
            <div aria-colindex="1">
              <span dir="auto">+55 84 9975-0506</span>
            </div>
          </div>
        </div>
      </div>
    `;

    expect(getVisibleNumberTexts()).toEqual(['+55 34 9314-7860', '+55 84 9975-0506']);
  });

  test('preserves repeated visible matches for caller-level deduplication', () => {
    document.body.innerHTML = `
      <div data-testid="confirm-popup" aria-label="Search members">
        <div data-testid="list-item-1">
          <div data-testid="cell-frame-container">
            <div aria-colindex="1">
              <span dir="auto">+55 84 9975-0506</span>
            </div>
          </div>
        </div>
        <div data-testid="list-item-2">
          <div data-testid="cell-frame-container">
            <div aria-colindex="1">
              <span dir="auto">+55 84 9975-0506</span>
            </div>
          </div>
        </div>
      </div>
    `;

    expect(getVisibleNumberTexts()).toEqual(['+55 84 9975-0506', '+55 84 9975-0506']);
  });
});
