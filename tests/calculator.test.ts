// ============================================================================
// AI Usage Counter — Calculator Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import { calculatePercentage, getVisualState, formatPercentage, formatTokenCount, clamp } from '../src/usage/calculator';

describe('clamp', () => {
  it('clamps value within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe('calculatePercentage', () => {
  it('calculates basic percentage', () => {
    expect(calculatePercentage(25, 100)).toBe(25);
    expect(calculatePercentage(50, 100)).toBe(50);
    expect(calculatePercentage(75, 100)).toBe(75);
  });

  it('clamps to 0-100 range', () => {
    expect(calculatePercentage(150, 100)).toBe(100);
    expect(calculatePercentage(-10, 100)).toBe(0);
  });

  it('handles division by zero', () => {
    expect(calculatePercentage(50, 0)).toBe(0);
  });

  it('handles negative limit', () => {
    expect(calculatePercentage(50, -100)).toBe(0);
  });

  it('handles NaN inputs', () => {
    expect(calculatePercentage(NaN, 100)).toBe(0);
    expect(calculatePercentage(50, NaN)).toBe(0);
  });

  it('handles zero/zero', () => {
    expect(calculatePercentage(0, 0)).toBe(0);
  });

  it('calculates fractional percentages', () => {
    const result = calculatePercentage(228, 1000);
    expect(result).toBeCloseTo(22.8, 1);
  });
});

describe('getVisualState', () => {
  it('returns normal for 0-69%', () => {
    expect(getVisualState(0)).toBe('normal');
    expect(getVisualState(50)).toBe('normal');
    expect(getVisualState(69)).toBe('normal');
    expect(getVisualState(69.9)).toBe('normal');
  });

  it('returns warning for 70-89%', () => {
    expect(getVisualState(70)).toBe('warning');
    expect(getVisualState(80)).toBe('warning');
    expect(getVisualState(89)).toBe('warning');
    expect(getVisualState(89.9)).toBe('warning');
  });

  it('returns critical for 90-99%', () => {
    expect(getVisualState(90)).toBe('critical');
    expect(getVisualState(95)).toBe('critical');
    expect(getVisualState(99)).toBe('critical');
    expect(getVisualState(99.9)).toBe('critical');
  });

  it('returns exhausted at 100%', () => {
    expect(getVisualState(100)).toBe('exhausted');
    expect(getVisualState(100.5)).toBe('exhausted');
  });

  it('returns unknown for NaN/negative', () => {
    expect(getVisualState(NaN)).toBe('unknown');
    expect(getVisualState(-1)).toBe('unknown');
    expect(getVisualState(-20)).toBe('unknown');
  });
});

describe('formatPercentage', () => {
  it('formats with one decimal place', () => {
    expect(formatPercentage(22.8)).toBe('22.8%');
    expect(formatPercentage(100)).toBe('100.0%');
    expect(formatPercentage(0)).toBe('0.0%');
  });

  it('handles NaN', () => {
    expect(formatPercentage(NaN)).toBe('0.0%');
  });

  it('rounds correctly', () => {
    expect(formatPercentage(22.85)).toBe('22.9%');
    expect(formatPercentage(22.84)).toBe('22.8%');
  });
});

describe('formatTokenCount', () => {
  it('formats thousands', () => {
    expect(formatTokenCount(12400)).toBe('~12.4k');
    expect(formatTokenCount(1000)).toBe('~1k');
  });

  it('formats millions', () => {
    expect(formatTokenCount(2500000)).toBe('~2.5m');
  });

  it('formats small numbers', () => {
    expect(formatTokenCount(500)).toBe('~500');
  });

  it('marks exact counts differently', () => {
    expect(formatTokenCount(12400, true)).toBe('12.4k');
    expect(formatTokenCount(500, true)).toBe('500');
  });

  it('handles zero and NaN', () => {
    expect(formatTokenCount(0)).toBe('~0');
    expect(formatTokenCount(NaN)).toBe('~0');
    expect(formatTokenCount(-5)).toBe('~0');
  });
});
