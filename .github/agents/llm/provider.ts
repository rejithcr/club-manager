export const DEFAULT_MAX_OUTPUT_TOKENS = 65536;

export interface LLMRequest {
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  responseFormat?: 'text' | 'json';
  jsonSchema?: object;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export interface LLMProvider {
  name: 'gemini' | 'claude';
  generate(req: LLMRequest): Promise<{ text: string; usage?: { inputTokens: number; outputTokens: number } }>;
}
