// ============================================================================
// AI Usage Counter — Popup Script
// ============================================================================

import { getVisualState, formatPercentage } from '../usage/calculator';
import { formatCountdown } from '../usage/countdown';
import type { UsageData, UsageMetric } from '../types';

/**
 * Popup script — reads usage data from chrome.storage.local
 * and renders it in the popup UI. Uses the same data source
 * as the injected page UI (no separate data engine).
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Show version
  const versionEl = document.getElementById('version');
  if (versionEl) {
    versionEl.textContent = `v${chrome.runtime.getManifest().version}`;
  }

  // Set up footer links
  const dashboardLink = document.getElementById('dashboard-link');
  if (dashboardLink) {
    dashboardLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: chrome.runtime.getURL('src/dashboard/dashboard.html') });
    });
  }

  const settingsLink = document.getElementById('settings-link');
  if (settingsLink) {
    settingsLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    });
  }

  // Load and display usage data
  await loadUsageData();

  // Listen for storage changes to update in real-time
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.usageCache) {
      renderUsageData(changes.usageCache.newValue ?? {});
    }
  });
});

async function loadUsageData(): Promise<void> {
  const statusDot = document.querySelector('.status-dot') as HTMLElement;
  const statusText = document.querySelector('.status-text') as HTMLElement;

  try {
    const result = await chrome.storage.local.get(['usageCache', 'lastUpdated']);
    const cache: Record<string, UsageData> = result.usageCache ?? {};

    // Determine current tab's provider
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const currentUrl = tab?.url ?? '';

    // Find matching provider data
    let activeProvider: UsageData | null = null;
    let activeProviderId = '';

    const providerHosts: Record<string, string> = {
      claude: 'claude.ai',
      chatgpt: 'chatgpt.com',
      gemini: 'gemini.google.com',
      grok: 'grok.com',
      perplexity: 'perplexity.ai',
    };

    for (const [id, host] of Object.entries(providerHosts)) {
      if (currentUrl.includes(host) && cache[id]) {
        activeProvider = cache[id];
        activeProviderId = id;
        break;
      }
    }

    if (activeProvider) {
      if (statusDot) statusDot.classList.add('connected');
      if (statusText) statusText.textContent = 'Connected';
      renderActiveProvider(activeProvider, activeProviderId);
    } else if (Object.keys(cache).length > 0) {
      // Not on a provider page, but have cached data
      if (statusDot) statusDot.classList.add('connected');
      if (statusText) statusText.textContent = 'Cached data available';
      renderUsageData(cache);
    } else {
      // No data at all
      if (statusText) statusText.textContent = 'No usage data yet';
      showEmptyState();
    }
  } catch (err) {
    console.error('[AI-Counter][Popup] Error loading data:', err);
    if (statusDot) statusDot.classList.add('error');
    if (statusText) statusText.textContent = 'Error loading data';
    showEmptyState();
  }
}

function renderActiveProvider(data: UsageData, providerId: string): void {
  // Show provider section
  const providerSection = document.getElementById('provider-section');
  const providerName = document.getElementById('provider-name');
  const providerModel = document.getElementById('provider-model');
  const emptyState = document.getElementById('empty-state');
  const metricsSection = document.getElementById('metrics-section');

  if (providerSection) providerSection.classList.remove('hidden');
  if (emptyState) emptyState.classList.add('hidden');

  const displayNames: Record<string, string> = {
    claude: 'Claude',
    chatgpt: 'ChatGPT',
    gemini: 'Gemini',
    grok: 'Grok',
    perplexity: 'Perplexity',
  };

  if (providerName) providerName.textContent = displayNames[providerId] ?? providerId;
  if (providerModel) providerModel.textContent = data.model ?? '';

  // Render metrics
  if (metricsSection) {
    metricsSection.innerHTML = '';
    renderMetrics(metricsSection, data);
  }
}

function renderUsageData(cache: Record<string, UsageData>): void {
  const metricsSection = document.getElementById('metrics-section');
  const emptyState = document.getElementById('empty-state');

  if (!metricsSection) return;

  if (Object.keys(cache).length === 0) {
    showEmptyState();
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');
  metricsSection.innerHTML = '';

  for (const [id, data] of Object.entries(cache)) {
    const displayNames: Record<string, string> = {
      claude: 'Claude',
      chatgpt: 'ChatGPT',
      gemini: 'Gemini',
      grok: 'Grok',
      perplexity: 'Perplexity',
    };

    const providerHeader = document.createElement('div');
    providerHeader.className = 'provider-name';
    providerHeader.textContent = displayNames[id] ?? id;
    providerHeader.style.fontSize = '14px';
    providerHeader.style.marginTop = '8px';
    metricsSection.appendChild(providerHeader);

    renderMetrics(metricsSection, data);
  }
}

function renderMetrics(container: HTMLElement, data: UsageData): void {
  const metricsToShow: Array<{ metric: UsageMetric; key: string }> = [];

  if (data.session) metricsToShow.push({ metric: data.session, key: 'session' });
  if (data.daily) metricsToShow.push({ metric: data.daily, key: 'daily' });
  if (data.weekly) metricsToShow.push({ metric: data.weekly, key: 'weekly' });
  if (data.monthly) metricsToShow.push({ metric: data.monthly, key: 'monthly' });
  if (data.context) metricsToShow.push({ metric: data.context, key: 'context' });
  if (data.requests) metricsToShow.push({ metric: data.requests, key: 'requests' });

  if (metricsToShow.length === 0) {
    const noData = document.createElement('div');
    noData.className = 'popup-metric-label';
    noData.textContent = 'Usage unavailable';
    container.appendChild(noData);
    return;
  }

  for (const { metric } of metricsToShow) {
    const metricEl = document.createElement('div');
    metricEl.className = 'popup-metric';

    const pct = Math.min(100, Math.max(0, metric.percentage));
    const state = getVisualState(pct);

    // Header: label + value
    const header = document.createElement('div');
    header.className = 'popup-metric-header';

    const label = document.createElement('span');
    label.className = 'popup-metric-label';
    label.textContent = metric.label ?? 'Usage';
    header.appendChild(label);

    const value = document.createElement('span');
    value.className = `popup-metric-value text-${state}`;
    value.textContent = state === 'exhausted' ? 'Limit reached' : formatPercentage(pct);
    header.appendChild(value);

    metricEl.appendChild(header);

    // Progress bar
    const progress = document.createElement('div');
    progress.className = 'popup-progress';

    const fill = document.createElement('div');
    fill.className = `popup-progress-fill ${state}`;
    fill.style.width = `${pct}%`;
    progress.appendChild(fill);
    metricEl.appendChild(progress);

    // Reset timer
    if (metric.resetAt) {
      const resetEl = document.createElement('div');
      resetEl.className = 'popup-metric-reset';
      resetEl.textContent = formatCountdown(metric.resetAt);
      metricEl.appendChild(resetEl);
    }

    // Estimated badge
    if (data.estimated) {
      const estBadge = document.createElement('span');
      estBadge.className = 'estimated-badge';
      estBadge.textContent = 'Estimated';
      metricEl.appendChild(estBadge);
    }

    container.appendChild(metricEl);
  }
}

function showEmptyState(): void {
  const emptyState = document.getElementById('empty-state');
  const providerSection = document.getElementById('provider-section');
  const metricsSection = document.getElementById('metrics-section');

  if (emptyState) emptyState.classList.remove('hidden');
  if (providerSection) providerSection.classList.add('hidden');
  if (metricsSection) metricsSection.innerHTML = '';
}
