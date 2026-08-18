// ============================================================================
// AI Usage Counter — UI Styles (CSS-in-JS with Shadow DOM)
// ============================================================================

/**
 * Returns the full CSS stylesheet for the usage counter UI.
 * Designed for injection into a Shadow DOM to prevent host site interference.
 */
export function getStyles(): string {
  return `
    :host {
      /* CSS Custom Properties — easy theming */
      --ai-counter-bg: rgba(255, 255, 255, 0.95);
      --ai-counter-bg-hover: rgba(255, 255, 255, 1);
      --ai-counter-text: #1a1a2e;
      --ai-counter-text-muted: #6b7280;
      --ai-counter-border: rgba(0, 0, 0, 0.08);
      --ai-counter-progress-bg: #e5e7eb;
      --ai-counter-progress-normal: #6366f1;
      --ai-counter-progress-warning: #f59e0b;
      --ai-counter-progress-critical: #ef4444;
      --ai-counter-progress-exhausted: #dc2626;
      --ai-counter-badge-bg: rgba(99, 102, 241, 0.1);
      --ai-counter-badge-text: #6366f1;
      --ai-counter-font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      --ai-counter-radius: 8px;
      --ai-counter-transition: 0.2s ease;

      display: block;
      font-family: var(--ai-counter-font);
      font-size: 12px;
      line-height: 1.4;
      color: var(--ai-counter-text);
      box-sizing: border-box;
      width: 100%;
      contain: layout style;
    }

    /* ── Dark Mode ────────────────────────────────────────────────── */
    @media (prefers-color-scheme: dark) {
      :host {
        --ai-counter-bg: rgba(30, 30, 46, 0.95);
        --ai-counter-bg-hover: rgba(30, 30, 46, 1);
        --ai-counter-text: #e2e8f0;
        --ai-counter-text-muted: #94a3b8;
        --ai-counter-border: rgba(255, 255, 255, 0.08);
        --ai-counter-progress-bg: #334155;
        --ai-counter-badge-bg: rgba(99, 102, 241, 0.15);
        --ai-counter-badge-text: #818cf8;
      }
    }

    /* Host site dark mode class detection */
    :host-context([data-theme="dark"]),
    :host-context(.dark),
    :host-context([class*="dark"]) {
      --ai-counter-bg: rgba(30, 30, 46, 0.95);
      --ai-counter-bg-hover: rgba(30, 30, 46, 1);
      --ai-counter-text: #e2e8f0;
      --ai-counter-text-muted: #94a3b8;
      --ai-counter-border: rgba(255, 255, 255, 0.08);
      --ai-counter-progress-bg: #334155;
      --ai-counter-badge-bg: rgba(99, 102, 241, 0.15);
      --ai-counter-badge-text: #818cf8;
    }

    /* ── Reduced Motion ──────────────────────────────────────────── */
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }

    /* ── Container ───────────────────────────────────────────────── */
    .ai-counter-root {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px 12px;
      margin-top: 4px;
      background: var(--ai-counter-bg);
      border: 1px solid var(--ai-counter-border);
      border-radius: var(--ai-counter-radius);
      transition: background var(--ai-counter-transition);
      max-width: 100%;
      overflow: hidden;
    }

    .ai-counter-root:hover {
      background: var(--ai-counter-bg-hover);
    }

    .ai-counter-root.compact {
      padding: 4px 10px;
      gap: 4px;
    }

    /* ── Header Row (provider badge) ─────────────────────────────── */
    .ai-counter-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    /* ── Provider Badge ──────────────────────────────────────────── */
    .ai-counter-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 12px;
      background: var(--ai-counter-badge-bg);
      color: var(--ai-counter-badge-text);
      font-size: 11px;
      font-weight: 500;
      white-space: nowrap;
    }

    .ai-counter-badge .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      flex-shrink: 0;
    }

    /* ── Metrics Container ───────────────────────────────────────── */
    .ai-counter-metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
    }

    /* ── Single Metric ───────────────────────────────────────────── */
    .ai-counter-metric {
      flex: 1 1 200px;
      min-width: 150px;
    }

    .ai-counter-metric-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 3px;
    }

    .ai-counter-metric-label {
      font-weight: 500;
      font-size: 11px;
      color: var(--ai-counter-text);
      white-space: nowrap;
    }

    .ai-counter-metric-value {
      font-weight: 600;
      font-size: 12px;
      white-space: nowrap;
    }

    .ai-counter-metric-reset {
      font-size: 10px;
      color: var(--ai-counter-text-muted);
      white-space: nowrap;
    }

    .ai-counter-estimated-label {
      font-size: 9px;
      color: var(--ai-counter-text-muted);
      font-style: italic;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    /* ── Progress Bar ────────────────────────────────────────────── */
    .ai-counter-progress {
      width: 100%;
      height: 4px;
      background: var(--ai-counter-progress-bg);
      border-radius: 2px;
      overflow: hidden;
      position: relative;
    }

    .compact .ai-counter-progress {
      height: 3px;
    }

    .ai-counter-progress-fill {
      height: 100%;
      border-radius: 2px;
      transition: width 0.4s ease, background-color 0.3s ease;
      min-width: 0;
      max-width: 100%;
    }

    /* Visual states */
    .ai-counter-progress-fill.state-normal {
      background: var(--ai-counter-progress-normal);
    }

    .ai-counter-progress-fill.state-warning {
      background: var(--ai-counter-progress-warning);
    }

    .ai-counter-progress-fill.state-critical {
      background: var(--ai-counter-progress-critical);
    }

    .ai-counter-progress-fill.state-exhausted {
      background: var(--ai-counter-progress-exhausted);
      animation: pulse-bar 1.5s ease-in-out infinite;
    }

    @keyframes pulse-bar {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }

    /* Color coding for percentage text */
    .text-normal { color: var(--ai-counter-text); }
    .text-warning { color: var(--ai-counter-progress-warning); }
    .text-critical { color: var(--ai-counter-progress-critical); }
    .text-exhausted { color: var(--ai-counter-progress-exhausted); font-weight: 700; }

    /* ── Status Messages ─────────────────────────────────────────── */
    .ai-counter-status {
      font-size: 11px;
      color: var(--ai-counter-text-muted);
      text-align: center;
      padding: 4px 0;
    }

    .ai-counter-status.error {
      color: var(--ai-counter-progress-critical);
    }

    /* ── Responsive Stacking ─────────────────────────────────────── */
    @media (max-width: 480px) {
      .ai-counter-metrics {
        flex-direction: column;
        gap: 6px;
      }

      .ai-counter-metric {
        min-width: unset;
      }
    }

    /* ── Accessibility ───────────────────────────────────────────── */
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    /* ── Hidden ───────────────────────────────────────────────────── */
    .hidden {
      display: none !important;
    }
  `;
}
