import { canonicalizePhone } from './phone.js';

export function createCollector() {
  let capturing = true;
  const capturedNumbers = new Set();

  return {
    scanTexts(texts) {
      if (!capturing || !Array.isArray(texts)) {
        return;
      }

      for (const text of texts) {
        const canonicalPhone = canonicalizePhone(text);

        if (canonicalPhone) {
          capturedNumbers.add(canonicalPhone);
        }
      }
    },

    confirm() {
      capturing = false;
    },

    clear() {
      capturedNumbers.clear();
      capturing = true;
    },

    getCount() {
      return capturedNumbers.size;
    },

    getNumbers() {
      return Array.from(capturedNumbers).sort();
    },

    isCapturing() {
      return capturing;
    }
  };
}
