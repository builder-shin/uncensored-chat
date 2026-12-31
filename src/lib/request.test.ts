import { buildRequest } from './request';
import type { Message } from './types';

const msg = (m: Partial<Message>): Message => ({
  id: 1, role: 'user', content: '', reasoning: '', images: [], status: 'done', error: '', replaces: null, ...m,
});
const base = { model: 'm', system: '', image: true };

test('시스템 프롬프트는 맨 앞에 넣고, 비어 있으면 뺀다', () => {
  const messages = [msg({ content: '질문' })];
  expect(buildRequest({ ...base, system: ' 한국어로 ', messages })).toEqual({
    model: 'm',
    stream: true,
    routing: { allow_fallbacks: false },
    messages: [{ role: 'system', content: '한국어로' }, { role: 'user', content: '질문' }],
  });
  expect(buildRequest({ ...base, system: '  ', messages }).messages).toHaveLength(1);
});

test('사진은 data URL로 보낸다', () => {
  const { messages } = buildRequest({ ...base, messages: [msg({ content: '이건?', images: ['data:image/jpeg;base64,AA'] })] });
  expect(messages[0]!.content).toEqual([
    { type: 'text', text: '이건?' },
    { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AA' } },
  ]);
});

test('사진을 못 읽는 모델이면 사진을 빼고, 사진만 있던 메시지는 자리만 남긴다', () => {
  const { messages } = buildRequest({
    ...base, image: false,
    messages: [msg({ content: '이건?', images: ['data:x'] }), msg({ images: ['data:x'] })],
  });
  expect(messages.map((m) => m.content)).toEqual(['이건?', '(사진)']);
});

test('빈 답변과 생각 과정은 보내지 않고, 중단된 답변은 보낸다', () => {
  const { messages } = buildRequest({
    ...base,
    messages: [
      msg({ content: '1' }),
      msg({ role: 'assistant', status: 'error' }),
      msg({ content: '2' }),
      msg({ role: 'assistant', content: '반쪽', reasoning: '비밀 생각', status: 'stopped' }),
      msg({ content: '3' }),
    ],
  });
  expect(messages.map((m) => m.content)).toEqual(['1', '2', '반쪽', '3']);
});
