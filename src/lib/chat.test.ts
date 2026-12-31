import * as chat from './chat';
import * as db from './db';

let mockDb: any;
jest.mock('expo-sqlite', () => {
  const { DatabaseSync } = require('node:sqlite');
  return {
    openDatabaseSync: () => {
      const d = (mockDb = new DatabaseSync(':memory:'));
      return {
        execSync: (sql: string) => d.exec(sql),
        withTransactionSync: (task: () => void) => {
          d.exec('BEGIN');
          try {
            task();
            d.exec('COMMIT');
          } catch (e) {
            d.exec('ROLLBACK');
            throw e;
          }
        },
        runSync: (sql: string, ...p: unknown[]) => ({ lastInsertRowId: Number(d.prepare(sql).run(...p).lastInsertRowid) }),
        getAllSync: (sql: string, ...p: unknown[]) => d.prepare(sql).all(...p),
        getFirstSync: (sql: string, ...p: unknown[]) => d.prepare(sql).get(...p) ?? null,
      };
    },
  };
});

const mockAlive = { start: jest.fn(), stop: jest.fn() };
jest.mock('../../modules/keep-alive', () => ({
  startKeepAlive: () => mockAlive.start(),
  stopKeepAlive: () => mockAlive.stop(),
}));

let mockKey: string | null = 'ou-key';
jest.mock('./key', () => ({ loadKey: async () => mockKey }));

type Call = { body: any; signal: AbortSignal; delta: (content: string, reasoning?: string) => void; end: () => void; fail: (m: string) => void };
let mockCalls: Call[] = [];
jest.mock('./api', () => ({
  ...jest.requireActual('./api'),
  streamChat: (body: any, _key: string, signal: AbortSignal, onDelta: any) =>
    new Promise<void>((end, reject) => {
      mockCalls.push({ body, signal, delta: (content, reasoning = '') => onDelta({ content, reasoning }), end, fail: (m) => reject(new (require('./api').ApiError)(m)) });
      signal.addEventListener('abort', () => reject(new Error('aborted')));
    }),
}));

const tick = () => new Promise((r) => setImmediate(r));
const last = (id: number) => db.listMessages(id).at(-1)!;

async function ask(text = '질문') {
  const id = chat.send(null, 'm', text, [])!;
  await tick();
  return { id, call: mockCalls.at(-1)! };
}

async function answered(text = '첫 답변') {
  const { id, call } = await ask();
  call.delta(text);
  call.end();
  await tick();
  return id;
}

beforeEach(() => {
  chat.stop();
  mockCalls = [];
  mockKey = 'ou-key';
  mockAlive.start.mockClear();
  mockAlive.stop.mockClear();
  for (const c of db.listConversations()) db.deleteConversation(c.id);
});

test('답변을 끝까지 받아 저장하고, 받는 동안만 백그라운드 유지를 켠다', async () => {
  const { id, call } = await ask('안녕\n둘째 줄');
  expect(db.getConversation(id)).toMatchObject({ title: '안녕', model: 'm' });
  call.delta('', '생각');
  call.delta('답');
  call.delta('변');
  expect(chat.getSnapshot().live).toMatchObject({ content: '답변', reasoning: '생각' });
  expect(mockAlive.stop).not.toHaveBeenCalled();
  call.end();
  await tick();
  expect(last(id)).toMatchObject({ role: 'assistant', content: '답변', reasoning: '생각', status: 'done' });
  expect(chat.getSnapshot().live).toBeNull();
  expect(mockAlive.start).toHaveBeenCalledTimes(1);
  expect(mockAlive.stop).toHaveBeenCalledTimes(1);
});

test('중지하면 요청을 끊고 받은 부분을 남긴다', async () => {
  const { id, call } = await ask();
  call.delta('반쪽');
  chat.stop();
  expect(call.signal.aborted).toBe(true);
  expect(last(id)).toMatchObject({ content: '반쪽', status: 'stopped' });
  call.delta('늦은 글자');
  await tick();
  expect(last(id)).toMatchObject({ content: '반쪽', status: 'stopped' });
});

test('네트워크가 끊기면 받은 부분과 오류를 남긴다', async () => {
  const { id, call } = await ask();
  call.delta('반쪽');
  call.fail('연결이 끊겼습니다');
  await tick();
  expect(last(id)).toMatchObject({ content: '반쪽', status: 'error', error: '연결이 끊겼습니다' });
});

test('보내기를 두 번 눌러도 한 번만 보낸다', async () => {
  const id = chat.send(null, 'm', '질문', [])!;
  expect(chat.send(id, 'm', '질문', [])).toBeNull();
  expect(chat.send(null, 'm', '질문', [])).toBeNull();
  await tick();
  expect(mockCalls).toHaveLength(1);
  expect(db.listConversations()).toHaveLength(1);
});

test('키가 없으면 요청하지 않고 알린다', async () => {
  mockKey = null;
  const id = chat.send(null, 'm', '질문', [])!;
  await tick();
  expect(mockCalls).toHaveLength(0);
  expect(last(id)).toMatchObject({ status: 'error', error: expect.stringContaining('API 키') });
});

test('본문 없이 끝난 답변은 오류로 남긴다', async () => {
  const { id, call } = await ask();
  call.delta('', '생각만');
  call.end();
  await tick();
  expect(last(id)).toMatchObject({ status: 'error', error: expect.stringContaining('빈 답변') });
});

test('도중에 대화를 삭제하면 멈추고 되살아나지 않는다', async () => {
  const { id, call } = await ask();
  call.delta('반쪽');
  chat.removeConversation(id);
  await tick();
  expect(call.signal.aborted).toBe(true);
  expect(db.listConversations()).toEqual([]);
  expect(db.listMessages(id)).toEqual([]);
});

