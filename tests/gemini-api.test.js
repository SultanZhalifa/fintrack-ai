import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const summary = { income: 'Rp10', expense: 'Rp5', balance: 'Rp5', savingsRate: 50, breakdown: [], language: 'id' };

function call(handler, body, ip = '1.1.1.1') {
  const res = { code: 0, json: null };
  const reply = { status: (code) => ((res.code = code), { json: (data) => (res.json = data) }) };
  return handler({ method: 'POST', headers: { 'x-forwarded-for': ip }, body }, reply).then(() => res);
}

describe('POST /api/gemini', () => {
  let handler;
  let upstream;
  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    upstream = vi.fn(async () => Response.json({
      candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: 'Hemat' }] } }],
    }));
    vi.stubGlobal('fetch', upstream);
    handler = (await import('../api/gemini.js')).default;
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('uses a live model and returns only the answer text', async () => {
    const res = await call(handler, { task: 'insight', summary });
    expect(res).toMatchObject({ code: 200, json: { text: 'Hemat' } });
    expect(upstream.mock.calls[0][0]).toContain('/gemini-3.5-flash:');
    expect(upstream.mock.calls[0][0]).not.toContain('test-key');
  });

  it('refuses free-form prompts', async () => {
    expect((await call(handler, { task: 'chat', prompt: 'hi' })).code).toBe(400);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('blocks the eleventh request in a minute, per client', async () => {
    for (let i = 0; i < 10; i++) expect((await call(handler, { task: 'insight', summary })).code).toBe(200);
    expect((await call(handler, { task: 'insight', summary })).code).toBe(429);
    expect((await call(handler, { task: 'insight', summary }, '2.2.2.2')).code).toBe(200);
  });
});
