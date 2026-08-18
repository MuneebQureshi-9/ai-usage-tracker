// ============================================================================
// AI Usage Counter — Sleek Main UI Container (Shadow DOM)
// ============================================================================

import type { UsageData, UsageMetric, UserSettings, VisualState } from '../types';
import { getStyles } from './styles';
import { createUsageBar } from './usage-bar';
import { createProviderBadge } from './provider-badge';
import { getVisualState } from '../usage/calculator';
import { formatCountdown } from '../usage/countdown';

const CONTAINER_ID = 'ai-usage-counter-host';
const GUARD_ATTR = 'data-ai-usage-counter';

/**
 * The main usage container that creates and manages the Shadow DOM UI.
 */
export class UsageContainer {
  private hostElement: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private rootDiv: HTMLElement | null = null;
  private removalObserver: MutationObserver | null = null;
  private countdownIntervals: ReturnType<typeof setInterval>[] = [];
  private metricsContainer: HTMLElement | null = null;
  private currentData: UsageData | null = null;
  private settings: UserSettings;

  constructor(settings: UserSettings) {
    this.settings = settings;
  }

  /**
   * Inject the usage counter UI after the specified container element.
   */
  inject(afterElement: HTMLElement): boolean {
    try {
      // Clean up any stale host element
      const existing = document.querySelector(`[${GUARD_ATTR}]`);
      if (existing && existing !== this.hostElement) {
        existing.remove();
      }

      // Create host element with Shadow DOM
      this.hostElement = document.createElement('div');
      this.hostElement.id = CONTAINER_ID;
      this.hostElement.setAttribute(GUARD_ATTR, 'true');

      // Attach shadow DOM for complete CSS isolation
      this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });

      // Inject styles
      const styleEl = document.createElement('style');
      styleEl.textContent = getStyles();
      this.shadowRoot.appendChild(styleEl);

      // Create root container
      this.rootDiv = document.createElement('div');
      this.rootDiv.className = `ai-counter-root${this.settings.compactMode ? ' compact' : ''}`;
      this.shadowRoot.appendChild(this.rootDiv);

      // Insert after the composer container
      afterElement.insertAdjacentElement('afterend', this.hostElement);

      // Watch for removal (e.g. React unmounting) to re-attach
      this.watchForRemoval(afterElement);

