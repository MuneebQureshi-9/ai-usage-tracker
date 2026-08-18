import { BaseProvider } from './base';
import { createEstimator, type Estimator } from '../usage/estimator';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class PerplexityProvider extends BaseProvider {
  id = 'perplexity';
  name = 'Perplexity';

  private estimator: Estimator;

  constructor() {
    super();
    this.estimator = createEstimator('perplexity');
  }

  matches(url: string): boolean {
    return url.includes('perplexity.ai');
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
    data.model = this.getModel() || 'Perplexity Pro';
    return data;
  }

  public async getUsage(): Promise<UsageData | null> {
    return this.getEstimatedUsage();
  }

  public getModel(): string | null {
    const selectors = ['button:has(svg) span', '[data-testid="model-selector"]'];
    const el = this.queryWithFallbacks(selectors);
    return el ? el.textContent?.trim() || 'Sonar' : 'Sonar';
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
      'textarea[placeholder*="Ask"]',
      'textarea[placeholder*="search"]',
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
