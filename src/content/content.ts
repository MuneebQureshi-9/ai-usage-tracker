// ============================================================================
// AI Usage Counter — Content Script Entry Point
// ============================================================================

import { detectProvider } from '../providers/registry';
import { UsageContainer } from '../ui/container';
import { createRefreshManager } from '../usage/refresh-manager';
import { loadSettings, onSettingsChange, saveUsageCache } from '../storage/storage';
import { observeComposer, observeSPANavigation, observeMessageSend } from './observer';
import type { AIProviderAdapter, UsageData, UserSettings } from '../types';

/**
 * AI Usage Counter — Content Script
 *
 * Lifecycle:
 * 1. Page loads → content script runs
 * 2. Detect which AI provider we're on
 * 3. Initialize the provider adapter
 * 4. Wait for the chat composer to appear
 * 5. Inject the usage counter UI below the composer
 * 6. Set up refresh manager for periodic updates
 * 7. Listen for SPA navigation to re-initialize
 */

// ── Initialization Guard ─────────────────────────────────────────
const INIT_GUARD = '__ai_usage_counter_initialized__';

if ((window as unknown as Record<string, boolean>)[INIT_GUARD]) {
  // Already initialized — prevent duplicate execution
} else {
  (window as unknown as Record<string, boolean>)[INIT_GUARD] = true;
  init().catch((err) => {
    // Extension must NEVER break the host site
    console.error('[AI-Counter] Initialization failed (non-fatal):', err);
  });
}

// ── State ────────────────────────────────────────────────────────
let activeProvider: AIProviderAdapter | null = null;
let uiContainer: UsageContainer | null = null;
let refreshManager: ReturnType<typeof createRefreshManager> | null = null;
let messageSendCleanup: (() => void) | null = null;
let spaCleanup: (() => void) | null = null;
let settingsCleanup: (() => void) | null = null;
let composerObserver: { stop: () => void } | null = null;
let currentSettings: UserSettings | null = null;

// ── Main Init ────────────────────────────────────────────────────
async function init(): Promise<void> {
  try {
    // Load settings
    currentSettings = await loadSettings();

    if (!currentSettings.enabled) {
      log('info', 'Extension disabled by user settings');
      return;
    }

    // Detect provider
    const provider = detectProvider();
    if (!provider) {
      log('debug', 'No supported AI provider detected on this page');
      return;
    }

    log('info', `Detected provider: ${provider.name}`);

    // Initialize the provider
    await setupProvider(provider);

    // Listen for SPA navigation
    spaCleanup = observeSPANavigation((newUrl) => {
      log('info', `SPA navigation detected: ${newUrl}`);
      handleNavigation(newUrl);
    });

    // Listen for settings changes
    settingsCleanup = onSettingsChange((newSettings) => {
      log('info', 'Settings changed');
      currentSettings = newSettings;

      if (!newSettings.enabled) {
        teardown();
        return;
      }

      if (uiContainer) {
        uiContainer.updateSettings(newSettings);
      }
    });

    log('info', 'Content script initialized successfully');
  } catch (err) {
    console.error('[AI-Counter] Init error:', err);
  }
}

// ── Provider Setup ───────────────────────────────────────────────
async function setupProvider(provider: AIProviderAdapter): Promise<void> {
  // Clean up previous provider if switching
  if (activeProvider && activeProvider.id !== provider.id) {
    teardownProvider();
  }

  activeProvider = provider;

  try {
    await provider.initialize();
  } catch (err) {
    log('error', `Failed to initialize provider ${provider.name}`, err);
    return;
  }

  // Create UI container
  if (!currentSettings) {
    currentSettings = await loadSettings();
  }
  uiContainer = new UsageContainer(currentSettings);

  // Set up refresh manager
  refreshManager = createRefreshManager({
    provider,
    onUpdate: (data: UsageData) => {
      if (uiContainer?.isInjected()) {
        uiContainer.update(data);
      }
      // Persist to storage for popup/dashboard
      saveUsageCache(provider.id, data).catch(() => {});
    },
    pollIntervalMs: 60000,
  });

  // Also listen for provider-pushed updates
  provider.observeUsageChanges((data: UsageData) => {
    if (uiContainer?.isInjected()) {
      uiContainer.update(data);
    }
    saveUsageCache(provider.id, data).catch(() => {});
  });

  // Find and attach to composer
  findAndAttachComposer();
}