      return true;
    } catch (err) {
      console.error('[AI-Counter] Failed to inject UI:', err);
      return false;
    }
  }

  /**
   * Remove the UI from the DOM and clean up.
   */
  remove(): void {
    this.clearCountdowns();

    if (this.removalObserver) {
      this.removalObserver.disconnect();
      this.removalObserver = null;
    }

    if (this.hostElement?.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }

    this.hostElement = null;
    this.shadowRoot = null;
    this.rootDiv = null;
    this.metricsContainer = null;
  }

  /**
   * Check if the UI is currently injected in the DOM.
   */
  isInjected(): boolean {
    return this.hostElement !== null && document.contains(this.hostElement);
  }

  /**
   * Update the displayed usage data.
   */
  update(data: UsageData): void {
    this.currentData = data;

    if (!this.rootDiv || !this.shadowRoot) return;

    // Clear existing content
    this.rootDiv.innerHTML = '';
    this.clearCountdowns();

    // ── Header with provider badge ───────────────────────────────
    if (this.settings.showModel) {
      const header = document.createElement('div');
      header.className = 'ai-counter-header';

      const badge = createProviderBadge(
        this.getProviderDisplayName(data.provider),
        data.model
      );
      header.appendChild(badge);

      if (data.estimated) {
        const estBadge = document.createElement('span');
        estBadge.className = 'ai-counter-est-pill';
        estBadge.textContent = 'EST.';
        header.appendChild(estBadge);
      }

      this.rootDiv.appendChild(header);
    }

    // ── Metrics ──────────────────────────────────────────────────
    this.metricsContainer = document.createElement('div');
    this.metricsContainer.className = 'ai-counter-metrics';

    const metrics = this.collectVisibleMetrics(data);

    if (metrics.length === 0) {
      this.showStatus('Usage unavailable');
    } else {
      for (const { metric, state, resetText, estimated } of metrics) {
        const bar = createUsageBar(metric, state, {
          showReset: this.settings.showResetTimers,
          resetText,
          estimated,
          compact: this.settings.compactMode,
        });
        this.metricsContainer.appendChild(bar);

        // Start countdown if there's a reset timestamp
        if (metric.resetAt && this.settings.showResetTimers) {
          this.startCountdown(metric.resetAt, bar);
        }
      }
      this.rootDiv.appendChild(this.metricsContainer);
    }
  }

  /**
   * Show a minimalist status message.
   */
  showStatus(message: string, isError = false): void {
    if (!this.rootDiv) return;

    const existing = this.rootDiv.querySelector('.ai-counter-status');
    if (existing) existing.remove();

    const statusEl = document.createElement('div');
    statusEl.className = `ai-counter-status${isError ? ' error' : ''}`;
    statusEl.textContent = message;
    this.rootDiv.appendChild(statusEl);
  }

  /**
   * Update settings and re-render if needed.
   */
  updateSettings(settings: UserSettings): void {
    this.settings = settings;

    if (this.rootDiv) {
      this.rootDiv.className = `ai-counter-root${settings.compactMode ? ' compact' : ''}`;
    }

    if (this.currentData) {
      this.update(this.currentData);
    }
  }

  // ── Private Helpers ────────────────────────────────────────────

  private collectVisibleMetrics(data: UsageData): Array<{
    metric: UsageMetric;
    state: VisualState;
    resetText: string;
    estimated: boolean;
  }> {
    const results: Array<{
      metric: UsageMetric;
      state: VisualState;
      resetText: string;
      estimated: boolean;
    }> = [];

    const addMetric = (metric: UsageMetric | undefined, show: boolean) => {
      if (!metric || !show) return;
      if (!this.settings.showEstimatedValues && data.estimated) return;

      const state = getVisualState(metric.percentage);
      const resetText = metric.resetAt
        ? formatCountdown(metric.resetAt)
        : '';

      results.push({
        metric,
        state,
        resetText,
        estimated: data.estimated ?? false,
      });
    };

    // For Claude (exact provider): show session (5-Hour) and weekly (7-Day)
    if (data.provider === 'claude') {
      addMetric(data.session, this.settings.showSessionUsage);
      addMetric(data.weekly, this.settings.showWeeklyUsage);
    } else {
      // For estimation-based providers (ChatGPT, Gemini, Grok, Perplexity):
      // Only show the primary active session/daily limit to keep the UI sleek and uncluttered
      if (data.session && this.settings.showSessionUsage) {
        addMetric(data.session, true);
      } else if (data.daily && this.settings.showDailyUsage) {
        addMetric(data.daily, true);
      } else if (data.weekly && this.settings.showWeeklyUsage) {
        addMetric(data.weekly, true);
      }
    }

    return results;
  }

  private startCountdown(resetAt: number, barElement: HTMLElement): void {
    const updateFn = () => {
      const now = Date.now();
      const resetEl = barElement.querySelector<HTMLElement>('[data-reset-timer]');
      if (!resetEl) return;

      if (now >= resetAt) {
        resetEl.textContent = '· resetting';
        return;
      }
      const text = formatCountdown(resetAt);
      resetEl.textContent = `· ${text.replace('resets in ', '')}`;
    };

    const remaining = resetAt - Date.now();
    const intervalMs = remaining < 5 * 60 * 1000 ? 1000 : 60000;

    const id = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      updateFn();
    }, intervalMs);

    this.countdownIntervals.push(id);
  }

  private clearCountdowns(): void {
    for (const id of this.countdownIntervals) {
      clearInterval(id);
    }
    this.countdownIntervals = [];
  }

  private watchForRemoval(anchor: HTMLElement): void {
    this.removalObserver = new MutationObserver(() => {
      if (this.hostElement && !document.contains(this.hostElement)) {
        try {
          if (document.contains(anchor)) {
            anchor.insertAdjacentElement('afterend', this.hostElement);
          }
        } catch {
          // Will re-attach on next render
        }
      }
    });

    const observeTarget = anchor.parentElement || document.body;
    this.removalObserver.observe(observeTarget, {
      childList: true,
      subtree: true,
    });
  }

  private getProviderDisplayName(id: string): string {
    const names: Record<string, string> = {
      claude: 'Claude',
      chatgpt: 'ChatGPT',
      gemini: 'Gemini',
      grok: 'Grok',
      perplexity: 'Perplexity',
    };
    return names[id] ?? id;
  }
}
