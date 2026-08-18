<p align="center">
  <img src="icons/logo512.png" width="180" alt="AI Usage Tracker Logo">
</p>

<h1 align="center">AI Usage Tracker</h1>

<h3 align="center">Track. Monitor. Stay Ahead.</h3>

<p align="center">
  An open-source Chromium browser extension for tracking AI usage, limits, quotas, and reset timers directly inside supported AI websites.
</p>


![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)
![License](https://img.shields.io/badge/License-MIT-green)


**Claude · ChatGPT · Gemini · Grok · Perplexity**

---

## AI Usage, Limits & Reset Timers

**AI Usage Tracker** helps you monitor AI usage without leaving your chat.

It displays usage bars directly below the AI chat composer, allowing you to track:

- AI usage and remaining limits
- Session, daily, and weekly quotas
- Usage reset timers
- Context window usage
- Current AI model
- Provider-reported usage where available
- Clearly labeled estimated usage where exact data is unavailable

> **Know how much AI usage you have left before you hit the limit.**

---

## Preview

# Limit & Quota Bar

<img width="1070" height="473" alt="image" src="https://github.com/user-attachments/assets/69b62ff0-0fbe-471e-9b86-303a92f2f0ac" />

# Dashboard

<img width="1901" height="862" alt="image" src="https://github.com/user-attachments/assets/13063edf-46bc-4421-a0ab-b757e6d8c1f2" />

---

## Features

- **Inline AI Usage Display** — Usage bars appear directly below the chat composer.
- **AI Limit Tracker** — Monitor session, daily, weekly, and provider-specific limits.
- **AI Quota Tracker** — Track remaining usage where provider data is available.
- **Reset Timers** — See when your AI usage limit resets.
- **Multi-Provider Support** — Claude, ChatGPT, Gemini, Grok, and Perplexity.
- **Context Usage** — Monitor context-window usage when available.
- **Live Countdown** — Track time remaining until your next reset.
- **Dark & Light Mode** — Adapts to supported AI websites.
- **Privacy First** — No API keys, external servers, or conversation logging.

### Example


Session: 22.8% · resets in 4h 43m
███████░░░░░░░░░░░░

Weekly: 78.5% · resets in 1d 21h
███████████████░░░░

---

## Supported AI Platforms

| Provider       | Usage Data |   Limits   | Reset Timer |
| -------------- | :--------: | :--------: | :---------: |
| **Claude**     |      ✅     |      ✅     |      ✅      |
| **ChatGPT**    | ⚠️ Partial | ⚠️ Partial |  ⚠️ Partial |
| **Gemini**     | ⚠️ Partial | ⚠️ Partial |  ⚠️ Partial |
| **Grok**       | ⚠️ Partial | ⚠️ Partial |  ⚠️ Partial |
| **Perplexity** | ⚠️ Partial | ⚠️ Partial |  ⚠️ Partial |

> Provider capabilities depend on the usage information available to the browser session.

---

## Claude Usage Tracker

Track available **Claude usage, limits, quotas, and reset timers** directly inside the Claude interface.

The extension monitors supported provider usage information and displays it in a compact inline usage counter.

---

## ChatGPT Usage Tracker

Monitor available **ChatGPT usage, usage limits, and reset information** without constantly checking separate pages.

When exact provider usage information is unavailable, the extension can use clearly labeled local estimates.

---

## Gemini Usage Tracker

Track available **Google Gemini usage and limits** directly from the browser.

Estimated values are clearly identified when complete provider usage data is unavailable.

---

## Grok & Perplexity Usage Tracking

The provider architecture also supports **Grok and Perplexity usage tracking** and is designed to make adding future AI platforms easier.

---

## How It Works

AI Website
    ↓
Content Script
    ↓
Provider Adapter
    ↓
Usage Engine
    ↓
Usage Counter & Reset Timer


The extension detects the supported AI platform, collects available usage information, calculates usage metrics, and displays them directly inside the chat interface.

---

## Installation

### From Source

```bash
git clone <repo-url>
cd ai-usage-tracker
npm install
npm run build
```

### Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `dist/` folder
5. Open a supported AI website

---

## Privacy

AI Usage Tracker is designed as a local-first browser extension.

* No API key required
* No conversation logging
* No prompt or response storage
* No external analytics server
* No third-party data transmission
* Uses browser storage for settings and cached usage information

The extension only accesses the information required to provide usage tracking features.

---

## Adding a New AI Provider

The project uses a provider adapter architecture.

To add a new AI platform:

1. Create a provider adapter.
2. Register it in the provider registry.
3. Add the required host permissions.
4. Add the content-script match pattern.
5. Implement usage detection.
6. Clearly label estimated data when exact provider data is unavailable.

Example:

```typescript
import { BaseProvider } from "./base";
import type { UsageData, ComposerInfo } from "../types";

export class YourProvider extends BaseProvider {
  id = "your-provider";
  name = "Your Provider";

  matches(url: string): boolean {
    return new URL(url).hostname.includes("your-provider.com");
  }

  async getUsage(): Promise<UsageData | null> {
    return null;
  }

  getModel(): string | null {
    return null;
  }

  findComposer(): ComposerInfo | null {
    const element = this.queryWithFallbacks([
      "textarea",
      "div[contenteditable='true']"
    ]);

    if (!element) return null;

    return {
      element,
      container: element.parentElement!
    };
  }
}
```

---

## FAQ

### What is an AI Usage Tracker?

An AI usage tracker helps monitor how much of an AI service's available usage, quota, or usage limit has been consumed.

### What is an AI Limit Tracker?

An AI limit tracker shows how close you are to your available usage limit and, when available, when that limit will reset.

### Can I track Claude usage?

Yes. AI Usage Tracker includes dedicated support for available Claude usage and reset information.

### Can I track ChatGPT and Gemini usage?

Yes. ChatGPT and Gemini are supported with provider-specific usage detection and estimates where necessary.

### Does AI Usage Tracker require an API key?

No. The extension is designed to work with your existing browser session.

### Does it store my AI conversations?

No. The extension is designed not to store conversations, prompts, or AI responses.

### Does it support every AI provider?

Not yet. The provider adapter architecture makes it easier to add support for additional AI platforms.

---

## Roadmap

* [ ] Improve provider-specific usage detection
* [ ] Improve Claude usage tracking
* [ ] Improve ChatGPT usage tracking
* [ ] Improve Gemini usage tracking
* [ ] Add more AI providers
* [ ] Add context-window tracking
* [ ] Add usage alerts
* [ ] Add usage history
* [ ] Add Firefox support

---

## Contributing

Contributions are welcome.

When adding a provider:

* Keep the implementation privacy-focused.
* Use minimal permissions.
* Avoid collecting unnecessary user data.
* Clearly distinguish between provider-reported usage and estimated values.

---

## License

MIT License — see [LICENSE](LICENSE).

---

## AI Usage Tracker

Track AI usage, limits, quotas, and reset timers without leaving your AI chat.
