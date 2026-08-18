import { UsageData, EstimationData } from '../types';

export interface Estimator {
  /** Record a new message being sent */
  recordMessage(): void;
  /** Build a UsageData object from the local estimates */
  getEstimatedUsage(): UsageData;
  /** Reset all estimation data */
  reset(): void;
  /** Load persisted estimation data */
  loadFromStorage(): Promise<void>;
  /** Save estimation data to persistence */
  saveToStorage(): Promise<void>;
}

const SESSION_WINDOW_MS = 5 * 60 * 60 * 1000; // 5 hours
const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const WEEKLY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Approximate default limits
const DEFAULT_SESSION_LIMIT = 80;
const DEFAULT_DAILY_LIMIT = 200;
const DEFAULT_WEEKLY_LIMIT = 1000;

/**
 * Creates a local estimator for providers that do not supply real-time usage data.
 * 
 * @param providerId - The ID of the provider to scope storage
 * @returns An Estimator instance
 */
export function createEstimator(providerId: string): Estimator {
  let data: EstimationData = createEmptyData();

  function createEmptyData(): EstimationData {
    const now = Date.now();
    return {
      messageCounts: {
        session: 0,
        daily: 0,
        weekly: 0
      },
      conversationTokens: 0,
      sessionStartedAt: now,
      dailyStartedAt: now,
      weeklyStartedAt: now,
      lastMessageAt: now
    };
  }

  function checkWindows() {
    const now = Date.now();
    let updated = false;

    if (now - data.sessionStartedAt >= SESSION_WINDOW_MS) {
      data.messageCounts.session = 0;
      data.sessionStartedAt = now;
      updated = true;
    }
    
    if (now - data.dailyStartedAt >= DAILY_WINDOW_MS) {
      data.messageCounts.daily = 0;
      data.dailyStartedAt = now;
      updated = true;
    }

    if (now - data.weeklyStartedAt >= WEEKLY_WINDOW_MS) {
      data.messageCounts.weekly = 0;
      data.weeklyStartedAt = now;
      updated = true;
    }

    return updated;
  }

  const recordMessage = () => {
    checkWindows();
    
    data.messageCounts.session += 1;
    data.messageCounts.daily += 1;
    data.messageCounts.weekly += 1;
    
    // Rough heuristic: ~4 chars per token, estimating an average message length
    // For a real implementation, this would examine actual message content
    data.conversationTokens += 250; // Add rough estimate
    
    data.lastMessageAt = Date.now();
    
    // Fire and forget save
    saveToStorage().catch(err => console.error('[Estimator] Failed to save:', err));
  };

  const getEstimatedUsage = (): UsageData => {
    checkWindows();

    const sessionPercentage = Math.min((data.messageCounts.session / DEFAULT_SESSION_LIMIT) * 100, 100);
    const dailyPercentage = Math.min((data.messageCounts.daily / DEFAULT_DAILY_LIMIT) * 100, 100);
    const weeklyPercentage = Math.min((data.messageCounts.weekly / DEFAULT_WEEKLY_LIMIT) * 100, 100);

    return {
      provider: providerId,
      estimated: true,
      lastUpdated: Date.now(),
      session: {
        used: data.messageCounts.session,
        limit: DEFAULT_SESSION_LIMIT,
        percentage: sessionPercentage,
        resetAt: data.sessionStartedAt + SESSION_WINDOW_MS,
        label: 'Session (Est.)'
      },
      daily: {
        used: data.messageCounts.daily,
        limit: DEFAULT_DAILY_LIMIT,
        percentage: dailyPercentage,
        resetAt: data.dailyStartedAt + DAILY_WINDOW_MS,
        label: 'Daily (Est.)'
      },
      weekly: {
        used: data.messageCounts.weekly,
        limit: DEFAULT_WEEKLY_LIMIT,
        percentage: weeklyPercentage,
        resetAt: data.weeklyStartedAt + WEEKLY_WINDOW_MS,
        label: 'Weekly (Est.)'
      },
      tokens: {
        used: data.conversationTokens,
        limit: 100000, // Arbitrary visual limit
        percentage: Math.min((data.conversationTokens / 100000) * 100, 100),
        label: 'Context (Est.)'
      }
    };
  };

  const reset = () => {
    data = createEmptyData();
    saveToStorage().catch(err => console.error('[Estimator] Failed to reset:', err));
  };

  const loadFromStorage = async (): Promise<void> => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const storageKey = `estimator_${providerId}`;
        const result = await chrome.storage.local.get(storageKey);
        if (result[storageKey]) {
          data = result[storageKey] as EstimationData;
          checkWindows(); // Validate windows after loading
        }
      }
    } catch (err) {
      console.warn(`[Estimator] Could not load from storage for ${providerId}:`, err);
    }
  };

  const saveToStorage = async (): Promise<void> => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        const storageKey = `estimator_${providerId}`;
        await chrome.storage.local.set({ [storageKey]: data });
      }
    } catch (err) {
      console.warn(`[Estimator] Could not save to storage for ${providerId}:`, err);
    }
  };

  return {
    recordMessage,
    getEstimatedUsage,
    reset,
    loadFromStorage,
    saveToStorage
  };
}
