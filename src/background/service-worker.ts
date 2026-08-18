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

// ── Badge Updates ────────────────────────────────────────────────

/**
 * Update the extension badge with usage percentage for the active tab only.
 */
async function updateBadgeForTab(tabId: number): Promise<void> {
  try {
    const tab = await chrome.tabs.get(tabId);
    const url = tab?.url || '';

    let matchedProviderId: string | null = null;
    if (url.includes('claude.ai')) matchedProviderId = 'claude';
    else if (url.includes('chatgpt.com') || url.includes('chat.openai.com')) matchedProviderId = 'chatgpt';
    else if (url.includes('gemini.google.com')) matchedProviderId = 'gemini';
    else if (url.includes('grok.com') || url.includes('x.com/i/grok')) matchedProviderId = 'grok';
    else if (url.includes('perplexity.ai')) matchedProviderId = 'perplexity';

    if (!matchedProviderId) {
      await chrome.action.setBadgeText({ text: '', tabId });
      return;
    }

    const result = await chrome.storage.local.get('usageCache');
    const cache = result.usageCache ?? {};
    const providerData = cache[matchedProviderId] as {
      session?: { percentage?: number };
      daily?: { percentage?: number };
      weekly?: { percentage?: number };
    } | undefined;

    if (!providerData) {
      await chrome.action.setBadgeText({ text: '', tabId });
      return;
    }

    const metric = providerData.session || providerData.daily || providerData.weekly;
    if (metric && typeof metric.percentage === 'number' && Number.isFinite(metric.percentage)) {
      const clampedPct = Math.min(100, Math.max(0, Math.round(metric.percentage)));
      if (clampedPct > 0) {
        const text = `${clampedPct}%`;
        let color = '#6366f1'; // normal - indigo

        if (clampedPct >= 90) {
          color = '#ef4444'; // critical - red
        } else if (clampedPct >= 70) {
          color = '#f59e0b'; // warning - amber
        }

        await chrome.action.setBadgeText({ text, tabId });
        await chrome.action.setBadgeBackgroundColor({ color, tabId });
      } else {
        await chrome.action.setBadgeText({ text: '', tabId });
      }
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

// Update badge when active tab changes
chrome.tabs.onActivated.addListener((activeInfo) => {
  updateBadgeForTab(activeInfo.tabId);
});

// Update badge when tab navigates
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'complete' || changeInfo.url) {
    updateBadgeForTab(tabId);
  }
});
