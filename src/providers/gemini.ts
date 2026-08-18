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

    // Observe DOM for chat bubbles being added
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
    data.model = this.getModel() || 'Gemini';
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
    return el ? el.textContent?.trim() || 'Gemini 2.5 Pro' : 'Gemini 2.5 Pro';
  }

  public override getResetInformation(): ResetInformation[] {
    const data = this.estimator.getEstimatedUsage();
    const resets: ResetInformation[] = [];

    if (data.daily?.resetAt) {
      resets.push({
        label: 'Daily Reset',
        resetAt: data.daily.resetAt,
        windowHours: 24,
      });
    }

    return resets;
  }

  public findComposer(): ComposerInfo | null {
    const selectors = [
      'rich-textarea div[contenteditable="true"]',
      'rich-textarea',
      'div[contenteditable="true"]',
      '.ql-editor',
      'textarea',
    ];

    const element = this.queryWithFallbacks(selectors);
    if (!element) return null;

    const container =
      element.closest('.input-area-container') ||
      element.closest('.chat-input-container') ||
      element.closest('.textarea-wrapper') ||
      element.parentElement?.parentElement ||
      element.parentElement;

    if (!container) return null;

    return {
      element,
      container: container as HTMLElement,
    };
  }
}
