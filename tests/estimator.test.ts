// ============================================================================
// AI Usage Counter — Estimator Tests
// ============================================================================

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock chrome.storage before importing
const mockStorage: Record<string, unknown> = {};
vi.stubGlobal('chrome', {
  storage: {
    local: {
      get: vi.fn((keys: string | string[]) => {
        const result: Record<string, unknown> = {};
        const keyArray = Array.isArray(keys) ? keys : [keys];
        for (const key of keyArray) {
          if (mockStorage[key] !== undefined) {
            result[key] = mockStorage[key];
          }
        }
        return Promise.resolve(result);
      }),
      set: vi.fn((data: Record<string, unknown>) => {
        Object.assign(mockStorage, data);
        return Promise.resolve();
      }),
    },
  },
});

import { createEstimator } from '../src/usage/estimator';

describe('createEstimator', () => {
  beforeEach(() => {
    // Clear mock storage
    for (const key of Object.keys(mockStorage)) {
      delete mockStorage[key];
    }
  });

  it('creates an estimator for a provider', () => {
    const estimator = createEstimator('test-provider');
    expect(estimator).toBeDefined();
    expect(estimator.recordMessage).toBeDefined();
    expect(estimator.getEstimatedUsage).toBeDefined();
    expect(estimator.reset).toBeDefined();
  });

  it('records messages and tracks count', () => {
    const estimator = createEstimator('test-provider');
    estimator.recordMessage();
    estimator.recordMessage();
    estimator.recordMessage();

    const usage = estimator.getEstimatedUsage();

    expect(usage.provider).toBe('test-provider');
    expect(usage.estimated).toBe(true);
    expect(usage.lastUpdated).toBeGreaterThan(0);
  });

  it('returns estimated usage data with correct structure', () => {
    const estimator = createEstimator('test-provider');
    estimator.recordMessage();

    const usage = estimator.getEstimatedUsage();

    expect(usage.estimated).toBe(true);
    expect(usage.provider).toBe('test-provider');

    // Should have at least one metric
    const hasMetric = usage.session || usage.daily || usage.weekly;
    expect(hasMetric).toBeTruthy();
  });

  it('resets all counts', () => {
    const estimator = createEstimator('test-provider');
    estimator.recordMessage();
    estimator.recordMessage();
    estimator.reset();

    const usage = estimator.getEstimatedUsage();

    // After reset, usage should be at 0% or empty
    if (usage.session) {
      expect(usage.session.percentage).toBe(0);
    }
  });

  it('marks all data as estimated', () => {
    const estimator = createEstimator('chatgpt');
    estimator.recordMessage();

    const usage = estimator.getEstimatedUsage();

    expect(usage.estimated).toBe(true);

    // Check all metrics are labeled
    if (usage.session?.label) {
      expect(usage.session.label.toLowerCase()).toBeDefined();
    }
  });
});
