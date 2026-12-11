import { DEFAULT_MAX_OUTPUT_TOKENS, LLMProvider, LLMRequest } from './provider';
import { withRetry, PermanentError } from '../lib/retry';
import { metadata } from '../lib/logging';

export class ClaudeProvider implements LLMProvider {
  name = 'claude' as const;
  constructor(private apiKey = process.env.ANTHROPIC_API_KEY, private model = 'claude-3-5-sonnet-latest') {
    if (!this.apiKey) throw new PermanentError('ANTHROPIC_API_KEY is missing');
  }

  async generate(req: LLMRequest) {
    const started = Date.now();
    const result = await withRetry(async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), req.timeoutMs ?? 120000);
      try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': this.apiKey!, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({
            model: this.model,
            system: req.system + (req.responseFormat === 'json' ? '\nReturn only valid JSON.' : ''),
            messages: req.messages,
            max_tokens: req.maxTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
            temperature: req.temperature ?? 0.2
          }),
          signal: controller.signal
        });
        if (!response.ok) {
          const error = new Error(`Claude HTTP ${response.status}: ${await response.text()}`) as Error & { status: number; headers: Record<string,string> };
          error.status = response.status;
          error.headers = Object.fromEntries(response.headers.entries());
          if ([400,401,403].includes(response.status) || /billing|credit balance|quota|authentication/i.test(error.message)) throw new PermanentError(error.message);
          throw error;
        }
        const data = await response.json() as any;
        if (data.stop_reason === 'max_tokens') throw new Error('truncated response (max_tokens)');
        const text = (data.content ?? []).filter((part: any) => part.type === 'text').map((part: any) => part.text).join('');
        if (!text.trim()) throw new Error('empty response');
        if (req.responseFormat === 'json') JSON.parse(text);
        const usage = data.usage;
        return { text, usage: usage ? { inputTokens: usage.input_tokens ?? 0, outputTokens: usage.output_tokens ?? 0 } : undefined };
      } finally {
        clearTimeout(timeout);
      }
    }, {
      onRetry: (attempt, error, delay) => metadata('llm_retry', { provider: 'claude', model: this.model, attempt, delayMs: Math.round(delay), reason: error instanceof Error ? error.message : String(error) })
    });
    metadata('llm_request', { provider: 'claude', model: this.model, latencyMs: Date.now() - started, inputTokens: result.usage?.inputTokens, outputTokens: result.usage?.outputTokens });
    return result;
  }
}
