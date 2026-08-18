// ============================================================================
// AI Usage Counter — Background Service Worker
// ============================================================================

/**
 * Service worker for the AI Usage Counter extension.
 * Handles message passing between popup/options and content scripts.
 * Runs as an MV3 service worker (no persistent background page).
 */

// ── Message Handling ─────────────────────────────────────────────

chrome.runtime.onMessage.addListener(
  (
    message: { type: string; payload?: unknown },
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void
  ): boolean => {
    try {
      switch (message.type) {
        case 'GET_USAGE': {
          // Retrieve cached usage data from storage
          chrome.storage.local.get('usageCache', (result) => {
            sendResponse({ success: true, data: result.usageCache ?? {} });
          });
          return true; // async response
        }

        case 'GET_SETTINGS': {
          chrome.storage.sync.get('settings', (result) => {
            sendResponse({ success: true, data: result.settings ?? null });
          });
          return true;
        }

        case 'SAVE_USAGE': {
          const { providerId, usageData } = message.payload as {
            providerId: string;
            usageData: unknown;
          };
          chrome.storage.local.get('usageCache', (result) => {
            const cache = result.usageCache ?? {};
            cache[providerId] = usageData;
            chrome.storage.local.set(
              { usageCache: cache, lastUpdated: Date.now() },
              () => sendResponse({ success: true })
            );
          });
          return true;
        }

        case 'GET_TAB_PROVIDER': {
          // Return current tab's provider info
          if (sender.tab?.url) {
            sendResponse({ success: true, url: sender.tab.url });
          } else {
            sendResponse({ success: false, error: 'No tab URL' });
          }
          return false;
        }

        case 'CLEAR_CACHE': {
          chrome.storage.local.remove(['usageCache', 'estimates', 'lastUpdated'], () => {
            sendResponse({ success: true });
          });
          return true;
        }

        default:
          sendResponse({ success: false, error: `Unknown message type: ${message.type}` });
          return false;
      }
    } catch (err) {
      console.error('[AI-Counter][SW] Error handling message:', err);
      sendResponse({ success: false, error: String(err) });
      return false;
    }
  }
);

// ── Extension Install/Update ─────────────────────────────────────

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.info('[AI-Counter] Extension installed');
  } else if (details.reason === 'update') {
    console.info(`[AI-Counter] Extension updated to v${chrome.runtime.getManifest().version}`);
  }
});

// ── Badge Updates (optional) ─────────────────────────────────────

/**
 * Update the extension badge with usage percentage for the active tab.
 */
async function updateBadgeForTab(tabId: number): Promise<void> {
  try {
    const result = await chrome.storage.local.get('usageCache');
    const cache = result.usageCache ?? {};

    // Find the highest usage across all providers
    let maxPercentage = -1;
    for (const data of Object.values(cache) as Array<{ session?: { percentage: number } }>) {
      if (data.session?.percentage !== undefined && data.session.percentage > maxPercentage) {
        maxPercentage = data.session.percentage;
      }
    }

    if (maxPercentage >= 0) {
      const text = `${Math.round(maxPercentage)}%`;
      let color = '#6366f1'; // normal - indigo

      if (maxPercentage >= 90) {
        color = '#ef4444'; // critical - red
      } else if (maxPercentage >= 70) {
        color = '#f59e0b'; // warning - amber
      }

      await chrome.action.setBadgeText({ text, tabId });
      await chrome.action.setBadgeBackgroundColor({ color, tabId });
    } else {
      await chrome.action.setBadgeText({ text: '', tabId });
    }
  } catch {
    // Badge update is non-critical
  }
}

// Update badge when storage changes
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.usageCache) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        updateBadgeForTab(tabs[0].id);
      }
    });
  }
});
