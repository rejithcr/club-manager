import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { LLMProvider, LLMRequest } from './provider';
import { GeminiProvider } from './GeminiProvider';
import { ClaudeProvider } from './ClaudeProvider';

function modelFor(provider: 'gemini' | 'claude', role: 'architect' | 'developer' | 'reviewer'): string {
  const override = process.env[`${role.toUpperCase()}_MODEL`];
  if (override) return override;
  const models = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.github/agents/llm/models.json'), 'utf8'));
  return models[provider][role] ?? models[provider].default;
}

export function createProvider(role: 'architect' | 'developer' | 'reviewer' = 'architect', providerName = process.env.LLM_PROVIDER ?? 'gemini'): LLMProvider {
  if (providerName === 'claude') return new ClaudeProvider(process.env.ANTHROPIC_API_KEY, modelFor('claude', role));
  return new GeminiProvider(process.env.GEMINI_API_KEY, modelFor('gemini', role));
}

export async function generateWithFallback(req: LLMRequest, role: 'architect' | 'developer' | 'reviewer'): Promise<{ text: string; provider: string }> {
  const primaryName = process.env.LLM_PROVIDER ?? 'gemini';
  try {
    const provider = createProvider(role, primaryName);
    return { text: (await provider.generate(req)).text, provider: provider.name };
  } catch (error) {
    const fallbackName = process.env.LLM_FALLBACK_PROVIDER;
    if (!fallbackName || fallbackName === primaryName) throw error;
    const fallback = createProvider(role, fallbackName);
    return { text: (await fallback.generate(req)).text, provider: fallback.name };
  }
}

export async function generateJson<T>(schema: z.ZodSchema<T>, req: LLMRequest, role: 'architect' | 'developer' | 'reviewer'): Promise<{ value: T; provider: string }> {
  let messages = [...req.messages];
  for (let repair = 0; repair < 2; repair++) {
    const result = await generateWithFallback({ ...req, messages, responseFormat: 'json' }, role);
    try {
      return { value: schema.parse(JSON.parse(result.text)), provider: result.provider };
    } catch (error) {
      if (repair === 1) throw new Error(`Malformed JSON/schema after repair: ${error instanceof Error ? error.message : String(error)}`);
      messages = [...messages, { role: 'assistant', content: result.text }, { role: 'user', content: `Your JSON failed validation: ${error instanceof Error ? error.message : String(error)}. Return corrected JSON only, with no Markdown.` }];
    }
  }
  throw new Error('JSON repair failed');
}
