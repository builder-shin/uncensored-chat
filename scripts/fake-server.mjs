// 요금 없이 앱을 시험하는 가짜 OpenUncensored 서버. 마지막 질문에 든 낱말로 동작을 고른다.
import { createServer } from 'node:http';

const model = (id, image) => ({ id, input_modalities: image ? ['text', 'image'] : ['text'], pricing: { prompt: '0.00000033', completion: '0.00000132' }, available: true });
const models = [model('deepseek-v4.1-flash-1214-uncensored', true), model('text-only-model', false), { ...model('hidden-model', true), available: false }];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

createServer(async (req, res) => {
  const json = (status, body) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  const fail = (status, message) => json(status, { error: { message, type: 'x', code: 'x' } });
  if (req.url === '/v1/models') return json(200, { data: models });
  if (req.headers.authorization !== 'Bearer ou-test') return fail(401, 'Invalid API key');
  if (req.url === '/v1/credits') return json(200, { data: { remaining_usd: 4.18 } });

  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  const parts = body.messages.map((m) => (typeof m.content === 'string' ? `${m.role}:${m.content.slice(0, 40)}` : `${m.role}:[${m.content.map((p) => (p.type === 'text' ? p.text : `사진 ${Math.round(p.image_url.url.length / 1024)}KB`))}]`));
  console.log(new Date().toISOString().slice(11, 19), body.model, JSON.stringify(body.routing), parts);
  const last = body.messages.at(-1).content;
  const text = typeof last === 'string' ? last : (last.find((p) => p.type === 'text')?.text ?? '');

  if (text.includes('402')) return fail(402, 'top up');
  if (text.includes('408')) return fail(408, 'timeout');
  if (text.includes('503')) return res.setHeader('retry-after', '0'), fail(503, 'busy');
  res.on('close', () => console.log(res.writableFinished ? '  끝까지 보냄' : '  앱이 연결을 끊음'));
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const send = (delta) => res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta }] })}\n\n`);
  if (text.includes('think')) for (const w of ['질문을 ', '먼저 ', '나눠 ', '봅니다.']) { send({ reasoning_content: w }); await wait(400); }

  const answer = text.includes('long')
    ? Array.from({ length: 60 }, (_, i) => `${i + 1}번째 문장입니다.\n\n`).join('')
    : text.includes('image')
    ? '![보이는 그림](https://reactnative.dev/img/tiny_logo.png)\n\n![막는 그림](http://reactnative.dev/img/tiny_logo.png)\n\n끝.'
    : `## 답변 ${new Date().toISOString().slice(17, 19)}\n\n**굵은 글씨**와 \`코드\`, [링크](https://example.com)입니다.\n\n- 첫째\n- 둘째\n\n\`\`\`js\nconst a = 1;\nconsole.log(a);\n\`\`\`\n\n| 이름 | 값 |\n|---|---|\n| 가 | 1 |\n\n끝.`;
  const pieces = answer.match(/[\s\S]{1,6}/g);
  for (const [i, piece] of pieces.entries()) {
    if (res.destroyed) return;
    if (text.includes('break') && i === Number(text.match(/\d+/)?.[0] ?? 30)) return res.destroy();
    send({ content: piece });
    if (text.includes('stall') && i === 3) return;
    await wait(text.includes('long') ? 250 : 40);
  }
  res.end('data: [DONE]\n\n');
}).listen(8797, '127.0.0.1', () => console.log('http://127.0.0.1:8797'));
