(function() {
  // Prevent double injection
  if (window.__AI_USAGE_COUNTER_BRIDGE_INSTALLED__) return;
  window.__AI_USAGE_COUNTER_BRIDGE_INSTALLED__ = true;

  const SOURCE = 'ai-usage-counter';

  function sendMessage(type, payload = {}) {
    window.postMessage({
      source: SOURCE,
      type: type,
      payload: payload
    }, '*');
  }

  // --- Monkey-patch history ---
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;

  history.pushState = function(...args) {
    const result = originalPushState.apply(this, args);
    sendMessage('cc:urlchange', { url: window.location.href });
    return result;
  };

  history.replaceState = function(...args) {
    const result = originalReplaceState.apply(this, args);
    sendMessage('cc:urlchange', { url: window.location.href });
    return result;
  };

  window.addEventListener('popstate', () => {
    sendMessage('cc:urlchange', { url: window.location.href });
  });

  // --- Monkey-patch fetch ---
  const originalFetch = window.fetch;
  
  window.fetch = async function(...args) {
    const request = args[0];
    const url = typeof request === 'string' ? request : (request instanceof Request ? request.url : '');
    
    // Check if generation start
    if (url.includes('/completion') || url.includes('/retry_completion')) {
      if (args[1] && args[1].method && args[1].method.toUpperCase() === 'POST') {
        sendMessage('generation_start', { url });
      }
    }

    try {
      const response = await originalFetch.apply(this, args);
      const contentType = response.headers.get('content-type') || '';

      // Check HTTP 429 Too Many Requests
      if (response.status === 429) {
        sendMessage('rate_limit_exceeded', { status: 429, url });
      }

      // Intercept SSE for message limits
      if (contentType.includes('text/event-stream')) {
        const clonedResponse = response.clone();
        processSSE(clonedResponse).catch(err => console.error('[AI-Counter Bridge] SSE parsing error:', err));
      } 
      else if (url.includes('/chat_conversations/') && url.includes('tree=')) {
        sendMessage('chat_conversations', { url });
      }

      return response;
    } catch (err) {
      throw err;
    }
  };

  async function processSSE(response) {
    if (!response.body) return;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        let parts = buffer.split('\n\n');
        buffer = parts.pop() || ''; // Keep the incomplete part

        for (const part of parts) {
          if (part.includes('event: message_limit')) {
            const dataLine = part.split('\n').find(l => l.startsWith('data: '));
            if (dataLine) {
              try {
                const data = JSON.parse(dataLine.slice(6));
                sendMessage('message_limit', data);
              } catch (e) {
                // Ignore parse errors
              }
            }
          } else if (part.includes('event: error') || part.includes('rate_limit')) {
            const dataLine = part.split('\n').find(l => l.startsWith('data: '));
            if (dataLine) {
              try {
                const data = JSON.parse(dataLine.slice(6));
                if (data.error?.type === 'rate_limit_error' || data.type === 'rate_limit_error') {
                  sendMessage('rate_limit_exceeded', data);
                }
              } catch (e) {
                // Ignore parse errors
              }
            }
          }
        }
      }
    } catch (err) {
      // Stream reading error or aborted
    } finally {
      reader.releaseLock();
    }
  }

  // Notify ready
  sendMessage('bridge_ready');
})();
