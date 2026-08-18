// ============================================================================
// AI Usage Counter — In-Composer Native UI Styles (Shadow DOM Encapsulated)
// ============================================================================

/**
 * Returns the CSS stylesheet for the in-composer native usage bar.
 * Matches the reference design in Image 3 exactly.
 */
export function getStyles(): string {
  return `
    :host {
      --cc-text: #9ca3af;
      --cc-text-hover: #e5e7eb;
      --cc-bar-border: rgba(255, 255, 255, 0.22);
      --cc-bar-bg: rgba(0, 0, 0, 0.25);
      --cc-fill-normal: #3b82f6;
      --cc-fill-warning: #f59e0b;
      --cc-fill-critical: #ef4444;
      --cc-fill-exhausted: #dc2626;
      --cc-marker: #ffffff;
      --cc-divider: rgba(255, 255, 255, 0.08);
      --cc-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", system-ui, sans-serif;

      display: block !important;
      width: 100% !important;
      box-sizing: border-box !important;
      clear: both !important;
      font-family: var(--cc-font);
      font-size: 11px;
      line-height: 1.3;
      color: var(--cc-text);
      user-select: none;
      contain: layout style;
      -webkit-font-smoothing: antialiased;
      margin-top: 2px;
    }

    /* ── Light Mode Override ─────────────────────────────────────── */
    @media (prefers-color-scheme: light) {
      :host {
        --cc-text: #6b7280;
        --cc-text-hover: #1f2937;
        --cc-bar-border: rgba(0, 0, 0, 0.2);
        --cc-bar-bg: rgba(0, 0, 0, 0.04);
        --cc-fill-normal: #2563eb;
        --cc-marker: #ffffff;
        --cc-divider: rgba(0, 0, 0, 0.06);
      }
    }

    :host-context([data-theme="dark"]),
    :host-context(.dark),
    :host-context([class*="dark"]) {
      --cc-text: #9ca3af;
      --cc-text-hover: #e5e7eb;
      --cc-bar-border: rgba(255, 255, 255, 0.22);
      --cc-bar-bg: rgba(0, 0, 0, 0.25);
      --cc-fill-normal: #3b82f6;
      --cc-marker: #ffffff;
      --cc-divider: rgba(255, 255, 255, 0.08);
    }

    /* ── In-Composer Dedicated Usage Row ─────────────────────────── */
    .cc-usageRow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 5px 12px 6px 12px;
      width: 100%;
      box-sizing: border-box;
      background: transparent;
      border-top: 1px solid var(--cc-divider);
      transition: opacity 0.15s ease;
    }

    .cc-usageRow.single-metric {
      justify-content: flex-start;
      gap: 10px;
    }

    /* ── Usage Groups (Left / Right) ─────────────────────────────── */
    .cc-usageGroup {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex-shrink: 0;
    }

    .cc-usageGroup--weekly {
      justify-content: flex-end;
      margin-left: auto;
    }

    .cc-usageText {
      font-size: 11px;
      color: var(--cc-text);
      white-space: nowrap;
      letter-spacing: -0.1px;
    }

    .cc-usageText.state-warning {
      color: var(--cc-fill-warning);
    }

    .cc-usageText.state-critical {
      color: var(--cc-fill-critical);
    }

    .cc-usageText.state-exhausted {
      color: var(--cc-fill-exhausted);
      font-weight: 600;
    }

    /* ── Pill Progress Bar ───────────────────────────────────────── */
    .cc-bar {
      width: 110px;
      height: 6px;
      box-sizing: border-box;
      border: 1px solid var(--cc-bar-border);
      border-radius: 9999px;
      background: var(--cc-bar-bg);
      position: relative;
      overflow: hidden;
      flex-shrink: 0;
    }

    .cc-barFill {
      height: 100%;
      border-radius: 9999px;
      background: var(--cc-fill-normal);
      position: relative;
      transition: width 0.35s ease;
      min-width: 0;
      max-width: 100%;
    }

    .cc-barFill.state-warning {
      background: var(--cc-fill-warning);
    }

    .cc-barFill.state-critical {
      background: var(--cc-fill-critical);
    }

    .cc-barFill.state-exhausted {
      background: var(--cc-fill-exhausted);
      animation: pulse-exhausted 1.4s infinite ease-in-out;
    }

    @keyframes pulse-exhausted {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }

    /* ── White End Marker on Bar ─────────────────────────────────── */
    .cc-barMarker {
      position: absolute;
      right: 0;
      top: 0;
      bottom: 0;
      width: 1.5px;
      background: var(--cc-marker);
      border-radius: 1px;
    }

    /* ── Status Message ──────────────────────────────────────────── */
    .cc-status {
      font-size: 10.5px;
      color: var(--cc-text);
      padding: 2px 4px;
    }

    /* ── Responsive Stacking for narrow windows ──────────────────── */
    @media (max-width: 520px) {
      .cc-usageRow {
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
      }
      .cc-usageGroup--weekly {
        margin-left: 0;
        justify-content: flex-start;
      }
      .cc-bar {
        width: 80px;
      }
    }
  `;
}
