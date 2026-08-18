import { BaseProvider } from './base';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class GeminiProvider extends BaseProvider {
  id = 'gemini';
  name = 'Gemini';

  private messageCount = 0;
  private lastMessageTime = 0;
  // Assuming a generic reset window or daily limit for Gemini Advanced, say 100 per day for estimation.
  private dailyWindow = 24 * 60 * 60 * 1000; 
  private dailyLimit = 150; 

  matches(url: string): boolean {
    return url.includes('gemini.google.com');
  }

  protected async onInitialize(): Promise<void> {
    // Intercept click on send button or enter key in composer
    const composer = this.findComposer();
    if (composer) {
      this.addEventListener(composer.element, 'keydown', (e: Event) => {
        const keyEvent = e as KeyboardEvent;
        if (keyEvent.key === 'Enter' && !keyEvent.shiftKey) {
          this.incrementUsage();
        }
      });
    }

    // Also observe DOM for chat bubbles being added
    const chatContainer = document.querySelector('chat-app') || document.body;
    this.createObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          // Look for user query bubbles
          mutation.addedNodes.forEach((node) => {
            if (node instanceof HTMLElement && (node.tagName.toLowerCase() === 'user-query' || node.querySelector('user-query'))) {
              this.incrementUsage();
            }
          });
        }
      }
    }, chatContainer, { childList: true, subtree: true });
  }

  public async getUsage(): Promise<UsageData | null> {
    return {
      provider: this.name,
      model: this.getModel() || 'Unknown',
      estimated: true,
      lastUpdated: Date.now(),
      daily: {
        used: this.messageCount,
        limit: this.dailyLimit,
        percentage: Math.min(100, Math.round((this.messageCount / this.dailyLimit) * 100)),
        label: 'Daily (Estimated)',
      },
    };
  }

  public getModel(): string | null {
    // Gemini often shows model in URL or in a specific selector
    if (window.location.pathname.includes('advanced')) {
      return 'Gemini Advanced';
    }
    
    // Look for a model selector text
    const selectors = [
      '.model-name-text',
      '[data-test-id="model-selector-button"]'
    ];
    const el = this.queryWithFallbacks(selectors);
    return el ? el.textContent?.trim() || 'Gemini' : 'Gemini';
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
      'rich-textarea',
      'div[contenteditable="true"]',
      'textarea'
    ];
    
    const el = this.queryWithFallbacks(selectors);
    if (!el) return null;

    const container = el.closest('.textarea-wrapper') || el.parentElement;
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
