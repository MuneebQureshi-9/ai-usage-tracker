// ============================================================================
// AI Usage Counter — Sleek Premium UI Styles (Shadow DOM Encapsulated)
// ============================================================================

/**
 * Returns the CSS stylesheet for the sleek, minimalist usage counter UI.
 */
export function getStyles(): string {
  return `
    :host {
      /* Premium Dark Palette (Default) */
      --ai-bg: rgba(24, 24, 27, 0.95);
      --ai-bg-hover: rgba(30, 30, 34, 0.98);
      --ai-border: rgba(255, 255, 255, 0.08);
      --ai-border-hover: rgba(255, 255, 255, 0.14);
      --ai-text-primary: #f4f4f5;
      --ai-text-secondary: #a1a1aa;
      --ai-text-muted: #71717a;
      
      /* Progress Track & Colors */
      --ai-progress-track: rgba(255, 255, 255, 0.08);
      --ai-progress-normal: #3b82f6;
      --ai-progress-normal-glow: rgba(59, 130, 246, 0.25);
      --ai-progress-warning: #f59e0b;
      --ai-progress-warning-glow: rgba(245, 158, 11, 0.25);
      --ai-progress-critical: #ef4444;
      --ai-progress-critical-glow: rgba(239, 68, 68, 0.3);
      --ai-progress-exhausted: #dc2626;

      /* Badge */
      --ai-badge-bg: rgba(59, 130, 246, 0.12);
      --ai-badge-text: #60a5fa;
      --ai-badge-dot: #3b82f6;
      --ai-pill-est-bg: rgba(255, 255, 255, 0.06);
      --ai-pill-est-text: #a1a1aa;

      display: block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", system-ui, sans-serif;
      font-size: 11px;
      line-height: 1.4;
      color: var(--ai-text-primary);
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      margin: 6px 0;
      contain: layout style;
      -webkit-font-smoothing: antialiased;
    }

    /* ── Light Mode Override ─────────────────────────────────────── */
    @media (prefers-color-scheme: light) {
      :host {
        --ai-bg: rgba(255, 255, 255, 0.96);
        --ai-bg-hover: #ffffff;
        --ai-border: rgba(0, 0, 0, 0.09);
        --ai-border-hover: rgba(0, 0, 0, 0.16);
        --ai-text-primary: #09090b;
        --ai-text-secondary: #52525b;
        --ai-text-muted: #71717a;
        --ai-progress-track: rgba(0, 0, 0, 0.06);
        --ai-badge-bg: rgba(59, 130, 246, 0.1);
        --ai-badge-text: #2563eb;
        --ai-pill-est-bg: rgba(0, 0, 0, 0.05);
        --ai-pill-est-text: #71717a;
      }
    }

    /* Host dark theme detection */
    :host-context([data-theme="dark"]),
    :host-context(.dark),
    :host-context([class*="dark"]) {
      --ai-bg: rgba(24, 24, 27, 0.95);
      --ai-bg-hover: rgba(30, 30, 34, 0.98);
      --ai-border: rgba(255, 255, 255, 0.08);
      --ai-text-primary: #f4f4f5;
      --ai-text-secondary: #a1a1aa;
      --ai-progress-track: rgba(255, 255, 255, 0.08);
      --ai-badge-bg: rgba(59, 130, 246, 0.12);
      --ai-badge-text: #60a5fa;
      --ai-pill-est-bg: rgba(255, 255, 255, 0.06);
      --ai-pill-est-text: #a1a1aa;
    }

    /* ── Main Container ──────────────────────────────────────────── */
    .ai-counter-root {
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding: 6px 12px;
      background: var(--ai-bg);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--ai-border);
      border-radius: 9px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      box-sizing: border-box;
      width: 100%;
    }

    .ai-counter-root:hover {
      background: var(--ai-bg-hover);
      border-color: var(--ai-border-hover);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
    }

    .ai-counter-root.compact {
      padding: 4px 8px;
      gap: 3px;
    }

    /* ── Header Row ──────────────────────────────────────────────── */
    .ai-counter-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    /* ── Provider & Model Badge ──────────────────────────────────── */
    .ai-counter-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--ai-badge-bg);
      color: var(--ai-badge-text);
      font-size: 10.5px;
      font-weight: 500;
      letter-spacing: -0.1px;
    }

    .ai-counter-badge .dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--ai-badge-dot);
      flex-shrink: 0;
    }

    .ai-counter-est-pill {
      font-size: 9.5px;
      font-weight: 500;
      color: var(--ai-pill-est-text);
      background: var(--ai-pill-est-bg);
      padding: 1px 5px;
      border-radius: 4px;
      letter-spacing: 0.2px;
      text-transform: uppercase;
    }

    /* ── Metrics Row ─────────────────────────────────────────────── */
    .ai-counter-metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 14px;
      align-items: stretch;
    }

    .ai-counter-metric {
      flex: 1 1 180px;
      min-width: 140px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .ai-counter-metric-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 6px;
    }

    .ai-counter-metric-label {
      font-weight: 500;
      font-size: 11px;
      color: var(--ai-text-secondary);
      letter-spacing: -0.1px;
    }

    .ai-counter-metric-value {
      font-weight: 600;
      font-size: 11.5px;
      letter-spacing: -0.1px;
    }

    .ai-counter-metric-reset {
      font-size: 10px;
      color: var(--ai-text-muted);
      font-weight: 400;
    }

    /* ── Progress Bar Track & Fill ───────────────────────────────── */
    .ai-counter-progress {
      width: 100%;
      height: 3px;
      background: var(--ai-progress-track);
      border-radius: 9999px;
      overflow: hidden;
      position: relative;
    }

    .compact .ai-counter-progress {
      height: 2.5px;
    }

    .ai-counter-progress-fill {
      height: 100%;
      border-radius: 9999px;
      transition: width 0.35s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.25s ease;
      min-width: 0;
      max-width: 100%;
    }

    /* Visual States */
    .ai-counter-progress-fill.state-normal {
      background: var(--ai-progress-normal);
      box-shadow: 0 0 6px var(--ai-progress-normal-glow);
    }

    .ai-counter-progress-fill.state-warning {
      background: var(--ai-progress-warning);
      box-shadow: 0 0 6px var(--ai-progress-warning-glow);
    }

    .ai-counter-progress-fill.state-critical {
      background: var(--ai-progress-critical);
      box-shadow: 0 0 6px var(--ai-progress-critical-glow);
    }

    .ai-counter-progress-fill.state-exhausted {
      background: var(--ai-progress-exhausted);
      animation: pulse-exhausted 1.4s infinite ease-in-out;
    }

    @keyframes pulse-exhausted {
      0%, 100% { opacity: 1; filter: drop-shadow(0 0 4px rgba(220, 38, 38, 0.6)); }
      50% { opacity: 0.6; filter: drop-shadow(0 0 1px rgba(220, 38, 38, 0.2)); }
    }

    /* Text Colors */
    .text-normal { color: var(--ai-text-primary); }
    .text-warning { color: var(--ai-progress-warning); }
    .text-critical { color: var(--ai-progress-critical); }
    .text-exhausted { color: var(--ai-progress-exhausted); font-weight: 700; }

    /* ── Status Message ──────────────────────────────────────────── */
    .ai-counter-status {
      font-size: 10.5px;
      color: var(--ai-text-muted);
      text-align: center;
      padding: 2px 0;
    }

    .ai-counter-status.error {
      color: var(--ai-progress-critical);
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

    .hidden {
      display: none !important;
    }
  `;
}
