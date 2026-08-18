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
    // Load persisted local estimation data
    await this.estimator.loadFromStorage();

    // Set up MutationObserver to detect when a user message appears in DOM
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
    data.model = this.getModel() || 'ChatGPT';
    return data;
  }

  public async getUsage(): Promise<UsageData | null> {
    return this.getEstimatedUsage();
  }

  public getModel(): string | null {
    // Detect model name from ChatGPT UI selectors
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

    // Check if 'Think' or model pills are visible near composer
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
      'div[contenteditable="true"]',
      'textarea[data-id="root"]',
      'textarea',
    ];

    const element = this.queryWithFallbacks(selectors);
    if (!element) return null;

    // Find the outermost chat form/composer container
    // In modern ChatGPT, the prompt box is inside <form class="w-full">
    // or inside a container wrapper at the bottom of main.
    const form = element.closest('form');
    if (form) {
      return { element, container: form as HTMLElement };
    }

    // Fallback: look for the outermost parent container of the composer
    let curr: HTMLElement | null = element;
    let bestContainer: HTMLElement = element.parentElement || element;

    for (let i = 0; i < 5 && curr; i++) {
      curr = curr.parentElement;
      if (curr) {
        if (
          curr.classList.contains('w-full') ||
          curr.getAttribute('class')?.includes('composer') ||
          curr.getAttribute('class')?.includes('input') ||
          curr.getAttribute('class')?.includes('relative')
        ) {
          bestContainer = curr;
        }
      }
    }

    return {
      element,
      container: bestContainer,
    };
  }
}