test('다시 받기가 끝나면 새 답변만 남고, 이전 답변은 요청에 넣지 않는다', async () => {
  const id = await answered();
  chat.regenerate(id);
  await tick();
  expect(mockCalls.at(-1)!.body.messages).toEqual([{ role: 'user', content: '질문' }]);
  mockCalls.at(-1)!.delta('새 답변');
  mockCalls.at(-1)!.end();
  await tick();
  expect(db.listMessages(id).map((m) => m.content)).toEqual(['질문', '새 답변']);
});

test('다시 받기를 중지하면 이전 답변을 되살린다', async () => {
  const id = await answered();
  chat.regenerate(id);
  await tick();
  mockCalls.at(-1)!.delta('새');
  chat.stop();
  expect(db.listMessages(id).map((m) => m.content)).toEqual(['질문', '첫 답변']);
});

test('다시 받기가 실패하면 이전 답변을 되살리고 이유를 알린다', async () => {
  const id = await answered();
  chat.regenerate(id);
  await tick();
  mockCalls.at(-1)!.delta('새');
  mockCalls.at(-1)!.fail('서버 오류');
  await tick();
  expect(last(id)).toMatchObject({ content: '첫 답변', status: 'done', error: '서버 오류' });
});

test('빈 오류 답변을 다시 시도하면 새 결과로 바뀐다', async () => {
  const { id, call } = await ask();
  call.fail('첫 오류');
  await tick();
  chat.regenerate(id);
  await tick();
  mockCalls.at(-1)!.fail('둘째 오류');
  await tick();
  expect(db.listMessages(id)).toHaveLength(2);
  expect(last(id)).toMatchObject({ status: 'error', error: '둘째 오류' });
});

test('앱이 꺼진 뒤 다시 켜면 받던 답변은 중단으로, 다시 받던 답변은 이전 것으로 돌린다', async () => {
  const id = await answered();
  const old = last(id);
  db.addMessage(id, { role: 'assistant', content: '새 반쪽', status: 'streaming', replaces: old.id });
  const other = db.createConversation('둘째', 'm');
  db.addMessage(other, { role: 'user', content: '질문' });
  db.addMessage(other, { role: 'assistant', content: '반쪽', status: 'streaming' });
  db.recover();
  expect(db.listMessages(id).map((m) => m.content)).toEqual(['질문', '첫 답변']);
  expect(last(other)).toMatchObject({ content: '반쪽', status: 'stopped' });
});

test('모델 목록에서 사진을 못 읽는다고 한 모델에는 사진을 빼고 보낸다', async () => {
  db.setSetting('models', JSON.stringify([{ id: 'text-only', image: false }]));
  chat.send(null, 'text-only', '이건?', ['data:x']);
  await tick();
  expect(mockCalls.at(-1)!.body.messages[0].content).toBe('이건?');
  chat.stop();
  chat.send(null, 'unknown', '', ['data:x']);
  await tick();
  expect(mockCalls.at(-1)!.body.messages[0].content).toHaveLength(1);
  expect(db.listConversations()[0]!.title).toBe('이미지');
});

test('다음 조각이 오지 않아도 받은 글을 저장하고 화면에 알린다', async () => {
  const { id, call } = await ask();
  call.delta('첫');
  call.delta(' 조각');
  const shown = jest.fn();
  const off = chat.subscribe(shown);
  await new Promise((r) => setTimeout(r, 1100));
  off();
  expect(last(id)).toMatchObject({ content: '첫 조각', status: 'streaming' });
  expect(shown).toHaveBeenCalled();
});

test('끊긴 답변을 다시 받다 중지해도 끊겼다는 표시가 남는다', async () => {
  const { id, call } = await ask();
  call.delta('반쪽');
  call.fail('연결이 끊겼습니다');
  await tick();
  chat.regenerate(id);
  await tick();
  chat.stop();
  expect(last(id)).toMatchObject({ content: '반쪽', status: 'error', error: '연결이 끊겼습니다' });
});

test('이전 답변을 지우지 못하면 교체 전체를 되돌린다', async () => {
  const id = await answered();
  const n = db.addMessage(id, { role: 'assistant', content: '새 답변', status: 'streaming', replaces: last(id).id });
  const next = db.listMessages(id).find((m) => m.id === n)!;
  mockDb.exec("CREATE TRIGGER t BEFORE DELETE ON messages BEGIN SELECT RAISE(ABORT, 'full'); END");
  expect(() => db.settle({ ...next, status: 'done' })).toThrow();
  mockDb.exec('DROP TRIGGER t');
  expect(db.listMessages(id)).toHaveLength(2);
});

test('저장에 실패해도 멈추지 않고 알리며 다시 보낼 수 있다', async () => {
  const { id, call } = await ask();
  call.delta('답');
  mockDb.exec("CREATE TRIGGER t BEFORE UPDATE ON messages BEGIN SELECT RAISE(ABORT, 'full'); END");
  call.end();
  await tick();
  mockDb.exec('DROP TRIGGER t');
  expect(chat.getSnapshot()).toMatchObject({ live: null, problem: expect.stringContaining('저장') });
  expect(chat.send(id, 'm', '다시', [])).toBe(id);
  expect(chat.getSnapshot().problem).toBe('');
});

test('답변 자리를 만들지 못해도 다음 보내기가 막히지 않는다', async () => {
  mockDb.exec("CREATE TRIGGER t BEFORE INSERT ON messages WHEN NEW.role = 'assistant' BEGIN SELECT RAISE(ABORT, 'full'); END");
  const id = chat.send(null, 'm', '질문', [])!;
  await tick();
  mockDb.exec('DROP TRIGGER t');
  expect(chat.getSnapshot().problem).toContain('저장');
  expect(chat.send(id, 'm', '다시', [])).toBe(id);
});
