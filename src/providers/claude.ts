import { BaseProvider } from './base';
import type { UsageData, ResetInformation, ComposerInfo, BridgeMessage } from '../types';

export class ClaudeProvider extends BaseProvider {
  id = 'claude';
  name = 'Claude';

  private lastUsageData: UsageData | null = null;
  private resets: ResetInformation[] = [];

  matches(url: string): boolean {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.hostname === 'claude.ai' || parsedUrl.hostname.endsWith('.claude.ai');
    } catch {
      return false;
    }
  }

  protected async onInitialize(): Promise<void> {
    this.injectBridge();
    this.setupMessageListener();
    this.setupDOMBannerObserver();

    // Initial fetch of usage data
    await this.fetchUsageAndUpdate();
  }

  private injectBridge(): void {
    try {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('src/content/bridge.js');
      script.onload = () => {
        script.remove();
      };
      (document.head || document.documentElement).appendChild(script);
    } catch (err) {
      this.log('error', 'Failed to inject bridge script', err);
    }
  }

  private setupMessageListener(): void {
    const handleMessage: EventListener = (evt: Event) => {
      const event = evt as MessageEvent;
      if (event.source !== window || !event.data || event.data.source !== 'ai-usage-counter') {
        return;
      }

      const msg = event.data as BridgeMessage;

      switch (msg.type) {
        case 'cc:urlchange':
        case 'chat_conversations':
        case 'generation_start':
          this.fetchUsageAndUpdate();
          break;
        case 'rate_limit_exceeded':
          this.handleRateLimitExceeded();
          break;
        case 'message_limit':
          this.handleMessageLimit(msg.payload);
          break;
      }
    };

    this.addEventListener(window, 'message', handleMessage);
  }

  /**
   * Observe DOM mutations for the appearance of Claude's "out of messages" limit banner.
   */
  private setupDOMBannerObserver(): void {
    const checkAndNotify = this.debounce(() => {
      if (this.checkLimitBannerInDOM() && this.lastUsageData?.session) {
        if (this.lastUsageData.session.percentage < 100) {
          this.lastUsageData.session.percentage = 100;
          this.lastUsageData.session.used = 100;
          this.notifyUsageChange(this.lastUsageData);
        }
      }
    }, 300);

    this.createObserver(
      () => checkAndNotify(),
      document.body,
      { childList: true, subtree: true }
    );
  }

  private handleRateLimitExceeded(): void {
    if (this.lastUsageData?.session) {
      this.lastUsageData.session.percentage = 100;
      this.lastUsageData.session.used = 100;
      this.notifyUsageChange(this.lastUsageData);
    }
    this.fetchUsageAndUpdate();
  }

  /**
   * Priority 2 check: Check if Claude UI is currently displaying an "out of messages" banner.
   */
  private checkLimitBannerInDOM(): boolean {
    const elements = Array.from(
      document.querySelectorAll('div, p, span, h1, h2, h3, [role="alert"]')
    );
    const keywords = [
      'out of free messages',
      'out of messages',
      'reached your message limit',
      'reached your limit',
      'message limit reached',
      'usage limit reached',
    ];

    for (const el of elements) {
      if (el.children.length <= 4) {
        const text = el.textContent?.toLowerCase() || '';
        for (const kw of keywords) {
          if (text.includes(kw)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private handleMessageLimit(data: unknown): void {
    if (!data || typeof data !== 'object') return;

    const payload = data as Record<string, unknown>;
    const windows = (payload.windows as Record<string, { utilization?: number; resets_at?: string }>) || payload;

    const parseWindow = (w?: { utilization?: number; resets_at?: string }) => {
      if (!w || typeof w !== 'object') return null;
      if (typeof w.utilization !== 'number' || !Number.isFinite(w.utilization)) return null;
      const utilization = Math.max(0, Math.min(100, w.utilization));
      const resetsAt = typeof w.resets_at === 'string' ? new Date(w.resets_at).getTime() : undefined;
      return { utilization, resetsAt };
    };

    const fiveHour = parseWindow(windows.five_hour as { utilization?: number; resets_at?: string });
    const sevenDay = parseWindow(windows.seven_day as { utilization?: number; resets_at?: string });

    if (fiveHour || sevenDay) {
      const isExhausted = this.checkLimitBannerInDOM();

      const usageData: UsageData = {
        provider: this.id,
        model: this.getModel() || undefined,
        lastUpdated: Date.now(),
        estimated: false,
      };

      this.resets = [];

      if (fiveHour) {
        const effectivePct = (isExhausted || fiveHour.utilization >= 98.0) ? 100 : fiveHour.utilization;

        usageData.session = {
          used: Number(effectivePct.toFixed(1)),
          limit: 100,
          percentage: effectivePct,
          resetAt: fiveHour.resetsAt,
          label: 'Session',
        };
        if (fiveHour.resetsAt) {
          this.resets.push({
            label: 'Session Reset',
            resetAt: fiveHour.resetsAt,
            windowHours: 5,
          });
        }
      }

      if (sevenDay) {
        usageData.weekly = {
          used: Number(sevenDay.utilization.toFixed(1)),
          limit: 100,
          percentage: sevenDay.utilization,
          resetAt: sevenDay.resetsAt,
          label: 'Weekly',
        };
        if (sevenDay.resetsAt) {
          this.resets.push({
            label: 'Weekly Reset',
            resetAt: sevenDay.resetsAt,
            windowHours: 168,
          });
        }
      }

      this.lastUsageData = usageData;
      this.notifyUsageChange(usageData);
    } else {
      this.fetchUsageAndUpdate();
    }
  }

  private getOrgId(): string | null {
    const match = document.cookie.match(/(?:^|;\s*)lastActiveOrg=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  private fetchUsageAndUpdate = this.debounce(async () => {
    const usage = await this.getUsage();
    if (usage) {
      this.notifyUsageChange(usage);
    }
  }, 400);

  async getUsage(): Promise<UsageData | null> {
    const orgId = this.getOrgId();
    if (!orgId) {
      this.log('warn', 'No org ID found in cookies');
      return this.lastUsageData;
    }

    try {
      const response = await fetch(`https://claude.ai/api/organizations/${orgId}/usage`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        credentials: 'include',
        cache: 'no-cache',
      });

      if (!response.ok) {
        this.log('warn', `Usage fetch response status ${response.status}`);
        return this.lastUsageData;
      }

      const data = await response.json();
      this.resets = [];

      const isExhausted = this.checkLimitBannerInDOM();

      const usageData: UsageData = {
        provider: this.id,
        model: this.getModel() || undefined,
        lastUpdated: Date.now(),
        estimated: false,
      };

      if (data.five_hour && typeof data.five_hour.utilization === 'number') {
        const rawUtil = Math.max(0, Math.min(100, data.five_hour.utilization));
        const effectivePct = (isExhausted || rawUtil >= 98.0) ? 100 : rawUtil;
        const resetsAt = data.five_hour.resets_at ? new Date(data.five_hour.resets_at).getTime() : undefined;

        usageData.session = {
          used: Number(effectivePct.toFixed(1)),
          limit: 100,
          percentage: effectivePct,
          resetAt: resetsAt,
          label: 'Session',
        };

        if (resetsAt) {
          this.resets.push({
            label: 'Session Reset',
            resetAt: resetsAt,
            windowHours: 5,
          });
        }
      }

      if (data.seven_day && typeof data.seven_day.utilization === 'number') {
        const util = Math.max(0, Math.min(100, data.seven_day.utilization));
        const resetsAt = data.seven_day.resets_at ? new Date(data.seven_day.resets_at).getTime() : undefined;

        usageData.weekly = {
          used: Number(util.toFixed(1)),
          limit: 100,
          percentage: util,
          resetAt: resetsAt,
          label: 'Weekly',
        };

        if (resetsAt) {
          this.resets.push({
            label: 'Weekly Reset',
            resetAt: resetsAt,
            windowHours: 168,
          });
        }
      }

      this.lastUsageData = usageData;
      return usageData;
    } catch (err) {
      this.log('warn', 'Transient network/auth issue fetching usage endpoint (relying on SSE/bridge updates)', err);
      return this.lastUsageData;
    }
  }

  getModel(): string | null {
    const modelButtons = Array.from(
      document.querySelectorAll(
        'button[data-testid*="model"], button[aria-haspopup="menu"], div[data-testid*="model"]'
      )
    );

    for (const btn of modelButtons) {
      const text = btn.textContent?.trim() || '';
      if (text.includes('Sonnet') || text.includes('Opus') || text.includes('Haiku') || text.includes('Claude')) {
        return text.replace(/\s+/g, ' ').substring(0, 30);
      }
    }

    const allButtons = Array.from(document.querySelectorAll('button'));
    for (const btn of allButtons) {
      const text = btn.textContent?.trim() || '';
      if (
        (text.startsWith('Sonnet') || text.startsWith('Opus') || text.startsWith('Haiku')) &&
        text.length < 35
      ) {
        return text;
      }
    }

    return 'Claude 3.5 / 3.7';
  }

  getResetInformation(): ResetInformation[] {
    return this.resets;
  }

  findComposer(): ComposerInfo | null {
    const selectors = [
      'div.ProseMirror[contenteditable="true"]',
      'fieldset div[contenteditable="true"]',
      'div[contenteditable="true"][data-placeholder]',
      'div[contenteditable="true"]',
      'textarea',
    ];

    const element = this.queryWithFallbacks(selectors);
    if (!element) return null;

    // Start from the text editor and traverse upwards to find the input card
    // that encloses BOTH the editor and the bottom action buttons row
    const chatComposer =
      element.closest('[data-cds="ChatComposer"]') ||
      element.closest('[data-testid="chat-input"]') ||
      element.closest('fieldset');

    let container: HTMLElement | null = null;

    if (chatComposer) {
      // Find the direct child inside chatComposer that contains the editor (the rounded card)
      for (const child of Array.from(chatComposer.children)) {
        if (child instanceof HTMLElement && child.contains(element)) {
          container = child;
          break;
        }
      }
    }

    if (!container) {
      let curr: HTMLElement | null = element.parentElement;
      while (curr && curr !== document.body) {
        const hasButtons = !!curr.querySelector('button');
        const hasEditor = curr.contains(element);
        const className = curr.getAttribute('class') || '';
        const isCard =
          className.includes('rounded') ||
          className.includes('border') ||
          className.includes('bg-') ||
          curr.tagName.toLowerCase() === 'fieldset';

        if (hasButtons && hasEditor && isCard) {
          container = curr;
          break;
        }
        curr = curr.parentElement;
      }
    }

    if (!container) {
      container = element.closest('fieldset') || element.closest('form') || element.parentElement?.parentElement || element.parentElement;
    }

    if (container) {
      return {
        element,
        container: container as HTMLElement,
      };
    }

    return null;
  }
}
