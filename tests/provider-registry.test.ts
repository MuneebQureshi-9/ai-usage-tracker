// ============================================================================
// AI Usage Counter — Provider Registry Tests
// ============================================================================

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock chrome runtime before imports
vi.stubGlobal('chrome', {
  runtime: {
    getURL: vi.fn((path: string) => `chrome-extension://test-id/${path}`),
  },
  storage: {
    local: {
      get: vi.fn(() => Promise.resolve({})),
      set: vi.fn(() => Promise.resolve()),
    },
    sync: {
      get: vi.fn(() => Promise.resolve({})),
      set: vi.fn(() => Promise.resolve()),
    },
    onChanged: {
      addListener: vi.fn(),
      removeListener: vi.fn(),
    },
  },
});

import { detectProvider, getProviderById, getAllProviderIds } from '../src/providers/registry';

describe('Provider Registry', () => {
  describe('detectProvider', () => {
    it('detects Claude', () => {
      const provider = detectProvider('https://claude.ai/chat/abc123');
      expect(provider).not.toBeNull();
      expect(provider!.id).toBe('claude');
      expect(provider!.name).toBe('Claude');
    });

    it('detects ChatGPT', () => {
      const provider = detectProvider('https://chatgpt.com/c/abc123');
      expect(provider).not.toBeNull();
      expect(provider!.id).toBe('chatgpt');
      expect(provider!.name).toBe('ChatGPT');
    });

    it('detects Gemini', () => {
      const provider = detectProvider('https://gemini.google.com/app');
      expect(provider).not.toBeNull();
      expect(provider!.id).toBe('gemini');
      expect(provider!.name).toBe('Gemini');
    });

    it('detects Grok', () => {
      const provider = detectProvider('https://grok.com/chat');
      expect(provider).not.toBeNull();
      expect(provider!.id).toBe('grok');
      expect(provider!.name).toBe('Grok');
    });

    it('detects Perplexity', () => {
      const provider = detectProvider('https://www.perplexity.ai/search');
      expect(provider).not.toBeNull();
      expect(provider!.id).toBe('perplexity');
      expect(provider!.name).toBe('Perplexity');
    });

    it('returns null for unsupported sites', () => {
      expect(detectProvider('https://google.com')).toBeNull();
      expect(detectProvider('https://github.com')).toBeNull();
      expect(detectProvider('https://example.com')).toBeNull();
    });

    it('returns null for empty/invalid URLs', () => {
      expect(detectProvider('')).toBeNull();
      expect(detectProvider('not-a-url')).toBeNull();
    });
  });

  describe('getProviderById', () => {
    it('returns provider by ID', () => {
      expect(getProviderById('claude')?.name).toBe('Claude');
      expect(getProviderById('chatgpt')?.name).toBe('ChatGPT');
      expect(getProviderById('gemini')?.name).toBe('Gemini');
    });

    it('returns null for unknown ID', () => {
      expect(getProviderById('unknown')).toBeNull();
      expect(getProviderById('')).toBeNull();
    });
  });

  describe('getAllProviderIds', () => {
    it('returns all 5 provider IDs', () => {
      const ids = getAllProviderIds();
      expect(ids).toContain('claude');
      expect(ids).toContain('chatgpt');
      expect(ids).toContain('gemini');
      expect(ids).toContain('grok');
      expect(ids).toContain('perplexity');
      expect(ids.length).toBe(5);
    });
  });
});
