import { BaseProvider } from './base';
import { createEstimator, type Estimator } from '../usage/estimator';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class ChatGPTProvider extends BaseProvider {
  id = 'chatgpt';
  name = 'ChatGPT';

  private estimator: Estimator;

  constructor() {
    super();
    this.estimator = createEstimator('chatgpt');
  }

  matches(url: string): boolean {
    return url.includes('chatgpt.com') || url.includes('chat.openai.com');
  }

  protected async onInitialize(): Promise<void> {
    await this.estimator.loadFromStorage();

    // Observe DOM for added user messages
    const observeTarget = document.querySelector('main') || document.body;
    this.createObserver(
      (mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'childList') {
            for (const node of Array.from(mutation.addedNodes)) {
              if (node instanceof HTMLElement) {
                if (
                  node.matches('[data-message-author-role="user"]') ||
                  node.querySelector('[data-message-author-role="user"]')
                ) {
                  this.recordMessage();
                }
              }
            }
          }
        }
      },
      observeTarget,
      { childList: true, subtree: true }
    );
  }

  public recordMessage(content?: string): void {
    this.estimator.recordMessage();
    const usage = this.getEstimatedUsage();
    this.notifyUsageChange(usage);
  }

  private getEstimatedUsage(): UsageData {
    const data = this.estimator.getEstimatedUsage();
    data.provider = this.id;
    data.model = this.getModel() || 'GPT-4o';
    return data;
  }

  public async getUsage(): Promise<UsageData | null> {
    return this.getEstimatedUsage();
  }

  public getModel(): string | null {
    const selectors = [
      'button[data-testid="model-switcher-dropdown"]',
      'button[data-testid="model-selector-dropdown"]',
      '[data-testid*="model"]',
      'div.text-token-text-secondary.truncate',
      'header button span',
    ];

    for (const sel of selectors) {
      const el = document.querySelector(sel);
      const text = el?.textContent?.trim();
      if (text && (text.includes('GPT') || text.includes('o1') || text.includes('o3') || text.includes('Auto') || text.includes('Search') || text.includes('Think'))) {
        return text;
      }
    }

    const thinkBtn = document.querySelector('button:has(svg)');
    if (thinkBtn && thinkBtn.textContent?.includes('Think')) {
      return 'GPT-4o (Thinking)';
    }

    return 'GPT-4o';
  }

  public override getResetInformation(): ResetInformation[] {
    const data = this.estimator.getEstimatedUsage();
    const resets: ResetInformation[] = [];

    if (data.session?.resetAt) {
      resets.push({
        label: 'Session Reset',
        resetAt: data.session.resetAt,
        windowHours: 3,
      });
    }

    return resets;
  }

  public findComposer(): ComposerInfo | null {
    const selectors = [
      '#prompt-textarea',
      'div#prompt-textarea',
      'textarea#prompt-textarea',
      'div[contenteditable="true"][data-placeholder]',
      'div[contenteditable="true"][role="textbox"]',
      'textarea[data-id="root"]',
      'div[contenteditable="true"]',
      'textarea',
    ];

    // Priority search inside <main> or the bottom chat area
    const mainEl = document.querySelector('main') || document.body;
    let element: HTMLElement | null = null;

    for (const sel of selectors) {
      const found = mainEl.querySelector<HTMLElement>(sel);
      if (found) {
        // Ensure this element is visible and in the lower half of the screen
        const rect = found.getBoundingClientRect();
        if (rect.height > 0 && rect.top > 80) {
          element = found;
          break;
        }
      }
    }

    if (!element) {
      element = this.queryWithFallbacks(selectors);
    }
    if (!element) return null;

    // Prefer <form> if wrapped in form
    const form = element.closest('form');
    if (form) {
      return { element, container: form as HTMLElement };
    }

    // Walk up to find the enclosing prompt bar container
    let container = element.parentElement;
    let bestContainer: HTMLElement = element.parentElement || element;

    while (container && container !== document.body && container !== mainEl) {
      const className = container.getAttribute('class') || '';
      if (
        className.includes('bg-token-main-surface') ||
        className.includes('bg-[#212121]') ||
        className.includes('rounded-[26px]') ||
        className.includes('rounded-3xl') ||
        className.includes('composer') ||
        className.includes('w-full')
      ) {
        bestContainer = container;
        break;
      }
      container = container.parentElement;
    }

    return {
      element,
      container: bestContainer,
    };
  }
}
