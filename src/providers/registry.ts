// ============================================================================
// AI Usage Counter — Provider Registry
// ============================================================================

import type { AIProviderAdapter } from '../types';
import { ClaudeProvider } from './claude';
import { ChatGPTProvider } from './chatgpt';
import { GeminiProvider } from './gemini';
import { GrokProvider } from './grok';
import { PerplexityProvider } from './perplexity';

/**
 * Registry of all supported AI providers.
 * Detects the active provider based on the current URL.
 *
 * To add a new provider:
 * 1. Create a new class extending BaseProvider in src/providers/
 * 2. Import and add it to the `providers` array below
 */

const providers: AIProviderAdapter[] = [
  new ClaudeProvider(),
  new ChatGPTProvider(),
  new GeminiProvider(),
  new GrokProvider(),
  new PerplexityProvider(),
];

/**
 * Detect which AI provider the user is currently visiting.
 * Returns null if no supported provider is detected.
 */
export function detectProvider(url?: string): AIProviderAdapter | null {
  const currentUrl = url ?? window.location.href;

  for (const provider of providers) {
    try {
      if (provider.matches(currentUrl)) {
        return provider;
      }
    } catch {
      // If a provider's matches() throws, skip it
      console.warn(`[AI-Counter] Provider ${provider.id} threw during URL matching`);
    }
  }

  return null;
}

/**
 * Get a provider by its ID.
 */
export function getProviderById(id: string): AIProviderAdapter | null {
  return providers.find((p) => p.id === id) ?? null;
}

/**
 * Get all registered provider IDs.
 */
export function getAllProviderIds(): string[] {
  return providers.map((p) => p.id);
}

/**
 * Get all registered providers.
 */
export function getAllProviders(): AIProviderAdapter[] {
  return [...providers];
}
