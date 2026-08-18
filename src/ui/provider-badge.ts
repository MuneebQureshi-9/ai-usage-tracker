// ============================================================================
// AI Usage Counter — Provider Badge Component
// ============================================================================

/**
 * Creates a compact provider/model badge.
 * Example: "● Claude · Sonnet 3.7"
 */
export function createProviderBadge(
  providerName: string,
  modelName?: string | null
): HTMLElement {
  const badge = document.createElement('div');
  badge.className = 'ai-counter-badge';

  const dot = document.createElement('span');
  dot.className = 'dot';
  badge.appendChild(dot);

  const text = document.createElement('span');
  text.textContent = modelName ? `${providerName} · ${modelName}` : providerName;
  text.setAttribute('data-badge-text', 'true');
  badge.appendChild(text);

  return badge;
}

/**
 * Update a provider badge with new provider/model info.
 */
export function updateProviderBadge(
  element: HTMLElement,
  providerName: string,
  modelName?: string | null
): void {
  const textEl = element.querySelector<HTMLElement>('[data-badge-text]');
  if (textEl) {
    textEl.textContent = modelName ? `${providerName} · ${modelName}` : providerName;
  }
}
