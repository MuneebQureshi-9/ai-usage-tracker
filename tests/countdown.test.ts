// ============================================================================
// AI Usage Counter — Countdown Tests
// ============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { formatCountdown, getTimeRemaining } from '../src/usage/countdown';

describe('getTimeRemaining', () => {
  it('calculates time remaining', () => {
    const now = Date.now();
    const fourHoursFromNow = now + 4 * 60 * 60 * 1000 + 43 * 60 * 1000;

    const result = getTimeRemaining(fourHoursFromNow, now);

    expect(result.hours).toBe(4);
    expect(result.minutes).toBe(43);
    expect(result.expired).toBe(false);
    expect(result.total).toBeGreaterThan(0);
  });

  it('detects expired time', () => {
    const now = Date.now();
    const pastTime = now - 60000;

    const result = getTimeRemaining(pastTime, now);

    expect(result.expired).toBe(true);
    expect(result.total).toBeLessThanOrEqual(0);
  });

  it('handles exact current time', () => {
    const now = Date.now();
    const result = getTimeRemaining(now, now);

    expect(result.expired).toBe(true);
    expect(result.total).toBe(0);
  });

  it('calculates days correctly', () => {
    const now = Date.now();
    const twoDaysLater = now + 2 * 24 * 60 * 60 * 1000;

    const result = getTimeRemaining(twoDaysLater, now);

    expect(result.days).toBe(2);
    expect(result.expired).toBe(false);
  });

  it('calculates seconds correctly', () => {
    const now = Date.now();
    const thirtySecsLater = now + 30 * 1000;

    const result = getTimeRemaining(thirtySecsLater, now);

    expect(result.seconds).toBe(30);
    expect(result.minutes).toBe(0);
    expect(result.hours).toBe(0);
    expect(result.days).toBe(0);
  });
});

describe('formatCountdown', () => {
  it('formats hours and minutes', () => {
    const now = Date.now();
    const resetAt = now + 4 * 60 * 60 * 1000 + 43 * 60 * 1000;

    const result = formatCountdown(resetAt, now);

    expect(result).toBe('resets in 4h 43m');
  });

  it('formats minutes only', () => {
    const now = Date.now();
    const resetAt = now + 12 * 60 * 1000;

    const result = formatCountdown(resetAt, now);

    expect(result).toBe('resets in 12m');
  });

  it('formats days and hours', () => {
    const now = Date.now();
    const resetAt = now + 1 * 24 * 60 * 60 * 1000 + 21 * 60 * 60 * 1000;

    const result = formatCountdown(resetAt, now);

    expect(result).toBe('resets in 1d 21h');
  });

  it('formats seconds when under 1 minute', () => {
    const now = Date.now();
    const resetAt = now + 30 * 1000;

    const result = formatCountdown(resetAt, now);

    expect(result).toBe('resets in 30s');
  });

  it('handles expired time', () => {
    const now = Date.now();
    const resetAt = now - 60000;

    const result = formatCountdown(resetAt, now);

    expect(result).toContain('reset');
  });
});
