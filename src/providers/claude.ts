import { BaseProvider } from './base';
import type { UsageData, ResetInformation, ComposerInfo, BridgeMessage } from '../types';

export class ClaudeProvider extends BaseProvider {
  id = 'claude';
  name = 'Claude';

  private lastUsageData: UsageData | null = null;
  private resets: ResetInformation[] = [];
  
  matches(url: string): boolean {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.hostname === 'claude.ai' || parsedUrl.hostname.endsWith('.claude.ai');
    } catch {
      return false;
    }
  }

  protected async onInitialize(): Promise<void> {
    this.injectBridge();
    this.setupMessageListener();
    
    // Initial fetch
    this.fetchUsageAndUpdate();
  }

  private injectBridge(): void {
    try {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('src/content/bridge.js');
      script.onload = () => {
        script.remove();
      };
      (document.head || document.documentElement).appendChild(script);
    } catch (err) {
      this.log('error', 'Failed to inject bridge script', err);
    }
  }

  private setupMessageListener(): void {
    const handleMessage: EventListener = (evt: Event) => {
      const event = evt as MessageEvent;
      if (event.source !== window || !event.data || event.data.source !== 'ai-usage-counter') {
        return;
      }

      const msg = event.data as BridgeMessage;
      
      switch (msg.type) {
        case 'cc:urlchange':
        case 'chat_conversations':
        case 'generation_start':
          this.fetchUsageAndUpdate();
          break;
        case 'message_limit':
          this.handleMessageLimit(msg.payload);
          break;
      }
    };

    this.addEventListener(window, 'message', handleMessage);
  }

  private handleMessageLimit(data: unknown): void {
    if (!data || typeof data !== 'object' || (data as { type?: string }).type !== 'message_limit') return;
    
    // A message_limit event might contain reset info, trigger a usage fetch
    this.fetchUsageAndUpdate();
  }

  private getOrgId(): string | null {
    const match = document.cookie.match(/(?:^|;\s*)lastActiveOrg=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  private fetchUsageAndUpdate = this.debounce(async () => {
    const usage = await this.getUsage();
    if (usage) {
      this.notifyUsageChange(usage);
    }
  }, 1000);

  async getUsage(): Promise<UsageData | null> {
    const orgId = this.getOrgId();
    if (!orgId) {
      this.log('warn', 'No org ID found in cookies');
      return this.lastUsageData;
    }

    try {
      const response = await fetch(`https://claude.ai/api/organizations/${orgId}/usage`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        }
      });

      if (!response.ok) {
        this.log('warn', `Usage fetch failed with status ${response.status}`);
        return this.lastUsageData;
      }

      const data = await response.json();
      
      this.resets = [];
      
      const usageData: UsageData = {
        provider: this.id,
        model: this.getModel() || undefined,
        lastUpdated: Date.now(),
        estimated: false,
      };

      // Parse five_hour window (typically treated as session/short-term)
      if (data.five_hour) {
        const util = data.five_hour.utilization || 0;
        const limit = 100;
        const used = util * 100;
        const resetsAt = new Date(data.five_hour.resets_at).getTime();
        
        usageData.session = {
          used: used,
          limit: limit,
          percentage: used,
          resetAt: resetsAt,
          label: '5-Hour Window'
        };
        
        this.resets.push({
          label: '5-Hour Reset',
          resetAt: resetsAt,
          windowHours: 5
        });
      }

      // Parse seven_day window
      if (data.seven_day) {
        const util = data.seven_day.utilization || 0;
        const limit = 100;
        const used = util * 100;
        const resetsAt = new Date(data.seven_day.resets_at).getTime();
        
        usageData.weekly = {
          used: used,
          limit: limit,
          percentage: used,
          resetAt: resetsAt,
          label: '7-Day Window'
        };
        
        this.resets.push({
          label: '7-Day Reset',
          resetAt: resetsAt,
          windowHours: 168
        });
      }

      this.lastUsageData = usageData;
      return usageData;
    } catch (err) {
      this.log('error', 'Error fetching usage', err);
      return this.lastUsageData;
    }
  }

  getModel(): string | null {
    // Look for model selector buttons/text
    const buttons = Array.from(document.querySelectorAll('button, div'));
    const models = ['Opus', 'Sonnet', 'Haiku'];
    
    for (const btn of buttons) {
      const text = btn.textContent || '';
      for (const model of models) {
        if (text.includes(model) && (btn.getAttribute('data-testid') || btn.classList.length > 0)) {
          return `Claude 3 ${model}`;
        }
      }
    }
    
    return null;
  }

  getResetInformation(): ResetInformation[] {
    return this.resets;
  }

  findComposer(): ComposerInfo | null {
    const selectors = [
      'div.ProseMirror[contenteditable="true"]',
      'form div[contenteditable="true"]',
      'fieldset div[contenteditable]',
      'div[contenteditable="true"]'
    ];

    const element = this.queryWithFallbacks(selectors);
    if (!element) return null;

    // Find container (parent form or outer fieldset/div)
    let container = element.closest('form') || element.closest('fieldset') || element.parentElement;
    
    if (container) {
      return {
        element,
        container: container as HTMLElement
      };
    }
    
    return null;
  }
}
