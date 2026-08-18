// ============================================================================
// AI Usage Counter — Usage Bar Component
// ============================================================================

import type { UsageMetric, VisualState } from '../types';

/**
 * Creates a single usage metric bar with label, percentage, reset timer, and progress bar.
 *
 * Visual structure:
 * ```
 * Session: 22.8% · resets in 4h 43m
 * ███████░░░░░░░░░░░░
 * ```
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
  const { showReset = true, resetText, estimated = false, compact = false } = options;

  const wrapper = document.createElement('div');
  wrapper.className = 'ai-counter-metric';

  // ── Header Row: Label + Percentage + Reset ─────────────────────
  const header = document.createElement('div');
  header.className = 'ai-counter-metric-header';

  // Left side: label + percentage
  const leftSide = document.createElement('span');

  const label = document.createElement('span');
  label.className = 'ai-counter-metric-label';
  label.textContent = metric.label ?? 'Usage';
  leftSide.appendChild(label);

  const separator = document.createTextNode(': ');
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

  if (estimated) {
    const estLabel = document.createElement('span');
    estLabel.className = 'ai-counter-estimated-label';
    estLabel.textContent = ' (est.)';
    leftSide.appendChild(estLabel);
  }

  header.appendChild(leftSide);

  // Right side: reset timer
  if (showReset && resetText) {
    const resetSpan = document.createElement('span');
    resetSpan.className = 'ai-counter-metric-reset';
    resetSpan.textContent = `· ${resetText}`;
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

  // Screen reader text
  const srText = document.createElement('span');
  srText.className = 'sr-only';
  srText.textContent = `${metric.label ?? 'Usage'}: ${pct.toFixed(1)} percent used${estimated ? ' (estimated)' : ''}${resetText ? `, ${resetText}` : ''}`;
  wrapper.appendChild(srText);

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
      resetEl.textContent = `· ${options.resetText}`;
    }
  }

  // Update SR text
  const srEl = element.querySelector<HTMLElement>('.sr-only');
  if (srEl) {
    srEl.textContent = `${metric.label ?? 'Usage'}: ${pct.toFixed(1)} percent used${options.estimated ? ' (estimated)' : ''}${options.resetText ? `, ${options.resetText}` : ''}`;
  }
}
