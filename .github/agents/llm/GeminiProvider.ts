import { DEFAULT_MAX_OUTPUT_TOKENS, LLMProvider, LLMRequest } from './provider';
import { withRetry, PermanentError } from '../lib/retry';
import { metadata } from '../lib/logging';

export class GeminiProvider implements LLMProvider {
  name = 'gemini' as const;
  constructor(private apiKey = process.env.GEMINI_API_KEY, private model = 'gemini-2.0-flash') {
    if (!this.apiKey) throw new PermanentError('GEMINI_API_KEY is missing');
  }

  async generate(req: LLMRequest) {
    const started = Date.now();
    const result = await withRetry(async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), req.timeoutMs ?? 120000);
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey!)}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: req.system }] },
            contents: req.messages.map(message => ({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.content }] })),
            generationConfig: {
              maxOutputTokens: req.maxTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
              temperature: req.temperature ?? 0.2,
              ...(req.responseFormat === 'json' ? { responseMimeType: 'application/json', ...(req.jsonSchema ? { responseSchema: req.jsonSchema } : {}) } : {})
            }
          }),
          signal: controller.signal
        });
        if (!response.ok) {
          const error = new Error(`Gemini HTTP ${response.status}: ${await response.text()}`) as Error & { status: number; headers: Record<string,string> };
          error.status = response.status;
          error.headers = Object.fromEntries(response.headers.entries());
          if ([400,401,403].includes(response.status) || /quota|billing|invalid api key/i.test(error.message)) throw new PermanentError(error.message);
          throw error;
        }
        const data = await response.json() as any;
        const finish = data.candidates?.[0]?.finishReason;
        if (finish && ['MAX_TOKENS', 'LENGTH'].includes(finish)) throw new Error('truncated response (MAX_TOKENS)');
        const text = data.candidates?.[0]?.content?.parts?.map((part: any) => part.text ?? '').join('') ?? '';
        if (!text.trim()) throw new Error('empty response');
        if (req.responseFormat === 'json') JSON.parse(text);
        const usage = data.usageMetadata;
        return { text, usage: usage ? { inputTokens: usage.promptTokenCount ?? 0, outputTokens: usage.candidatesTokenCount ?? 0 } : undefined };
      } finally {
        clearTimeout(timeout);
      }
    }, {
      onRetry: (attempt, error, delay) => metadata('llm_retry', { provider: 'gemini', model: this.model, attempt, delayMs: Math.round(delay), reason: error instanceof Error ? error.message : String(error) })
    });
    metadata('llm_request', { provider: 'gemini', model: this.model, latencyMs: Date.now() - started, inputTokens: result.usage?.inputTokens, outputTokens: result.usage?.outputTokens });
    return result;
  }
}
