import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { worksheetHandler } from '../server/worksheet.mjs';

async function request(input, key, upstream) {
  const server = createServer((req, res) => void worksheetHandler(req, res, key, upstream));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const result = await fetch(`http://127.0.0.1:${server.address().port}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
    });
    return [result.status, await result.json()];
  } finally { await new Promise(resolve => server.close(resolve)); }
}

const input = { text: '물이 수증기로 바뀌는 과정은 증발이다.', type: 'blank', count: 5, images: [{ mimeType: 'image/jpeg', data: '/9j/' }] };
const worksheet = { title: '물의 변화', questions: [{ type: 'blank', prompt: '물이 수증기로 바뀌는 과정은 ____이다.', answer: '증발' }] };

test('passes source text and photo to Gemini, validates structured output', async () => {
  const [status, result] = await request(input, 'mock-key', async (url, opts) => {
    assert.match(url, /^https:\/\/generativelanguage\.googleapis\.com\//);
    assert.equal(opts.headers['x-goog-api-key'], 'mock-key');
    const body = JSON.parse(opts.body);
    assert.match(body.contents[0].parts[0].text, /증발/);
    assert.deepEqual(body.contents[0].parts[1], { inlineData: input.images[0] });
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(worksheet) }] } }] });
  });
  assert.equal(status, 200);
  assert.deepEqual(result, worksheet);
});

test('missing key and invalid selection do not call upstream', async () => {
  const upstream = () => assert.fail('upstream should not run');
  assert.equal((await request(input, undefined, upstream))[0], 422);
  assert.equal((await request({ ...input, count: 100 }, 'mock-key', upstream))[0], 400);
});

test('reports quota and refuses empty worksheets', async () => {
  assert.equal((await request(input, 'mock-key', async () => new Response(null, { status: 429 })))[0], 429);
  assert.equal((await request(input, 'mock-key', async () => Response.json({ candidates: [] })))[0], 422);
});
