// ============================================================================
// AI Usage Counter — In-Composer Usage Group & Bar Component
// ============================================================================

import type { UsageMetric, VisualState } from '../types';

/**
 * Creates an in-composer usage group with text and pill progress bar.
 * Matches Image 3 reference.
 *
 * Left alignment:  Text + Bar
 * Right alignment: Bar + Text
 * Single mode:     Text on far left, Bar on far right (full width)
 */
export function createUsageGroup(
  metric: UsageMetric,
  state: VisualState,
  options: {
    isRightAligned?: boolean;
    isSingle?: boolean;
    resetText?: string;
    estimated?: boolean;
  } = {}
): HTMLElement {
  const { isRightAligned = false, isSingle = false, resetText, estimated = false } = options;

  const group = document.createElement('div');
  group.className = `cc-usageGroup${isRightAligned ? ' cc-usageGroup--weekly' : ''}${isSingle ? ' cc-usageGroup--single' : ''}`;

  const pct = Math.min(100, Math.max(0, metric.percentage));

  // 1. Text element
  const textSpan = document.createElement('span');
  textSpan.className = `cc-usageText state-${state}`;

  const label = metric.label || (isRightAligned ? 'Weekly' : 'Session');
  const cleanReset = resetText ? resetText.replace('resets in ', '') : '';
  const resetPart = cleanReset ? ` · resets in ${cleanReset}` : '';

  if (state === 'exhausted') {
    textSpan.textContent = `${label}: Limit reached${resetPart}`;
  } else if (estimated && metric.limit > 1 && metric.used < metric.limit) {
    textSpan.textContent = `${label}: ${metric.used}/${metric.limit} (${pct.toFixed(1)}%)${resetPart}`;
  } else {
    textSpan.textContent = `${label}: ${pct.toFixed(1)}%${resetPart}`;
  }

  // 2. Bar element
  const bar = document.createElement('div');
  bar.className = 'cc-bar';
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', String(pct.toFixed(1)));
  bar.setAttribute('aria-label', `${label}: ${pct.toFixed(1)}%`);

  const barFill = document.createElement('div');
  barFill.className = `cc-barFill state-${state}`;
  barFill.style.width = `${pct}%`;

  // White tip marker on the bar
  if (pct > 0) {
    const marker = document.createElement('div');
    marker.className = 'cc-barMarker';
    barFill.appendChild(marker);
  }

  bar.appendChild(barFill);

  // Layout order:
  // - Right-aligned: Bar first, then Text
  // - Left / Single: Text first, then Bar
  if (isRightAligned) {
    group.appendChild(bar);
    group.appendChild(textSpan);
  } else {
    group.appendChild(textSpan);
    group.appendChild(bar);
  }

  return group;
}

/**
 * Update an existing usage group with fresh data.
 */
export function updateUsageGroup(
  group: HTMLElement,
  metric: UsageMetric,
  state: VisualState,
  options: {
    isRightAligned?: boolean;
    isSingle?: boolean;
    resetText?: string;
    estimated?: boolean;
  } = {}
): void {
  const pct = Math.min(100, Math.max(0, metric.percentage));
  const label = metric.label || (options.isRightAligned ? 'Weekly' : 'Session');
  const cleanReset = options.resetText ? options.resetText.replace('resets in ', '') : '';
  const resetPart = cleanReset ? ` · resets in ${cleanReset}` : '';

  const textSpan = group.querySelector<HTMLElement>('.cc-usageText');
  if (textSpan) {
    textSpan.className = `cc-usageText state-${state}`;
    if (state === 'exhausted') {
      textSpan.textContent = `${label}: Limit reached${resetPart}`;
    } else if (options.estimated && metric.limit > 1 && metric.used < metric.limit) {
      textSpan.textContent = `${label}: ${metric.used}/${metric.limit} (${pct.toFixed(1)}%)${resetPart}`;
    } else {
      textSpan.textContent = `${label}: ${pct.toFixed(1)}%${resetPart}`;
    }
  }

  const barFill = group.querySelector<HTMLElement>('.cc-barFill');
  if (barFill) {
    barFill.className = `cc-barFill state-${state}`;
    barFill.style.width = `${pct}%`;

    const existingMarker = barFill.querySelector('.cc-barMarker');
    if (pct > 0 && !existingMarker) {
      const marker = document.createElement('div');
      marker.className = 'cc-barMarker';
      barFill.appendChild(marker);
    } else if (pct === 0 && existingMarker) {
      existingMarker.remove();
    }
  }

  const bar = group.querySelector<HTMLElement>('.cc-bar');
  if (bar) {
    bar.setAttribute('aria-valuenow', String(pct.toFixed(1)));
  }
}
