// ============================================================================
// AI Usage Counter — In-Composer UI Container (Shadow DOM)
// ============================================================================

import type { UsageData, UsageMetric, UserSettings, VisualState } from '../types';
import { getStyles } from './styles';
import { createUsageGroup, updateUsageGroup } from './usage-bar';
import { getVisualState } from '../usage/calculator';
import { formatCountdown } from '../usage/countdown';

const CONTAINER_ID = 'ai-usage-counter-host';
const GUARD_ATTR = 'data-ai-usage-counter';

/**
 * The in-composer usage container that injects directly inside the chat prompt card.
 */
export class UsageContainer {
  private hostElement: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private usageRow: HTMLElement | null = null;
  private removalObserver: MutationObserver | null = null;
  private countdownIntervals: ReturnType<typeof setInterval>[] = [];
  private currentData: UsageData | null = null;
  private settings: UserSettings;

  constructor(settings: UserSettings) {
    this.settings = settings;
  }

  /**
   * Inject the usage counter UI inside the specified container element.
   */
  inject(targetContainer: HTMLElement): boolean {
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

      // Create root usage row
      this.usageRow = document.createElement('div');
      this.usageRow.className = 'cc-usageRow';
      this.shadowRoot.appendChild(this.usageRow);

      // Insert inside at the bottom of the composer container
      targetContainer.appendChild(this.hostElement);

      // Watch for removal (e.g. React re-rendering) to re-attach
      this.watchForRemoval(targetContainer);

      return true;
    } catch (err) {
      console.error('[AI-Counter] Failed to inject in-composer UI:', err);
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
    this.usageRow = null;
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

    if (!this.usageRow || !this.shadowRoot) return;

    this.usageRow.innerHTML = '';
    this.clearCountdowns();

    const isClaude = data.provider === 'claude';

    if (isClaude) {
      // ── Claude Layout (Image 3 Reference): Session on Left, Weekly on Right ──
      const sessionMetric = data.session;
      const weeklyMetric = data.weekly;

      if (!sessionMetric && !weeklyMetric) {
        this.showStatus('Usage unavailable');
        return;
      }

      this.usageRow.className = 'cc-usageRow';

      // Left: Session (5-Hour Window)
      if (sessionMetric && this.settings.showSessionUsage) {
        const state = getVisualState(sessionMetric.percentage);
        const resetText = sessionMetric.resetAt ? formatCountdown(sessionMetric.resetAt) : '';
        const group = createUsageGroup(sessionMetric, state, {
          isRightAligned: false,
          resetText,
          estimated: false,
        });
        this.usageRow.appendChild(group);

        if (sessionMetric.resetAt && this.settings.showResetTimers) {
          this.startCountdown(sessionMetric.resetAt, group, sessionMetric, state, false);
        }
      }

      // Right: Weekly (7-Day Window)
      if (weeklyMetric && this.settings.showWeeklyUsage) {
        const state = getVisualState(weeklyMetric.percentage);
        const resetText = weeklyMetric.resetAt ? formatCountdown(weeklyMetric.resetAt) : '';
        const group = createUsageGroup(weeklyMetric, state, {
          isRightAligned: true,
          resetText,
          estimated: false,
        });
        this.usageRow.appendChild(group);

        if (weeklyMetric.resetAt && this.settings.showResetTimers) {
          this.startCountdown(weeklyMetric.resetAt, group, weeklyMetric, state, true);
        }
      }
    } else {
      // ── Other Providers (ChatGPT, Gemini, Grok, Perplexity) ──
      // Single sleek primary session/daily limit line (Text on left, Bar on right)
      const primaryMetric = data.session || data.daily || data.weekly;

      if (!primaryMetric) {
        this.showStatus('Usage unavailable');
        return;
      }

      this.usageRow.className = 'cc-usageRow single-metric';

      const state = getVisualState(primaryMetric.percentage);
      const resetText = primaryMetric.resetAt ? formatCountdown(primaryMetric.resetAt) : '';
      const group = createUsageGroup(primaryMetric, state, {
        isRightAligned: false,
        isSingle: true,
        resetText,
        estimated: true,
      });
      this.usageRow.appendChild(group);

      if (primaryMetric.resetAt && this.settings.showResetTimers) {
        this.startCountdown(primaryMetric.resetAt, group, primaryMetric, state, false);
      }
    }
  }

  /**
   * Show a minimal status text.
   */
  showStatus(message: string): void {
    if (!this.usageRow) return;
    this.usageRow.innerHTML = `<span class="cc-status">${message}</span>`;
  }

  /**
   * Update settings.
   */
  updateSettings(settings: UserSettings): void {
    this.settings = settings;
    if (this.currentData) {
      this.update(this.currentData);
    }
  }

  // ── Private Countdown & Observers ──────────────────────────────

  private startCountdown(
    resetAt: number,
    groupEl: HTMLElement,
    metric: UsageMetric,
    state: VisualState,
    isRightAligned: boolean
  ): void {
    const updateFn = () => {
      const now = Date.now();
      const resetText = now >= resetAt ? 'resetting' : formatCountdown(resetAt);
      updateUsageGroup(groupEl, metric, state, {
        isRightAligned,
        isSingle: !isRightAligned && this.currentData?.provider !== 'claude',
        resetText,
        estimated: this.currentData?.estimated ?? false,
      });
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
            anchor.appendChild(this.hostElement);
          }
        } catch {
          // Will re-attach on next discovery
        }
      }
    });

    const observeTarget = anchor.parentElement || document.body;
    this.removalObserver.observe(observeTarget, {
      childList: true,
      subtree: true,
    });
  }
}
