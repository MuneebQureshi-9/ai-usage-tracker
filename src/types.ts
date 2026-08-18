// ============================================================================
// AI Usage Counter — Core Type Definitions
// ============================================================================

/**
 * A single usage metric (e.g., session, weekly, monthly, context).
 */
export interface UsageMetric {
  /** Amount used (messages, tokens, or abstract units) */
  used: number;
  /** Maximum limit */
  limit: number;
  /** Percentage used, clamped 0–100 */
  percentage: number;
  /** ISO timestamp or Unix ms when this metric resets */
  resetAt?: number;
  /** Human-readable label (e.g., "Session", "Weekly", "Context") */
  label?: string;
}

/**
 * Unified usage data from any provider.
 */
export interface UsageData {
  provider: string;
  model?: string;

  // Time-based usage windows
  session?: UsageMetric;
  daily?: UsageMetric;
  weekly?: UsageMetric;
  monthly?: UsageMetric;

  // Resource-based metrics
  context?: UsageMetric;
  requests?: UsageMetric;
  tokens?: UsageMetric;

  /** True if values are locally estimated rather than from official provider data */
  estimated?: boolean;

  /** Unix timestamp of last data update */
  lastUpdated: number;
}

/**
 * Reset information for a provider.
 */
export interface ResetInformation {
  /** Label for this reset window */
  label: string;
  /** Unix timestamp when usage resets */
  resetAt: number;
  /** Window duration in hours */
  windowHours?: number;
}

/**
 * Visual state of a usage metric.
 */
export type VisualState = 'normal' | 'warning' | 'critical' | 'exhausted' | 'unknown';

/**
 * User-configurable settings.
 */
export interface UserSettings {
  enabled: boolean;
  showSessionUsage: boolean;
  showWeeklyUsage: boolean;
  showDailyUsage: boolean;
  showContextUsage: boolean;
  showResetTimers: boolean;
  showModel: boolean;
  showEstimatedValues: boolean;
  compactMode: boolean;
  debugMode: boolean;
}

/**
 * Default settings factory.
 */
export function getDefaultSettings(): UserSettings {
  return {
    enabled: true,
    showSessionUsage: true,
    showWeeklyUsage: true,
    showDailyUsage: true,
    showContextUsage: true,
    showResetTimers: true,
    showModel: true,
    showEstimatedValues: true,
    compactMode: false,
    debugMode: false,
  };
}

/**
 * Local persistent state stored via chrome.storage.local.
 */
export interface LocalState {
  settings: UserSettings;
  usageCache: Record<string, UsageData>;
  /** Per-provider local estimation data */
  estimates: Record<string, EstimationData>;
  lastUpdated: number;
}

/**
 * Local estimation tracking data for a single provider.
 */
export interface EstimationData {
  /** Message counts per time window */
  messageCounts: {
    /** Messages in the current session window */
    session: number;
    /** Messages today */
    daily: number;
    /** Messages this week */
    weekly: number;
  };
  /** Estimated token count for current conversation */
  conversationTokens: number;
  /** When the current session window started */
  sessionStartedAt: number;
  /** When daily count started */
  dailyStartedAt: number;
  /** When weekly count started */
  weeklyStartedAt: number;
  /** Last message timestamp */
  lastMessageAt: number;
}

/**
 * Composer detection result.
 */
export interface ComposerInfo {
  /** The composer/input element */
  element: HTMLElement;
  /** The container to inject UI after */
  container: HTMLElement;
}

/**
 * The provider adapter interface — all providers must implement this.
 */
export interface AIProviderAdapter {
  /** Unique provider identifier */
  id: string;
  /** Human-readable provider name */
  name: string;

  /** Check if the given URL belongs to this provider */
  matches(url: string): boolean;

  /** Initialize the adapter (inject bridge scripts, set up observers) */
  initialize(): Promise<void>;

  /** Get current usage data, or null if unavailable */
  getUsage(): Promise<UsageData | null>;

  /** Get the currently selected AI model, or null */
  getModel(): string | null;

  /** Get reset information for active usage windows */
  getResetInformation(): ResetInformation[];

  /** Find the chat composer element */
  findComposer(): ComposerInfo | null;

  /** Register a callback for usage data changes */
  observeUsageChanges(callback: (usage: UsageData) => void): void;

  /** Optional: record a user message for local estimation */
  recordMessage?(content?: string): void;

  /** Clean up all observers, listeners, and injected elements */
  destroy(): void;
}

/**
 * Message types for communication between content script and bridge script.
 */
export interface BridgeMessage {
  source: 'ai-usage-counter';
  type: string;
  payload?: unknown;
}

/**
 * Debug log entry.
 */
export interface DebugLogEntry {
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  source: string;
  message: string;
  data?: unknown;
}
