<p align="center">
  <img src="icons/logo512.png" width="180" alt="AI Usage Tracker Logo" style="border-radius: 20px;">
</p>

<h1 align="center">AI Usage Tracker</h1>

<p align="center">
  <b>Track. Monitor. Stay Ahead.</b><br>
  A production-quality Chromium browser extension that displays AI usage and limit counters directly inside supported AI websites.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-blue" alt="Manifest V3">
  <img src="https://img.shields.io/badge/TypeScript-5.7-blue" alt="TypeScript">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License">
</p>

## Features

- **Inline Usage Display** — Usage bars appear directly below the chat composer, feeling native to each AI website
- **Multi-Provider Support** — Claude, ChatGPT, Gemini, Grok, Perplexity
- **Real Usage Data** — Extracts actual usage metrics from providers that expose them (Claude)
- **Honest Estimation** — Clearly labels estimated values for providers without official APIs
- **Live Countdown Timers** — Shows time until usage resets
- **Visual States** — Normal → Warning → Critical → Exhausted color progression
- **Dark/Light Mode** — Adapts to the host website's theme and system preferences
- **Privacy First** — No API keys, no external servers, no conversation logging

## What It Looks Like

```
[AI chat input area]

5-Hour Window: 22.8% · resets in 4h 43m
███████░░░░░░░░░░░░

7-Day Window: 78.5% · resets in 1d 21h
███████████████░░░░
```

## Provider Support

| Provider | Real Usage Data | Technique |
|----------|:---------------:|-----------|
| **Claude** | ✅ Yes | Intercepts SSE streams & `/api/usage` endpoint |
| **ChatGPT** | ⚠️ Partial | Detects rate limits; local message counting |
| **Gemini** | ❌ Estimated | Local message counting only |
| **Grok** | ❌ Estimated | Local message counting only |
| **Perplexity** | ❌ Estimated | Local message counting only |

> **Accuracy principle**: The extension never fabricates data. When real provider usage is unavailable, values are explicitly labeled as "Estimated".

## Installation

### From Source (Development)

```bash
# Clone the repository
git clone <repo-url>
cd ai-usage-counter

# Install dependencies
npm install

# Development build (with HMR)
npm run dev

# Production build
npm run build
```

### Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` directory

## Project Structure

```
ai-usage-counter/
├── manifest.json              # Chrome MV3 manifest
├── package.json               # Dependencies & scripts
├── tsconfig.json              # TypeScript config
├── vite.config.ts             # Vite + CRXJS build config
├── vitest.config.ts           # Test config
│
├── src/
│   ├── types.ts               # Core interfaces & types
│   │
│   ├── providers/             # Provider adapter architecture
│   │   ├── base.ts            # Abstract base with shared utilities
│   │   ├── registry.ts        # Auto-detection from URL
│   │   ├── claude.ts          # Real usage via API + SSE
│   │   ├── chatgpt.ts         # Estimation-based
│   │   ├── gemini.ts          # Estimation-based
│   │   ├── grok.ts            # Estimation-based
│   │   └── perplexity.ts      # Estimation-based
│   │
│   ├── content/               # Content script (injected into AI sites)
│   │   ├── content.ts         # Entry point & lifecycle
│   │   ├── bridge.js          # Page-context fetch interception
│   │   └── observer.ts        # DOM observation utilities
│   │
│   ├── usage/                 # Usage calculation engine
│   │   ├── calculator.ts      # Percentage, clamping, formatting
│   │   ├── countdown.ts       # Reset countdown engine
│   │   ├── refresh-manager.ts # Central refresh coordinator
│   │   └── estimator.ts       # Local usage estimation
│   │
│   ├── ui/                    # Shadow DOM UI components
│   │   ├── container.ts       # Main container + lifecycle
│   │   ├── usage-bar.ts       # Single metric bar
│   │   ├── reset-timer.ts     # Countdown display
│   │   ├── provider-badge.ts  # Provider/model indicator
│   │   └── styles.ts          # CSS-in-JS for Shadow DOM
│   │
│   ├── popup/                 # Browser toolbar popup
│   │   ├── popup.html
│   │   ├── popup.ts
│   │   └── popup.css
│   │
│   ├── options/               # Settings page
│   │   ├── options.html
│   │   ├── options.ts
│   │   └── options.css
│   │
│   ├── dashboard/             # Full usage dashboard
│   │   ├── dashboard.html
│   │   ├── dashboard.ts
│   │   └── dashboard.css
│   │
│   ├── storage/               # chrome.storage wrapper
│   │   └── storage.ts
│   │
│   └── background/            # Service worker
│       └── service-worker.ts
│
└── tests/                     # Unit tests (vitest)
    ├── calculator.test.ts
    ├── countdown.test.ts
    ├── estimator.test.ts
    └── provider-registry.test.ts
```

