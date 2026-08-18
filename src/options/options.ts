import { loadSettings, saveSettings } from '../storage/storage';
import { getDefaultSettings, UserSettings } from '../types';

/**
 * Maps input element IDs to UserSettings keys
 */
const SETTINGS_KEYS: (keyof UserSettings)[] = [
  'enabled',
  'showSessionUsage',
  'showWeeklyUsage',
  'showDailyUsage',
  'showContextUsage',
  'showResetTimers',
  'showModel',
  'showEstimatedValues',
  'compactMode',
  'debugMode'
];

let saveTimeout: ReturnType<typeof setTimeout>;

/**
 * Show a brief "Saved" confirmation message.
 */
function showConfirmation(message: string = 'Saved') {
  const confirmEl = document.getElementById('save-confirmation');
  if (!confirmEl) return;

  confirmEl.textContent = message;
  confirmEl.classList.remove('hidden');
  confirmEl.classList.add('visible');

  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    confirmEl.classList.remove('visible');
    setTimeout(() => confirmEl.classList.add('hidden'), 300); // Wait for fade out
  }, 2000);
}

/**
 * Extract settings from the DOM checkboxes.
 */
function getSettingsFromDOM(): UserSettings {
  const settings: Partial<UserSettings> = {};
  for (const key of SETTINGS_KEYS) {
    const el = document.getElementById(key) as HTMLInputElement | null;
    if (el) {
      settings[key] = el.checked;
    }
  }
  return settings as UserSettings;
}

/**
 * Apply settings to the DOM checkboxes.
 */
function applySettingsToDOM(settings: UserSettings) {
  for (const key of SETTINGS_KEYS) {
    const el = document.getElementById(key) as HTMLInputElement | null;
    if (el) {
      el.checked = settings[key];
    }
  }
}

/**
 * Handle a checkbox change event.
 */
async function onSettingChanged() {
  const newSettings = getSettingsFromDOM();
  await saveSettings(newSettings);
  showConfirmation();
}

/**
 * Initialize the options page.
 */
async function init() {
  // Load current settings and populate DOM
  const currentSettings = await loadSettings();
  applySettingsToDOM(currentSettings);

  // Add event listeners to all checkboxes
  for (const key of SETTINGS_KEYS) {
    const el = document.getElementById(key) as HTMLInputElement | null;
    if (el) {
      el.addEventListener('change', onSettingChanged);
    }
  }

  // Reset to Defaults
  const btnReset = document.getElementById('btn-reset');
  if (btnReset) {
    btnReset.addEventListener('click', async () => {
      const defaultSettings = getDefaultSettings();
      await saveSettings(defaultSettings);
      applySettingsToDOM(defaultSettings);
      showConfirmation('Settings reset to defaults');
    });
  }

  // Clear Usage Cache
  const btnClearCache = document.getElementById('btn-clear-cache');
  if (btnClearCache) {
    btnClearCache.addEventListener('click', () => {
      try {
        if (chrome.runtime && chrome.runtime.sendMessage) {
          chrome.runtime.sendMessage({ type: 'CLEAR_CACHE' });
          showConfirmation('Usage cache cleared');
        } else {
          showConfirmation('Cannot clear cache (extension context missing)');
        }
      } catch (err) {
        console.error('Error clearing cache:', err);
        showConfirmation('Error clearing cache');
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', init);
