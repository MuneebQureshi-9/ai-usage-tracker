// ============================================================================
// AI Usage Counter — Base Provider (Abstract)
// ============================================================================

import type {
  AIProviderAdapter,
  UsageData,
  ResetInformation,
  ComposerInfo,
} from '../types';

/**
 * Abstract base class for all AI provider adapters.
 * Provides shared utilities for DOM observation, composer detection, and lifecycle.
 */
export abstract class BaseProvider implements AIProviderAdapter {
  abstract id: string;
  abstract name: string;

  protected initialized = false;
  protected destroyed = false;
  protected usageCallbacks: Array<(usage: UsageData) => void> = [];
  protected observers: MutationObserver[] = [];
  protected intervals: ReturnType<typeof setInterval>[] = [];
  protected timeouts: ReturnType<typeof setTimeout>[] = [];
  protected eventCleanups: Array<() => void> = [];

  // ── Interface Methods ──────────────────────────────────────────────

  abstract matches(url: string): boolean;

  async initialize(): Promise<void> {
    if (this.initialized || this.destroyed) return;
    this.initialized = true;
    this.log('info', 'Initializing provider');
    await this.onInitialize();
  }

  abstract getUsage(): Promise<UsageData | null>;

  abstract getModel(): string | null;

  getResetInformation(): ResetInformation[] {
    return [];
  }

  abstract findComposer(): ComposerInfo | null;

  observeUsageChanges(callback: (usage: UsageData) => void): void {
    this.usageCallbacks.push(callback);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.initialized = false;

    // Clean up all MutationObservers
    for (const observer of this.observers) {
      observer.disconnect();
    }
    this.observers = [];

    // Clean up intervals
    for (const id of this.intervals) {
      clearInterval(id);
    }
    this.intervals = [];

    // Clean up timeouts
    for (const id of this.timeouts) {
      clearTimeout(id);
    }
    this.timeouts = [];

    // Clean up event listeners
    for (const cleanup of this.eventCleanups) {
      try { cleanup(); } catch { /* ignore */ }
    }
    this.eventCleanups = [];

    this.usageCallbacks = [];
    this.onDestroy();
    this.log('info', 'Provider destroyed');
  }

  // ── Protected Hooks ────────────────────────────────────────────────

  /** Override in subclass for provider-specific initialization */
  protected abstract onInitialize(): Promise<void>;

  /** Override in subclass for provider-specific cleanup */
  protected onDestroy(): void {
    // Default no-op, override in subclass if needed
  }

  // ── Shared Utilities ───────────────────────────────────────────────

  /**
   * Notify all registered usage callbacks.
   */
  protected notifyUsageChange(usage: UsageData): void {
    for (const callback of this.usageCallbacks) {
      try {
        callback(usage);
      } catch (err) {
        this.log('error', 'Error in usage callback', err);
      }
    }
  }

  /**
   * Wait for a DOM element to appear using MutationObserver.
   * More efficient than polling — reacts immediately when element appears.
   */
  protected waitForElement(
    selector: string,
    timeoutMs?: number,
    root: Element | Document = document
  ): Promise<HTMLElement | null> {
    return new Promise((resolve) => {
      const existing = (root as Document).querySelector?.(selector) as HTMLElement
        ?? (root as Element).querySelector?.(selector) as HTMLElement;
      if (existing) {
        resolve(existing);
        return;
      }

      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const observer = new MutationObserver(() => {
        const el = (root as Document).querySelector?.(selector) as HTMLElement
          ?? (root as Element).querySelector?.(selector) as HTMLElement;
        if (el) {
          if (timeoutId) clearTimeout(timeoutId);
          observer.disconnect();
          resolve(el);
        }
      });

      observer.observe(
        root === document ? document.body : root,
        { childList: true, subtree: true }
      );

      if (timeoutMs) {
        timeoutId = setTimeout(() => {
          observer.disconnect();
          resolve(null);
        }, timeoutMs);
      }
    });
  }

  /**
   * Try multiple selectors to find an element.
   * Returns the first match found.
   */
  protected queryWithFallbacks(selectors: string[]): HTMLElement | null {
    for (const selector of selectors) {
      try {
        const el = document.querySelector<HTMLElement>(selector);
        if (el) return el;
      } catch {
        // Invalid selector, skip
      }
    }
    return null;
  }

  /**
   * Add an event listener with automatic cleanup tracking.
   */
  protected addEventListener<K extends keyof WindowEventMap>(
    target: EventTarget,
    event: K | string,
    handler: EventListener,
    options?: boolean | AddEventListenerOptions
  ): void {
    target.addEventListener(event, handler, options);
    this.eventCleanups.push(() => target.removeEventListener(event, handler, options));
  }

  /**
   * Create a tracked MutationObserver.
   */
  protected createObserver(
    callback: MutationCallback,
    target: Node,
    options: MutationObserverInit
  ): MutationObserver {
    const observer = new MutationObserver(callback);
    observer.observe(target, options);
    this.observers.push(observer);
    return observer;
  }

  /**
   * Create a tracked interval.
   */
  protected createInterval(callback: () => void, ms: number): ReturnType<typeof setInterval> {
    const id = setInterval(callback, ms);
    this.intervals.push(id);
    return id;
  }

  /**
   * Create a tracked timeout.
   */
  protected createTimeout(callback: () => void, ms: number): ReturnType<typeof setTimeout> {
    const id = setTimeout(callback, ms);
    this.timeouts.push(id);
    return id;
  }

  /**
   * Logging with provider context.
   */
  protected log(level: 'info' | 'warn' | 'error' | 'debug', message: string, data?: unknown): void {
    const prefix = `[AI-Counter][${this.name}]`;
    const fullMessage = `${prefix} ${message}`;

    switch (level) {
      case 'debug':
        // Only log debug in development — check storage setting
        console.debug(fullMessage, data ?? '');
        break;
      case 'info':
        console.info(fullMessage, data ?? '');
        break;
      case 'warn':
        console.warn(fullMessage, data ?? '');
        break;
      case 'error':
        console.error(fullMessage, data ?? '');
        break;
    }
  }

  /**
   * Debounce a function.
   */
  protected debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
    let timer: ReturnType<typeof setTimeout>;
    return ((...args: unknown[]) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    }) as unknown as T;
  }

  /**
   * Throttle a function.
   */
  protected throttle<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
    let lastRun = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    return ((...args: unknown[]) => {
      const now = Date.now();
      if (now - lastRun >= ms) {
        lastRun = now;
        fn(...args);
      } else if (!timer) {
        timer = setTimeout(() => {
          lastRun = Date.now();
          timer = null;
          fn(...args);
        }, ms - (now - lastRun));
      }
    }) as unknown as T;
  }
}
