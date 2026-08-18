// ============================================================================
// AI Usage Counter — In-Composer Native UI Styles (Shadow DOM Encapsulated)
// ============================================================================

/**
 * Returns the CSS stylesheet for the in-composer native usage bar.
 * Matches the reference design with enlarged, perfectly vertically centered layout.
 */
export function getStyles(): string {
  return `
    :host {
      --cc-text: #9ca3af;
      --cc-text-hover: #f3f4f6;
      --cc-bar-border: rgba(255, 255, 255, 0.22);
      --cc-bar-bg: rgba(0, 0, 0, 0.3);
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
      font-size: 12.5px;
      line-height: 1;
      color: var(--cc-text);
      user-select: none;
      contain: layout style;
      -webkit-font-smoothing: antialiased;
      margin-top: 4px;
    }

    /* ── Light Mode Override ─────────────────────────────────────── */
    @media (prefers-color-scheme: light) {
      :host {
        --cc-text: #6b7280;
        --cc-text-hover: #111827;
        --cc-bar-border: rgba(0, 0, 0, 0.22);
        --cc-bar-bg: rgba(0, 0, 0, 0.05);
        --cc-fill-normal: #2563eb;
        --cc-marker: #ffffff;
        --cc-divider: rgba(0, 0, 0, 0.07);
      }
    }

    :host-context([data-theme="dark"]),
    :host-context(.dark),
    :host-context([class*="dark"]) {
      --cc-text: #9ca3af;
      --cc-text-hover: #f3f4f6;
      --cc-bar-border: rgba(255, 255, 255, 0.22);
      --cc-bar-bg: rgba(0, 0, 0, 0.3);
      --cc-fill-normal: #3b82f6;
      --cc-marker: #ffffff;
      --cc-divider: rgba(255, 255, 255, 0.08);
    }

    /* ── In-Composer Dedicated Usage Row ─────────────────────────── */
    .cc-usageRow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 6px 14px 7px 14px;
      width: 100%;
      box-sizing: border-box;
      background: transparent;
      border-top: 1px solid var(--cc-divider);
      transition: opacity 0.15s ease;
      min-height: 28px;
    }

    .cc-usageRow.single-metric {
      justify-content: space-between;
    }

    /* ── Usage Groups (Left / Right / Single) ────────────────────── */
    .cc-usageGroup {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex-shrink: 0;
    }

    .cc-usageGroup--single {
      width: 100%;
      justify-content: space-between;
      flex: 1;
    }

    .cc-usageGroup--weekly {
      justify-content: flex-end;
      margin-left: auto;
    }

    .cc-usageText {
      font-size: 12px;
      font-weight: 450;
      color: var(--cc-text);
      white-space: nowrap;
      letter-spacing: -0.1px;
      line-height: 1;
      display: inline-flex;
      align-items: center;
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
      width: 130px;
      height: 7.5px;
      box-sizing: border-box;
      border: 1px solid var(--cc-bar-border);
      border-radius: 9999px;
      background: var(--cc-bar-bg);
      position: relative;
      overflow: hidden;
      flex-shrink: 0;
      display: inline-block;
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
      width: 2px;
      background: var(--cc-marker);
      border-radius: 1px;
    }

    /* ── Status Message ──────────────────────────────────────────── */
    .cc-status {
      font-size: 11.5px;
      color: var(--cc-text);
      padding: 2px 4px;
      display: inline-flex;
      align-items: center;
    }

    /* ── Responsive Stacking for narrow windows ──────────────────── */
    @media (max-width: 540px) {
      .cc-usageRow {
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
      }
      .cc-usageGroup--weekly {
        margin-left: 0;
        justify-content: flex-start;
      }
      .cc-bar {
        width: 90px;
      }
    }
  `;
}
