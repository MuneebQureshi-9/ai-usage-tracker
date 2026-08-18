import { loadAllUsageCache } from '../storage/storage';
import { getVisualState, formatPercentage } from '../usage/calculator';
import { formatCountdown } from '../usage/countdown';
import type { UsageData, UsageMetric } from '../types';

const PROVIDERS = [
  { id: 'claude', name: 'Claude' },
  { id: 'chatgpt', name: 'ChatGPT' },
  { id: 'gemini', name: 'Gemini' },
  { id: 'grok', name: 'Grok' },
  { id: 'perplexity', name: 'Perplexity' },
];

/**
 * Initializes the dashboard
 */
async function init(): Promise<void> {
  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', renderDashboard);
  }

  // Auto refresh when storage changes
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.usageCache) {
      renderDashboard().catch(err => console.error('[AI-Counter] Dashboard render error:', err));
    }
  });

  // Render initially
  try {
    await renderDashboard();
  } catch (err) {
    console.error('[AI-Counter] Initial dashboard render error:', err);
  }
  
  // Setup interval to update countdowns every second
  setInterval(updateCountdowns, 1000);
}

/**
 * Renders the dashboard data
 */
async function renderDashboard(): Promise<void> {
  const grid = document.getElementById('dashboard-grid');
  const lastUpdatedEl = document.getElementById('last-updated');
  if (!grid) return;

  const cache = await loadAllUsageCache();
  
  grid.innerHTML = '';
  let newestUpdate = 0;

  for (const provider of PROVIDERS) {
    const data = cache[provider.id];
    
    if (data && data.lastUpdated > newestUpdate) {
      newestUpdate = data.lastUpdated;
    }

    const card = document.createElement('div');
    card.className = 'provider-card';
    
    let content = `
      <div class="provider-header">
        <div>
          <div class="provider-name">${provider.name}</div>
          ${data && data.model ? `<div class="provider-model">${data.model}</div>` : ''}
        </div>
      </div>
    `;

    if (!data) {
      content += `<div class="no-data">No data yet</div>`;
    } else {
      const metrics: Array<{ key: string; data?: UsageMetric }> = [
        { key: 'session', data: data.session },
        { key: 'daily', data: data.daily },
        { key: 'weekly', data: data.weekly },
        { key: 'monthly', data: data.monthly },
        { key: 'context', data: data.context },
        { key: 'requests', data: data.requests },
        { key: 'tokens', data: data.tokens },
      ];

      let hasMetrics = false;

      for (const m of metrics) {
        if (m.data) {
          hasMetrics = true;
          content += renderMetric(m.data);
        }
      }

      if (!hasMetrics) {
        content += `<div class="no-data">No metrics available</div>`;
      }
    }

    card.innerHTML = content;
    grid.appendChild(card);
  }

  if (lastUpdatedEl && newestUpdate > 0) {
    lastUpdatedEl.textContent = `Last updated: ${new Date(newestUpdate).toLocaleTimeString()}`;
  }
}

/**
 * Renders a single metric row
 */
function renderMetric(metric: UsageMetric): string {
  const state = getVisualState(metric.percentage);
  const formattedPct = formatPercentage(metric.percentage);
  const label = metric.label || 'Usage';
  
  let resetHtml = '';
  if (metric.resetAt) {
    resetHtml = `<div class="reset-timer" data-reset-at="${metric.resetAt}">${formatCountdown(metric.resetAt)}</div>`;
  }

  return `
    <div class="metric-row">
      <div class="metric-header">
        <span class="metric-label">${label}</span>
        <span class="metric-value">${metric.used} / ${metric.limit} (${formattedPct})</span>
      </div>
      <div class="progress-container">
        <div class="progress-bar state-${state}" style="width: ${metric.percentage}%"></div>
      </div>
      ${resetHtml}
    </div>
  `;
}

/**
 * Updates all reset countdowns on the page
 */
function updateCountdowns(): void {
  const timers = document.querySelectorAll('.reset-timer');
  const now = Date.now();
  
  timers.forEach(timer => {
    const resetAtStr = timer.getAttribute('data-reset-at');
    if (resetAtStr) {
      const resetAt = parseInt(resetAtStr, 10);
      timer.textContent = formatCountdown(resetAt, now);
    }
  });
}

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  init().catch(err => console.error('[AI-Counter] Init error:', err));
});
