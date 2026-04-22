import { describe, expect, test } from 'vitest';
import { createCollector } from '../../src/core/collector.js';

describe('collector', () => {
  test('adds unique visible numbers and ignores duplicates', () => {
    const collector = createCollector();

    collector.scanTexts(['+55 84 9975-0506', '+55 84 9975-0506', '+55 81 9842-5072']);

    expect(collector.getCount()).toBe(2);
    expect(collector.getNumbers()).toEqual(['+558198425072', '+558499750506']);
  });

  test('freezes capture after confirmation', () => {
    const collector = createCollector();

    collector.scanTexts(['+55 84 9975-0506']);
    collector.confirm();
    collector.scanTexts(['+55 11 95598-3407']);

    expect(collector.getCount()).toBe(1);
    expect(collector.isCapturing()).toBe(false);
  });

  test('clears captured state', () => {
    const collector = createCollector();

    collector.scanTexts(['+55 84 9975-0506']);
    collector.clear();

    expect(collector.getCount()).toBe(0);
    expect(collector.getNumbers()).toEqual([]);
    expect(collector.isCapturing()).toBe(true);
  });
});
