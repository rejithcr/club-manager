import { describe,it,expect,vi,afterEach } from 'vitest';
import { GeminiProvider } from './GeminiProvider';
import { ClaudeProvider } from './ClaudeProvider';

afterEach(()=>vi.unstubAllGlobals());

describe('provider adapters', () => {
  it('parses Gemini text', async () => {
    vi.stubGlobal('fetch', vi.fn(async()=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:'hello'}]}}]}),{status:200})));
    const provider = new GeminiProvider('test-key','gemini-test');
    expect((await provider.generate({system:'s',messages:[{role:'user',content:'hi'}]})).text).toBe('hello');
  });
  it('parses Claude text', async () => {
    vi.stubGlobal('fetch', vi.fn(async()=>new Response(JSON.stringify({stop_reason:'end_turn',content:[{type:'text',text:'hello'}]}),{status:200})));
    const provider = new ClaudeProvider('test-key','claude-test');
    expect((await provider.generate({system:'s',messages:[{role:'user',content:'hi'}]})).text).toBe('hello');
  });
});
