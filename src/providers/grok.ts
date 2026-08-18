import { BaseProvider } from './base';
import { createEstimator, type Estimator } from '../usage/estimator';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class GrokProvider extends BaseProvider {
  id = 'grok';
  name = 'Grok';

  private estimator: Estimator;

  constructor() {
    super();
    this.estimator = createEstimator('grok');
  }

  matches(url: string): boolean {
    return url.includes('grok.com') || url.includes('x.com/i/grok');
  }

  protected async onInitialize(): Promise<void> {
    await this.estimator.loadFromStorage();
  }

  public recordMessage(content?: string): void {
    this.estimator.recordMessage();
    const usage = this.getEstimatedUsage();
    this.notifyUsageChange(usage);
  }

  private getEstimatedUsage(): UsageData {
    const data = this.estimator.getEstimatedUsage();
    data.provider = this.id;
    data.model = this.getModel() || 'Grok 3';
    return data;
  }

  public async getUsage(): Promise<UsageData | null> {
    return this.getEstimatedUsage();
  }

  public getModel(): string | null {
    const selectors = ['button[data-testid*="model"]', '[data-testid="model-select"]'];
    const el = this.queryWithFallbacks(selectors);
    return el ? el.textContent?.trim() || 'Grok 3' : 'Grok 3';
  }

  public override getResetInformation(): ResetInformation[] {
    const data = this.estimator.getEstimatedUsage();
    const resets: ResetInformation[] = [];

    if (data.session?.resetAt) {
      resets.push({
        label: 'Session Reset',
        resetAt: data.session.resetAt,
        windowHours: 2,
      });
    }

    return resets;
  }

  public findComposer(): ComposerInfo | null {
    const selectors = [
      'textarea[placeholder*="Ask"]',
      'textarea',
      'div[contenteditable="true"]',
    ];

    const element = this.queryWithFallbacks(selectors);
    if (!element) return null;

    const container =
      element.closest('form') ||
      element.closest('[class*="border"]') ||
      element.parentElement?.parentElement ||
      element.parentElement;

    if (!container) return null;

    return {
      element,
      container: container as HTMLElement,
    };
  }
}
