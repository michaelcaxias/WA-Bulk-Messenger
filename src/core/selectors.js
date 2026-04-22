export const MEMBERS_MODAL_SELECTOR = '[data-testid="confirm-popup"][aria-label="Search members"]';

export const VISIBLE_NUMBER_SELECTOR = `
  [data-testid^="list-item-"] [data-testid="cell-frame-container"] [data-testid="cell-frame-title"] span[title^="+"],
  [data-testid^="list-item-"] [data-testid="cell-frame-container"] [aria-colindex="1"] span[dir="auto"]
`;

export function findMembersModal(root = document) {
  return root.querySelector(MEMBERS_MODAL_SELECTOR);
}

export function getVisibleNumberTexts(root = document) {
  const modal = findMembersModal(root);

  if (!modal) {
    return [];
  }

  return Array.from(modal.querySelectorAll(VISIBLE_NUMBER_SELECTOR))
    .map((node) => node.getAttribute('title') || node.textContent || '')
    .map((text) => text.trim())
    .filter(Boolean);
}
