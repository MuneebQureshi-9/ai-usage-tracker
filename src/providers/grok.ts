import { BaseProvider } from './base';
import type { UsageData, ResetInformation, ComposerInfo } from '../types';

export class GrokProvider extends BaseProvider {
  id = 'grok';
  name = 'Grok';

  private messageCount = 0;
  private lastMessageTime = 0;
  private sessionWindow = 2 * 60 * 60 * 1000; // 2 hours est
  private sessionLimit = 50; 

  matches(url: string): boolean {
    return url.includes('grok.com');
  }

  protected async onInitialize(): Promise<void> {
    // Observe DOM for new messages
    const chatContainer = document.querySelector('main') || document.body;
    
    this.createObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node instanceof HTMLElement) {
              // Heuristic: check if this node looks like a user message being added
              if (node.querySelector('.user-message') || node.classList.contains('user-message')) {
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
      model: this.getModel() || 'Unknown',
      estimated: true,
      lastUpdated: Date.now(),
      session: {
        used: this.messageCount,
        limit: this.sessionLimit,
        percentage: Math.min(100, Math.round((this.messageCount / this.sessionLimit) * 100)),
        resetAt: this.lastMessageTime ? this.lastMessageTime + this.sessionWindow : undefined,
        label: 'Session',
      },
    };
  }

  public getModel(): string | null {
    // Find model text in Grok UI
    const el = this.queryWithFallbacks(['.model-selector', '.model-name']);
    return el ? el.textContent?.trim() || null : null;
  }

  public override getResetInformation(): ResetInformation[] {
    if (!this.lastMessageTime) return [];
    
    return [
      {
        label: 'Session Reset',
        resetAt: this.lastMessageTime + this.sessionWindow,
        windowHours: 2,
      }
    ];
  }

  public findComposer(): ComposerInfo | null {
    const selectors = [
      'textarea',
      'div[contenteditable="true"]',
      'input[type="text"]'
    ];
    
    const el = this.queryWithFallbacks(selectors);
    if (!el) return null;

    const container = el.parentElement;
    if (!container) return null;

    return {
      element: el,
      container: container as HTMLElement
    };
  }

  private incrementUsage() {
    const now = Date.now();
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
