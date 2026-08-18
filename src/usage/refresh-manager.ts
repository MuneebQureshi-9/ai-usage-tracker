import { AIProviderAdapter, UsageData } from '../types';

export interface RefreshManagerOptions {
  provider: AIProviderAdapter;
  onUpdate: (usage: UsageData) => void;
  /** Interval to poll for updates when fallback polling is active */
  pollIntervalMs?: number;
}

export interface RefreshManager {
  /** Start monitoring for usage updates */
  start(): void;
  /** Stop monitoring and clean up */
  stop(): void;
  /** Immediately fetch and update usage */
  forceRefresh(): Promise<void>;
  /** Call this when a user action (like sending a message) occurs */
  onMessage(): void;
}

/**
 * Creates a central refresh coordinator that manages when to fetch usage data.
 * It handles polling, debounce, throttling, and page visibility state.
 * 
 * @param options - Configuration options including provider and callback
 * @returns A refresh manager instance
 */
export function createRefreshManager(options: RefreshManagerOptions): RefreshManager {
  const { provider, onUpdate, pollIntervalMs = 60000 } = options;
  
  let pollingIntervalId: number | null = null;
  let messageDebounceTimer: number | null = null;
  let lastRefreshTime: number = 0;
  let isRunning: boolean = false;
  let isFetching: boolean = false;
  
  // Throttle limit: max once per 10 seconds
  const THROTTLE_MS = 10000;
  // Message delay: wait 2 seconds after message sent before refreshing
  const MESSAGE_DELAY_MS = 2000;

  const fetchUsage = async () => {
    if (isFetching || !isRunning) return;
    
    const now = Date.now();
    // Throttle checks unless forced (forceRefresh bypasses this)
    if (now - lastRefreshTime < THROTTLE_MS) {
      return;
    }

    try {
      isFetching = true;
      const data = await provider.getUsage();
      if (data && isRunning) {
        lastRefreshTime = Date.now();
        onUpdate(data);
      }
    } catch (error) {
      console.error('[RefreshManager] Failed to fetch usage:', error);
    } finally {
      isFetching = false;
    }
  };

  const schedulePolling = () => {
    if (pollingIntervalId !== null) {
      clearInterval(pollingIntervalId);
      pollingIntervalId = null;
    }

    // Only poll if page is visible
    if (typeof document !== 'undefined' && document.visibilityState !== 'hidden') {
      pollingIntervalId = window.setInterval(fetchUsage, pollIntervalMs);
    }
  };

  const handleVisibilityChange = () => {
    if (!isRunning) return;

    if (document.visibilityState === 'hidden') {
      if (pollingIntervalId !== null) {
        clearInterval(pollingIntervalId);
        pollingIntervalId = null;
      }
    } else {
      // Force an immediate refresh when returning to tab, bypassing throttle
      lastRefreshTime = 0;
      fetchUsage();
      schedulePolling();
    }
  };

  const start = () => {
    if (isRunning) return;
    isRunning = true;
    
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }
    
    // Initial fetch
    lastRefreshTime = 0;
    fetchUsage();
    schedulePolling();
  };

  const stop = () => {
    isRunning = false;
    
    if (pollingIntervalId !== null) {
      clearInterval(pollingIntervalId);
      pollingIntervalId = null;
    }
    
    if (messageDebounceTimer !== null) {
      clearTimeout(messageDebounceTimer);
      messageDebounceTimer = null;
    }

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };

  const forceRefresh = async (): Promise<void> => {
    lastRefreshTime = 0; // Bypass throttle
    await fetchUsage();
  };

  const onMessage = () => {
    if (!isRunning) return;
    
    if (messageDebounceTimer !== null) {
      clearTimeout(messageDebounceTimer);
    }
    
    messageDebounceTimer = window.setTimeout(() => {
      messageDebounceTimer = null;
      // Allow slightly faster refresh after message
      if (Date.now() - lastRefreshTime >= MESSAGE_DELAY_MS) {
        lastRefreshTime = 0; // Bypass throttle
        fetchUsage();
      }
    }, MESSAGE_DELAY_MS);
  };

  return {
    start,
    stop,
    forceRefresh,
    onMessage
  };
}
