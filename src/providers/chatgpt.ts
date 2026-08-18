import { BaseProvider } from './base';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class ChatGPTProvider extends BaseProvider {
  id = 'chatgpt';
  name = 'ChatGPT';

  // Estimation state
  private messageCount = 0;
  private lastMessageTime = 0;
  private sessionWindow = 3 * 60 * 60 * 1000; // 3 hours

  matches(url: string): boolean {
    return url.includes('chatgpt.com');
  }

  protected async onInitialize(): Promise<void> {
    // Attempt to track 429 errors from network responses if possible
    // (This would typically require intercepting fetch/XHR, so we'll just set up basic DOM observation)
    
    // Set up a mutation observer to detect new messages
    // Look for user message containers
    const chatContainer = document.querySelector('main');
    if (chatContainer) {
      this.createObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => {
              if (node instanceof HTMLElement) {
                // Heuristic: check if this node looks like a user message being added
                if (node.querySelector('[data-message-author-role="user"]')) {
                  this.incrementUsage();
                }
              }
            });
          }
        }
      }, chatContainer, { childList: true, subtree: true });
    }
  }

  public async getUsage(): Promise<UsageData | null> {
    // ChatGPT Plus limit is approx 80 messages per 3 hours for GPT-4o
    const limit = 80;
    
    return {
      provider: this.name,
      model: this.getModel() || 'Unknown',
      estimated: true,
      lastUpdated: Date.now(),
      session: {
        used: this.messageCount,
        limit,
        percentage: Math.min(100, Math.round((this.messageCount / limit) * 100)),
        resetAt: this.lastMessageTime ? this.lastMessageTime + this.sessionWindow : undefined,
        label: 'Session',
      },
    };
  }

  public getModel(): string | null {
    // Model is often displayed in a header or selector.
    // Try some common selectors in ChatGPT's UI
    const modelSelectors = [
      '[data-testid="model-selector-dropdown"]',
      'div.text-token-text-secondary.truncate', // Fallback header
    ];
    const el = this.queryWithFallbacks(modelSelectors);
    return el ? el.textContent?.trim() || null : null;
  }

  public override getResetInformation(): ResetInformation[] {
    if (!this.lastMessageTime) return [];
    
    return [
      {
        label: 'Session Reset',
        resetAt: this.lastMessageTime + this.sessionWindow,
        windowHours: 3,
      }
    ];
  }

  public findComposer(): ComposerInfo | null {
    const selectors = [
      '#prompt-textarea',
      'textarea[data-id="root"]',
      'div[contenteditable="true"]',
      'textarea'
    ];
    
    // Some are inside a form
    const el = this.queryWithFallbacks(selectors);
    if (!el) return null;

    const container = el.closest('form') || el.closest('.relative') || el.parentElement;
    if (!container) return null;

    return {
      element: el,
      container: container as HTMLElement
    };
  }

  private incrementUsage() {
    const now = Date.now();
    // Reset window if it has passed
    if (this.lastMessageTime && (now - this.lastMessageTime > this.sessionWindow)) {
      this.messageCount = 0;
    }
    this.messageCount++;
    this.lastMessageTime = now;
    
    this.getUsage().then(usage => {
      if (usage) this.notifyUsageChange(usage);
    });
  }
}
