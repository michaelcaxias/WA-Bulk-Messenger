export const NEW_CHAT_BUTTON_SELECTOR = 'button[aria-label="New chat"]';
export const SEARCH_NUMBER_INPUT_SELECTOR = 'input[role="textbox"][aria-label="Search name or number"]';
export const SEARCH_RESULT_ROW_SELECTOR = '[data-testid="cell-frame-container"]';
export const CONVERSATION_COMPOSE_BOX_SELECTOR = '[data-testid="conversation-compose-box-input"]';
export const SEND_BUTTON_SELECTOR = 'button[aria-label="Send"]';

export function findNewChatButton(root = document) {
  return root.querySelector(NEW_CHAT_BUTTON_SELECTOR);
}

export function findSearchInput(root = document) {
  return root.querySelector(SEARCH_NUMBER_INPUT_SELECTOR);
}

export function findSearchResultRow(root = document) {
  return root.querySelector(SEARCH_RESULT_ROW_SELECTOR);
}

export function findComposeBox(root = document) {
  return root.querySelector(CONVERSATION_COMPOSE_BOX_SELECTOR);
}

export function findSendButton(root = document) {
  return root.querySelector(SEND_BUTTON_SELECTOR);
}
