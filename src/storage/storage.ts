// ============================================================================
// AI Usage Counter — Storage Layer
// ============================================================================

import type { UserSettings, UsageData, EstimationData, LocalState } from '../types';
import { getDefaultSettings } from '../types';

/**
 * Storage wrapper with typed access to chrome.storage.local and chrome.storage.sync.
 * Settings → sync (synced across devices)
 * Usage cache / estimates → local (device-local)
 */

// ── Settings (chrome.storage.sync) ──────────────────────────────

/**
 * Load user settings. Falls back to defaults if not found.
 */
export async function loadSettings(): Promise<UserSettings> {
  try {
    const result = await chrome.storage.sync.get('settings');
    if (result.settings) {
      return { ...getDefaultSettings(), ...result.settings };
    }
  } catch {
    // Extension context may not be available (e.g., in tests)
  }
  return getDefaultSettings();
}

/**
 * Save user settings.
 */
export async function saveSettings(settings: UserSettings): Promise<void> {
  try {
    await chrome.storage.sync.set({ settings });
  } catch (err) {
    console.error('[AI-Counter] Failed to save settings:', err);
  }
}

/**
 * Listen for settings changes.
 */
export function onSettingsChange(
  callback: (settings: UserSettings) => void
): () => void {
  const listener = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
    if (area === 'sync' && changes.settings) {
      callback({ ...getDefaultSettings(), ...changes.settings.newValue });
    }
  };

  try {
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  } catch {
    return () => {};
  }
}

// ── Usage Cache (chrome.storage.local) ──────────────────────────

/**
 * Save usage data for a provider to the local cache.
 */
export async function saveUsageCache(providerId: string, data: UsageData): Promise<void> {
  try {
    const result = await chrome.storage.local.get('usageCache');
    const cache: Record<string, UsageData> = result.usageCache ?? {};
    cache[providerId] = data;
    await chrome.storage.local.set({ usageCache: cache, lastUpdated: Date.now() });
  } catch (err) {
    console.error('[AI-Counter] Failed to save usage cache:', err);
  }
}

/**
 * Load usage data for a provider from the local cache.
 */
export async function loadUsageCache(providerId: string): Promise<UsageData | null> {
  try {
    const result = await chrome.storage.local.get('usageCache');
    const cache: Record<string, UsageData> = result.usageCache ?? {};
    return cache[providerId] ?? null;
  } catch {
    return null;
  }
}

/**
 * Load all cached usage data.
 */
export async function loadAllUsageCache(): Promise<Record<string, UsageData>> {
  try {
    const result = await chrome.storage.local.get('usageCache');
    return result.usageCache ?? {};
  } catch {
    return {};
  }
}

/**
 * Clear all usage cache data.
 */
export async function clearUsageCache(): Promise<void> {
  try {
    await chrome.storage.local.remove(['usageCache', 'lastUpdated']);
  } catch (err) {
    console.error('[AI-Counter] Failed to clear usage cache:', err);
  }
}

// ── Estimation Data (chrome.storage.local) ──────────────────────

/**
 * Save estimation data for a provider.
 */
export async function saveEstimationData(
  providerId: string,
  data: EstimationData
): Promise<void> {
  try {
    const result = await chrome.storage.local.get('estimates');
    const estimates: Record<string, EstimationData> = result.estimates ?? {};
    estimates[providerId] = data;
    await chrome.storage.local.set({ estimates });
  } catch (err) {
    console.error('[AI-Counter] Failed to save estimation data:', err);
  }
}

/**
 * Load estimation data for a provider.
 */
export async function loadEstimationData(
  providerId: string
): Promise<EstimationData | null> {
  try {
    const result = await chrome.storage.local.get('estimates');
    const estimates: Record<string, EstimationData> = result.estimates ?? {};
    return estimates[providerId] ?? null;
  } catch {
    return null;
  }
}

// ── Full State ──────────────────────────────────────────────────

/**
 * Load the complete local state.
 */
export async function loadFullState(): Promise<LocalState> {
  const settings = await loadSettings();

  let usageCache: Record<string, UsageData> = {};
  let estimates: Record<string, EstimationData> = {};
  let lastUpdated = 0;

  try {
    const result = await chrome.storage.local.get(['usageCache', 'estimates', 'lastUpdated']);
    usageCache = result.usageCache ?? {};
    estimates = result.estimates ?? {};
    lastUpdated = result.lastUpdated ?? 0;
  } catch {
    // Non-extension context
  }

  return { settings, usageCache, estimates, lastUpdated };
}