// ── Composer Discovery ───────────────────────────────────────────
function findAndAttachComposer(): void {
  if (!activeProvider || !uiContainer) return;

  // Try immediate find
  const composerInfo = activeProvider.findComposer();
  if (composerInfo) {
    attachToComposer(composerInfo.element, composerInfo.container);
    return;
  }

  // Wait for composer to appear via MutationObserver
  log('debug', 'Composer not found yet, watching for it...');
  composerObserver = observeComposer(
    () => {
      const info = activeProvider?.findComposer();
      return info?.container ?? null;
    },
    (container) => {
      const info = activeProvider?.findComposer();
      if (info) {
        attachToComposer(info.element, info.container);
      }
    },
    30000 // 30 second timeout
  );
}

function attachToComposer(composer: HTMLElement, container: HTMLElement): void {
  if (!uiContainer || !activeProvider || !refreshManager) return;

  log('info', 'Composer found, injecting UI');

  // Inject UI below the composer container
  const injected = uiContainer.inject(container);
  if (!injected) {
    log('warn', 'UI injection failed or already injected');
    return;
  }

  // Show initial loading state
  uiContainer.showStatus('Loading usage data...');

  // Start the refresh manager
  refreshManager.start();

  // Detect message sends for real-time updates
  messageSendCleanup = observeMessageSend(composer, () => {
    log('debug', 'Message send detected');
    if (activeProvider && typeof activeProvider.recordMessage === 'function') {
      activeProvider.recordMessage();
    }
    refreshManager?.onMessage();
  });
}

// ── Navigation Handling ──────────────────────────────────────────
function handleNavigation(newUrl: string): void {
  // Check if provider changed
  const newProvider = detectProvider(newUrl);

  if (!newProvider) {
    // Navigated away from supported page
    teardownProvider();
    return;
  }

  if (activeProvider && newProvider.id === activeProvider.id) {
    // Same provider, just re-find composer (new conversation, etc.)
    if (uiContainer) {
      uiContainer.remove();
    }
    if (messageSendCleanup) {
      messageSendCleanup();
      messageSendCleanup = null;
    }
    if (composerObserver) {
      composerObserver.stop();
      composerObserver = null;
    }

    // Short delay to let new page content render
    setTimeout(() => {
      findAndAttachComposer();
      // Refresh usage data for new conversation
      refreshManager?.forceRefresh().catch(() => {});
    }, 500);
  } else {
    // Provider changed — full teardown and re-setup
    teardownProvider();
    setupProvider(newProvider).catch((err) => {
      log('error', 'Failed to set up new provider after navigation', err);
    });
  }
}

// ── Teardown ─────────────────────────────────────────────────────
function teardownProvider(): void {
  if (messageSendCleanup) {
    messageSendCleanup();
    messageSendCleanup = null;
  }

  if (composerObserver) {
    composerObserver.stop();
    composerObserver = null;
  }

  if (refreshManager) {
    refreshManager.stop();
    refreshManager = null;
  }

  if (uiContainer) {
    uiContainer.remove();
    uiContainer = null;
  }

  if (activeProvider) {
    activeProvider.destroy();
    activeProvider = null;
  }
}

function teardown(): void {
  teardownProvider();

  if (spaCleanup) {
    spaCleanup();
    spaCleanup = null;
  }

  if (settingsCleanup) {
    settingsCleanup();
    settingsCleanup = null;
  }
}

// ── Logging ──────────────────────────────────────────────────────
function log(level: 'info' | 'warn' | 'error' | 'debug', message: string, data?: unknown): void {
  const prefix = '[AI-Counter]';
  switch (level) {
    case 'debug':
      if (currentSettings?.debugMode) console.debug(prefix, message, data ?? '');
      break;
    case 'info':
      console.info(prefix, message, data ?? '');
      break;
    case 'warn':
      console.warn(prefix, message, data ?? '');
      break;
    case 'error':
      console.error(prefix, message, data ?? '');
      break;
  }
}
