import { getGatewayToken } from '@/components/common/GatewayTokenField';
import type { GatewayPolicy } from './gatewayPolicy';

export interface GroqStreamStats {
  tokensCount: number | null;
  tokensPerSec: number | null;
  latencyMs: number;
}

/**
 * Streams chat completion from Groq LPU via the internal /api/groq/chat route
 */
export async function streamGroqChat(
  groqModelId: string,
  messages: { role: string; content: string }[],
  onChunk: (text: string) => void,
  policy: GatewayPolicy,
  signal?: AbortSignal
): Promise<GroqStreamStats> {
  const startTime = Date.now();
  let firstTokenTime: number | null = null;
  let completionTokens: number | null = null;

  const res = await fetch('/api/groq/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + getGatewayToken(),
    },
    body: JSON.stringify({
      model: groqModelId,
      messages,
      stream: true,
      policy,
    }),
    signal,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(errorData.error || `HTTP ${res.status}: Failed to communicate with Groq`);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error('ReadableStream not supported by response body.');

  const decoder = new TextDecoder();
  let done = false;
  let pending = '';

  while (!done) {
    const { value, done: readerDone } = await reader.read();
    done = readerDone;

    if (value) {

      pending += decoder.decode(value, { stream: true });
      const boundary = pending.lastIndexOf('\n');
      if (boundary < 0) continue;
      const chunkStr = pending.slice(0, boundary + 1);
      pending = pending.slice(boundary + 1);
      const lines = chunkStr.split('\n').filter((l) => l.startsWith('data: '));

      for (const line of lines) {
        if (line.includes('[DONE]')) continue;

        try {
          const parsed = JSON.parse(line.replace('data: ', ''));
          if (typeof parsed.completionTokens === 'number') completionTokens = parsed.completionTokens;
          if (parsed.text) {
            firstTokenTime ??= Date.now();
            onChunk(parsed.text);
          }
        } catch {
          // ignore stream fragment
        }
      }
    }
  }

  const totalTimeSec = Math.max(0.05, (Date.now() - (firstTokenTime || startTime)) / 1000);
  const latencyMs = (firstTokenTime || Date.now()) - startTime;
  const tokensPerSec = completionTokens === null ? null : Math.round(completionTokens / totalTimeSec);

  return {
    tokensCount: completionTokens,
    tokensPerSec,
    latencyMs,
  };
}
