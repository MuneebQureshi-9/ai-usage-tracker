// ============================================================================
// AI Usage Counter — DOM Observer Utilities
// ============================================================================

/**
 * Observe for the chat composer element to appear in the DOM.
 * Uses MutationObserver instead of polling for efficiency.
 */
export function observeComposer(
  findFn: () => HTMLElement | null,
  onFound: (element: HTMLElement) => void,
  timeoutMs = 30000
): { stop: () => void } {
  // Check immediately
  const existing = findFn();
  if (existing) {
    onFound(existing);
    return { stop: () => {} };
  }

  let stopped = false;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const observer = new MutationObserver(
    debounce(() => {
      if (stopped) return;
      const el = findFn();
      if (el) {
        stop();
        onFound(el);
      }
    }, 100)
  );

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  if (timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      stop();
    }, timeoutMs);
  }

  function stop() {
    stopped = true;
    observer.disconnect();
    if (timeoutId) clearTimeout(timeoutId);
  }

  return { stop };
}

/**
 * Observe the DOM for removal of a specific element and call onRemoved.
 */
export function observeRemoval(
  element: HTMLElement,
  onRemoved: () => void
): MutationObserver {
  const observer = new MutationObserver(() => {
    if (!document.contains(element)) {
      observer.disconnect();
      onRemoved();
    }
  });

  const parent = element.parentElement || document.body;
  observer.observe(parent, {
    childList: true,
    subtree: true,
  });

  return observer;
}

/**
 * Set up SPA navigation detection.
 * Detects: pushState, replaceState, popstate, and custom events from bridge.
 */
export function observeSPANavigation(
  onNavigate: (url: string) => void
): () => void {
  let lastUrl = window.location.href;

  const checkUrl = () => {
    const currentUrl = window.location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      onNavigate(currentUrl);
    }
  };

  // Listen for bridge-dispatched custom events
  const onUrlChange = () => checkUrl();
  window.addEventListener('ai-counter:urlchange', onUrlChange);

  // Listen for popstate (back/forward navigation)
  window.addEventListener('popstate', onUrlChange);

  // Intercept pushState and replaceState
  const origPushState = history.pushState.bind(history);
  const origReplaceState = history.replaceState.bind(history);

  history.pushState = function (...args) {
    const result = origPushState(...args);
    checkUrl();
    return result;
  };

  history.replaceState = function (...args) {
    const result = origReplaceState(...args);
    checkUrl();
    return result;
  };

  // Fallback: poll URL every 2 seconds
  const pollId = setInterval(checkUrl, 2000);

  // Cleanup function
  return () => {
    window.removeEventListener('ai-counter:urlchange', onUrlChange);
    window.removeEventListener('popstate', onUrlChange);
    history.pushState = origPushState;
    history.replaceState = origReplaceState;
    clearInterval(pollId);
  };
}

/**
 * Detect when the user sends a message.
 * Monitors: send button clicks, Enter key, form submissions.
 */
export function observeMessageSend(
  composerElement: HTMLElement,
  onSend: () => void
): () => void {
  const cleanups: Array<() => void> = [];

  // 1. Listen for Enter key on composer
  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      // Debounce — only fire once per 500ms
      onSend();
    }
  };
  composerElement.addEventListener('keydown', onKeydown);
  cleanups.push(() => composerElement.removeEventListener('keydown', onKeydown));

  // 2. Look for send button and listen for clicks
  const form = composerElement.closest('form');
  if (form) {
    const onSubmit = (e: Event) => {
      onSend();
    };
    form.addEventListener('submit', onSubmit);
    cleanups.push(() => form.removeEventListener('submit', onSubmit));
  }

  // 3. Look for nearby buttons that might be send buttons
  const container = composerElement.parentElement?.parentElement || composerElement.parentElement;
  if (container) {
    const onClick = (e: Event) => {
      const target = e.target as HTMLElement;
      const button = target.closest('button');
      if (button) {
        const text = button.textContent?.toLowerCase() ?? '';
        const ariaLabel = button.getAttribute('aria-label')?.toLowerCase() ?? '';
        if (
          text.includes('send') ||
          ariaLabel.includes('send') ||
          button.querySelector('svg') // Often send buttons only have an icon
        ) {
          onSend();
        }
      }
    };
    container.addEventListener('click', onClick);
    cleanups.push(() => container.removeEventListener('click', onClick));
  }

  return () => {
    for (const cleanup of cleanups) {
      cleanup();
    }
  };
}

// ── Internal Utilities ─────────────────────────────────────────────

function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: unknown[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as unknown as T;
}
