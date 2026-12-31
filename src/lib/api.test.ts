import { ReadableStream } from 'node:stream/web';
import { ApiError, fetchBalance, fetchModels, streamChat } from './api';

const mockFetch = jest.fn();
jest.mock('expo/fetch', () => ({ fetch: (...args: unknown[]) => mockFetch(...args) }));

const KEY = 'ou-secret-key';

/** 바이트 단위로 쪼개 보내서 한글과 줄바꿈이 조각나는 경우를 만든다. */
function streamOf(text: string, size = 1) {
  const bytes = Buffer.from(text);
  const body = new ReadableStream({
    start(c) {
      for (let i = 0; i < bytes.length; i += size) c.enqueue(new Uint8Array(bytes.subarray(i, i + size)));
      c.close();
    },
  });
  mockFetch.mockResolvedValue({ ok: true, status: 200, body });
}

function reply(status: number, body: string) {
  mockFetch.mockResolvedValue({ ok: status < 400, status, text: async () => body, json: async () => JSON.parse(body) });
}

const delta = (d: object) => `data: ${JSON.stringify({ choices: [{ index: 0, delta: d }] })}`;

async function run() {
  let content = '';
  let reasoning = '';
  let error: unknown;
  try {
    await streamChat({ model: 'm' }, KEY, new AbortController().signal, (d) => {
      content += d.content;
      reasoning += d.reasoning;
    });
  } catch (e) {
    error = e;
  }
  return { content, reasoning, error };
}

beforeEach(() => mockFetch.mockReset());

test.each([1, 3, 7, 10000])('조각난 한글, 주석, CRLF가 섞여도 그대로 이어 붙인다 (%i바이트씩)', async (size) => {
  streamOf(
    [
      ': 연결 유지',
      '',
      delta({ role: 'assistant', content: null, reasoning_content: '생각' }),
      '',
      delta({ reasoning: '중' }),
      '',
      delta({ content: '안녕' }),
      '',
      `event: message\r\n${delta({ content: '하세요 👋' })}\r\n`,
      'data: {"choices":[],"usage":{"cost":0.1}}',
      '',
      'data: [DONE]',
      '',
      '',
    ].join('\n'),
    size,
  );
  expect(await run()).toEqual({ content: '안녕하세요 👋', reasoning: '생각중', error: undefined });
});

test('마지막 줄바꿈 없이 [DONE]으로 끝나도 정상으로 본다', async () => {
  streamOf(`${delta({ content: '끝' })}\n\ndata: [DONE]`);
  expect(await run()).toMatchObject({ content: '끝', error: undefined });
});

test('도중에 온 오류는 받은 글을 남기고 알린다', async () => {
  streamOf(`${delta({ content: '앞부분' })}\n\ndata: {"error":{"message":"upstream closed the connection","code":null}}\n\ndata: [DONE]\n\n`);
  const r = await run();
  expect(r.content).toBe('앞부분');
  expect((r.error as Error).message).toContain('upstream closed the connection');
});

test('[DONE] 없이 끊기면 오류로 본다', async () => {
  streamOf(`${delta({ content: '앞부분' })}\n\n`);
  const r = await run();
  expect(r.content).toBe('앞부분');
  expect(r.error).toBeInstanceOf(ApiError);
});

test.each([
  [401, 'API 키'],
  [402, '잔액'],
  [404, '모델'],
  [429, '잠시 후'],
  [502, '서버'],
  [503, '서버'],
])('HTTP %i는 할 일을 한국어로 알리고 키를 드러내지 않는다', async (status, text) => {
  reply(status, `{"error":{"message":"bad key ${KEY}","code":"x"}}`);
  const { error } = await run();
  expect((error as ApiError).status).toBe(status);
  expect((error as Error).message).toContain(text);
  expect((error as Error).message).not.toContain(KEY);
});

test('그 밖의 오류는 서버 문구를 보이되 키는 가린다', async () => {
  reply(400, `{"error":{"message":"context too long for ${KEY}"}}`);
  const { error } = await run();
  expect((error as Error).message).toContain('context too long');
  expect((error as Error).message).not.toContain(KEY);
});

test('JSON이 아닌 오류 응답도 처리한다', async () => {
  reply(500, '<html>');
  expect(((await run()).error as Error).message).toContain('500');
});

test('연결 실패는 네트워크 문구로 알린다', async () => {
  mockFetch.mockRejectedValue(new TypeError('Network request failed'));
  expect(((await run()).error as Error).message).toContain('연결');
});

test('키는 HTTPS 요청의 Authorization 헤더로만 보낸다', async () => {
  streamOf('data: [DONE]\n\n');
  await run();
  const [url, init] = mockFetch.mock.calls[0];
  expect(url).toBe('https://api.openuncensored.com/v1/chat/completions');
  expect(init.headers.Authorization).toBe(`Bearer ${KEY}`);
  expect(init.body).not.toContain(KEY);
});

test('쓸 수 있는 모델만 100만 토큰당 가격으로 읽는다', async () => {
  const model = { id: 'a', input_modalities: ['text', 'image'], pricing: { prompt: '0.00000033', completion: '0.00000132' }, available: true };
  reply(200, JSON.stringify({ data: [model, { ...model, id: 'b', available: false }, { ...model, id: 'c', input_modalities: ['text'] }] }));
  const models = await fetchModels();
  expect(models.map((m) => [m.id, m.image])).toEqual([['a', true], ['c', false]]);
  expect(models[0]!.promptPerMillion).toBeCloseTo(0.33);
  expect(models[0]!.completionPerMillion).toBeCloseTo(1.32);
});

test('잔액은 data.remaining_usd를 읽는다', async () => {
  reply(200, '{"object":"credits","data":{"remaining_usd":4.18,"balance_usd":4.2}}');
  expect(await fetchBalance(KEY)).toBe(4.18);
});
