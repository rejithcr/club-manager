import { describe,it,expect,vi,afterEach } from 'vitest';
import { GeminiProvider } from './GeminiProvider';
import { ClaudeProvider } from './ClaudeProvider';

afterEach(()=>vi.unstubAllGlobals());

describe('provider adapters', () => {
  it('parses Gemini text', async () => {
    let requestBody = '';
    const fetchMock = vi.fn(async(_url: string, options?: { body?: string })=>{
      requestBody = options?.body ?? '';
      return new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'hello'}]}}]}),{status:200});
    });
    vi.stubGlobal('fetch', fetchMock);
    const provider = new GeminiProvider('test-key','gemini-test');
    expect((await provider.generate({system:'s',messages:[{role:'user',content:'hi'}]})).text).toBe('hello');
    expect(JSON.parse(requestBody).generationConfig.maxOutputTokens).toBe(8192);
  });
  it('parses Claude text', async () => {
    let requestBody = '';
    const fetchMock = vi.fn(async(_url: string, options?: { body?: string })=>{
      requestBody = options?.body ?? '';
      return new Response(JSON.stringify({stop_reason:'end_turn',content:[{type:'text',text:'hello'}]}),{status:200});
    });
    vi.stubGlobal('fetch', fetchMock);
    const provider = new ClaudeProvider('test-key','claude-test');
    expect((await provider.generate({system:'s',messages:[{role:'user',content:'hi'}]})).text).toBe('hello');
    expect(JSON.parse(requestBody).max_tokens).toBe(8192);
  });
});
