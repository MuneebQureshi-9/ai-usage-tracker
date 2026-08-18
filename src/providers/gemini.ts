import { BaseProvider } from './base';
import { createEstimator, type Estimator } from '../usage/estimator';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class GeminiProvider extends BaseProvider {
  id = 'gemini';
  name = 'Gemini';

  private estimator: Estimator;

  constructor() {
    super();
    this.estimator = createEstimator('gemini');
  }

  matches(url: string): boolean {
    return url.includes('gemini.google.com');
  }

  protected async onInitialize(): Promise<void> {
    await this.estimator.loadFromStorage();

    const chatContainer = document.querySelector('chat-app') || document.body;
    this.createObserver(
      (mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'childList') {
            for (const node of Array.from(mutation.addedNodes)) {
              if (
                node instanceof HTMLElement &&
                (node.tagName.toLowerCase() === 'user-query' || node.querySelector('user-query'))
              ) {
                this.recordMessage();
              }
            }
          }
        }
      },
      chatContainer,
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
    data.model = this.getModel() || 'Gemini 2.5';
    return data;
  }

  public async getUsage(): Promise<UsageData | null> {
    return this.getEstimatedUsage();
  }

  public getModel(): string | null {
    if (window.location.pathname.includes('advanced')) {
      return 'Gemini Advanced';
    }

    const selectors = [
      '.model-name-text',
      '[data-test-id="model-selector-button"]',
      'button[aria-haspopup="menu"]',
    ];
    const el = this.queryWithFallbacks(selectors);
    return el ? el.textContent?.trim() || 'Gemini 2.5' : 'Gemini 2.5';
  }

  public override getResetInformation(): ResetInformation[] {
    const data = this.estimator.getEstimatedUsage();
    const resets: ResetInformation[] = [];

    if (data.session?.resetAt) {
      resets.push({
        label: 'Session Reset',
        resetAt: data.session.resetAt,
        windowHours: 5,
      });
    }

    return resets;
  }

  public findComposer(): ComposerInfo | null {
    // Target only the bottom chat input area in Gemini
    const selectors = [
      'input-area rich-textarea div[contenteditable="true"]',
      'input-area div[contenteditable="true"]',
      '.chat-input-container rich-textarea div[contenteditable="true"]',
      'rich-textarea div[contenteditable="true"]',
      '.ql-editor[contenteditable="true"]',
      'input-area textarea',
      'textarea[placeholder*="Ask"]',
      'rich-textarea',
    ];

    let element: HTMLElement | null = null;
    for (const sel of selectors) {
      const candidates = Array.from(document.querySelectorAll<HTMLElement>(sel));
      for (const candidate of candidates) {
        const rect = candidate.getBoundingClientRect();
        // Crucial: Must be positioned in the bottom half of the screen!
        if (rect.top > window.innerHeight * 0.4 || rect.bottom > window.innerHeight - 300) {
          element = candidate;
          break;
        }
      }
      if (element) break;
    }

    if (!element) return null;

    const container =
      element.closest('input-area') ||
      element.closest('.input-area-container') ||
      element.closest('.chat-input-container') ||
      element.closest('.input-wrapper') ||
      element.closest('.textarea-wrapper') ||
      element.parentElement?.parentElement;

    if (!container) return null;

    return {
      element,
      container: container as HTMLElement,
    };
  }
}
