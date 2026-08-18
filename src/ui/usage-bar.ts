// ============================================================================
// AI Usage Counter — Sleek Usage Bar Component
// ============================================================================

import type { UsageMetric, VisualState } from '../types';

/**
 * Creates a single minimalist usage metric bar with clean label, value, reset timer, and thin progress bar.
 */
export function createUsageBar(
  metric: UsageMetric,
  state: VisualState,
  options: {
    showReset?: boolean;
    resetText?: string;
    estimated?: boolean;
    compact?: boolean;
  } = {}
): HTMLElement {
  const { showReset = true, resetText, estimated = false } = options;

  const wrapper = document.createElement('div');
  wrapper.className = 'ai-counter-metric';

  // ── Header Row: Label + Value (Left) & Reset Timer (Right) ─────
  const header = document.createElement('div');
  header.className = 'ai-counter-metric-header';

  // Left: Label + Value
  const leftSide = document.createElement('span');

  const label = document.createElement('span');
  label.className = 'ai-counter-metric-label';
  label.textContent = metric.label ?? 'Usage';
  leftSide.appendChild(label);

  const separator = document.createTextNode(' ');
  leftSide.appendChild(separator);

  const value = document.createElement('span');
  value.className = `ai-counter-metric-value text-${state}`;
  const pct = Math.min(100, Math.max(0, metric.percentage));

  if (state === 'exhausted') {
    value.textContent = 'Limit reached';
  } else if (estimated && metric.limit > 1 && metric.used < metric.limit) {
    value.textContent = `${metric.used}/${metric.limit} (${pct.toFixed(1)}%)`;
  } else {
    value.textContent = `${pct.toFixed(1)}%`;
  }
  leftSide.appendChild(value);
  header.appendChild(leftSide);

  // Right: Reset countdown
  if (showReset && resetText) {
    const resetSpan = document.createElement('span');
    resetSpan.className = 'ai-counter-metric-reset';
    resetSpan.textContent = `· ${resetText.replace('resets in ', '')}`;
    resetSpan.setAttribute('data-reset-timer', 'true');
    header.appendChild(resetSpan);
  }

  wrapper.appendChild(header);

  // ── Progress Bar ───────────────────────────────────────────────
  const progressContainer = document.createElement('div');
  progressContainer.className = 'ai-counter-progress';
  progressContainer.setAttribute('role', 'progressbar');
  progressContainer.setAttribute('aria-valuemin', '0');
  progressContainer.setAttribute('aria-valuemax', '100');
  progressContainer.setAttribute('aria-valuenow', String(pct.toFixed(1)));
  progressContainer.setAttribute('aria-label', `${metric.label ?? 'Usage'}: ${pct.toFixed(1)}%`);

  const fill = document.createElement('div');
  fill.className = `ai-counter-progress-fill state-${state}`;
  fill.style.width = `${pct}%`;

  progressContainer.appendChild(fill);
  wrapper.appendChild(progressContainer);

  return wrapper;
}

/**
 * Update an existing usage bar element with new data.
 */
export function updateUsageBar(
  element: HTMLElement,
  metric: UsageMetric,
  state: VisualState,
  options: {
    resetText?: string;
    estimated?: boolean;
  } = {}
): void {
  const pct = Math.min(100, Math.max(0, metric.percentage));

  // Update percentage text
  const valueEl = element.querySelector<HTMLElement>('.ai-counter-metric-value');
  if (valueEl) {
    if (state === 'exhausted') {
      valueEl.textContent = 'Limit reached';
    } else if (options.estimated && metric.limit > 1 && metric.used < metric.limit) {
      valueEl.textContent = `${metric.used}/${metric.limit} (${pct.toFixed(1)}%)`;
    } else {
      valueEl.textContent = `${pct.toFixed(1)}%`;
    }
    valueEl.className = `ai-counter-metric-value text-${state}`;
  }

  // Update progress bar
  const fill = element.querySelector<HTMLElement>('.ai-counter-progress-fill');
  if (fill) {
    fill.style.width = `${pct}%`;
    fill.className = `ai-counter-progress-fill state-${state}`;
  }

  // Update aria
  const progress = element.querySelector<HTMLElement>('.ai-counter-progress');
  if (progress) {
    progress.setAttribute('aria-valuenow', String(pct.toFixed(1)));
  }

  // Update reset text
  if (options.resetText) {
    const resetEl = element.querySelector<HTMLElement>('[data-reset-timer]');
    if (resetEl) {
      resetEl.textContent = `· ${options.resetText.replace('resets in ', '')}`;
    }
  }
}