## Architecture

```
AI Website (claude.ai, chatgpt.com, etc.)
     │
     ▼
Content Script (content.ts)
     │
     ├──▶ Provider Registry ──▶ Provider Adapter
     │                              │
     │                              ├── Bridge Script (page context)
     │                              │   └── fetch interception
     │                              │   └── SSE stream parsing
     │                              │   └── postMessage → content script
     │                              │
     │                              └── Usage Data
     │
     ├──▶ Refresh Manager ──▶ Usage Calculator
     │                              │
     │                              └──▶ UI Container (Shadow DOM)
     │                                       ├── Usage Bars
     │                                       ├── Reset Timers
     │                                       └── Provider Badge
     │
     └──▶ chrome.storage.local (cache)
              │
              ├── Popup (reads cached data)
              ├── Dashboard (reads cached data)
              └── Options (reads/writes settings)
```

### Key Design Decisions

1. **Shadow DOM** — All injected UI lives inside a Shadow DOM to prevent CSS conflicts with host sites
2. **Provider Adapter Pattern** — Each AI provider implements `AIProviderAdapter`, making it trivial to add new providers
3. **Bridge Script** — For providers like Claude that require page-context access, a bridge script is injected to intercept `window.fetch` and communicate back via `postMessage`
4. **Single Data Source** — The popup, dashboard, and injected UI all read from `chrome.storage.local` — no duplicate data engines

## Adding a New Provider

1. Create `src/providers/your-provider.ts`:

```typescript
import { BaseProvider } from './base';
import type { UsageData, ComposerInfo } from '../types';

export class YourProvider extends BaseProvider {
  id = 'your-provider';
  name = 'Your Provider';

  matches(url: string): boolean {
    return new URL(url).hostname.includes('your-provider.com');
  }

  protected async onInitialize(): Promise<void> {
    // Set up observers, bridge scripts, etc.
  }

  async getUsage(): Promise<UsageData | null> {
    // Return real or estimated usage data
    return {
      provider: this.id,
      estimated: true,
      lastUpdated: Date.now(),
      session: {
        used: 5,
        limit: 80,
        percentage: 6.25,
        label: 'Session (estimated)',
      },
    };
  }

  getModel(): string | null {
    return null;
  }

  findComposer(): ComposerInfo | null {
    const el = this.queryWithFallbacks(['textarea', 'div[contenteditable]']);
    if (!el) return null;
    return { element: el, container: el.parentElement! };
  }
}
```

2. Import and add to `src/providers/registry.ts`
3. Add host permission to `manifest.json`
4. Add content script match pattern

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development build with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | TypeScript type checking |
| `npm run package` | Build + zip for distribution |

## Privacy

This extension:

- ✅ Runs entirely in the browser — no external servers
- ✅ Uses only `chrome.storage.local` and `chrome.storage.sync`
- ✅ Does **not** require API keys or credentials
- ✅ Does **not** store conversations, prompts, or responses
- ✅ Does **not** transmit any data to third parties
- ✅ Only accesses provider endpoints using the browser's existing session
- ✅ Minimal permissions: `storage` + explicit host permissions

## Settings

Access settings via the extension popup → Settings, or `chrome://extensions` → AI Usage Counter → Options.

| Setting | Default | Description |
|---------|---------|-------------|
| Enabled | ✅ | Master toggle |
| Show Session Usage | ✅ | Display session/5-hour metrics |
| Show Weekly Usage | ✅ | Display weekly/7-day metrics |
| Show Daily Usage | ✅ | Display daily metrics |
| Show Context Usage | ✅ | Display context window usage |
| Show Reset Timers | ✅ | Display countdown to reset |
| Show Model | ✅ | Display current model name |
| Show Estimated Values | ✅ | Display estimated metrics |
| Compact Mode | ❌ | Reduce UI height |
| Debug Mode | ❌ | Enable console logging |

## Anti-Breakage Guarantee

The extension is designed to **never** interfere with the host AI website:

- All errors are caught and logged silently
- If initialization fails, the AI website continues working normally
- If the UI gets removed by a React re-render, it re-attaches automatically
- No event handlers are registered that could prevent user interaction
- The extension uses an initialization guard to prevent duplicate execution

## License

MIT
