// ============================================================================
// AI Usage Counter — Reset Timer Component
// ============================================================================

/**
 * Creates a reset timer display element.
 * Shows: "resets in 4h 43m"
 */
export function createResetTimer(resetText: string): HTMLElement {
  const span = document.createElement('span');
  span.className = 'ai-counter-metric-reset';
  span.setAttribute('data-reset-timer', 'true');
  span.textContent = resetText;
  return span;
}

/**
 * Update a reset timer element with new text.
 */
export function updateResetTimer(element: HTMLElement, resetText: string): void {
  element.textContent = resetText;
}
