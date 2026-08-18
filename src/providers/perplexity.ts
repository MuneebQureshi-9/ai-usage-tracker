import { BaseProvider } from './base';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class PerplexityProvider extends BaseProvider {
  id = 'perplexity';
  name = 'Perplexity';

  private messageCount = 0;
  private lastMessageTime = 0;
  private dailyWindow = 24 * 60 * 60 * 1000;
  private dailyLimit = 300; // Pro limit

  matches(url: string): boolean {
    return url.includes('perplexity.ai');
  }

  protected async onInitialize(): Promise<void> {
    const chatContainer = document.querySelector('main') || document.body;
    
    this.createObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node instanceof HTMLElement) {
              // Heuristic for perplexity queries
              if (node.querySelector('[data-testid="user-message"]') || node.textContent?.includes('You:')) {
                this.incrementUsage();
              }
            }
          });
        }
      }
    }, chatContainer, { childList: true, subtree: true });
  }

  public async getUsage(): Promise<UsageData | null> {
    return {
      provider: this.name,
      model: this.getModel() || 'Pro Search',
      estimated: true,
      lastUpdated: Date.now(),
      daily: {
        used: this.messageCount,
        limit: this.dailyLimit,
        percentage: Math.min(100, Math.round((this.messageCount / this.dailyLimit) * 100)),
        label: 'Daily Pro Searches',
      },
    };
  }

  public getModel(): string | null {
    // Model selector in perplexity
    const el = this.queryWithFallbacks(['[data-testid="model-selector"]']);
    return el ? el.textContent?.trim() || null : null;
  }

  public override getResetInformation(): ResetInformation[] {
    if (!this.lastMessageTime) return [];
    
    return [
      {
        label: 'Daily Reset',
        resetAt: this.lastMessageTime + this.dailyWindow,
        windowHours: 24,
      }
    ];
  }

  public findComposer(): ComposerInfo | null {
    const selectors = [
      'textarea',
      'div[contenteditable="true"]'
    ];
    
    const el = this.queryWithFallbacks(selectors);
    if (!el) return null;

    const container = el.closest('form') || el.parentElement;
    if (!container) return null;

    return {
      element: el,
      container: container as HTMLElement
    };
  }

  private incrementUsage() {
    const now = Date.now();
    if (this.lastMessageTime && (now - this.lastMessageTime > this.dailyWindow)) {
      this.messageCount = 0;
    }
    this.messageCount++;
    this.lastMessageTime = now;
    
    this.getUsage().then(usage => {
      if (usage) this.notifyUsageChange(usage);
    });
  }
}
