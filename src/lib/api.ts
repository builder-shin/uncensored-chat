import { fetch } from 'expo/fetch';
import type { Model } from './types';

// 시험 빌드만 가짜 서버 주소를 쓴다. release에는 이 환경 변수를 넣지 않는다.
const BASE = process.env.EXPO_PUBLIC_TEST_API || 'https://api.openuncensored.com/v1';

export class ApiError extends Error {
  constructor(message: string, readonly status = 0) {
    super(message);
  }
}

function describe(status: number, serverMessage: string) {
  switch (status) {
    case 401: return 'API 키가 맞지 않습니다. 설정에서 키를 확인해 주세요.';
    case 402: return '잔액이 부족합니다. openuncensored.com에서 충전해 주세요.';
    case 404: return '이 모델을 찾을 수 없습니다. 다른 모델을 골라 주세요.';
    case 429: return '요청이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.';
    case 502:
    case 503: return '서버에 문제가 있습니다. 잠시 후 다시 시도하거나 다른 모델을 골라 주세요.';
    default: return serverMessage || `요청에 실패했습니다. (HTTP ${status})`;
  }
}

async function request(path: string, key: string | null, init: { method?: string; body?: string; signal?: AbortSignal } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(key && { Authorization: `Bearer ${key}` }) },
    });
  } catch {
    throw new ApiError('서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.');
  }
  if (!res.ok) {
    let message = '';
    try {
      message = String(JSON.parse(await res.text()).error?.message ?? '');
    } catch {}
    throw new ApiError(describe(res.status, key ? message.replaceAll(key, '***') : message), res.status);
  }
  return res;
}

export async function fetchModels(): Promise<Model[]> {
  const { data } = await (await request('/models', null)).json();
  return data
    .filter((m: any) => m.available)
    .map((m: any) => ({
      id: m.id,
      image: !!m.input_modalities?.includes('image'),
      promptPerMillion: Number(m.pricing?.prompt) * 1e6,
      completionPerMillion: Number(m.pricing?.completion) * 1e6,
    }));
}

export async function fetchBalance(key: string): Promise<number> {
  return Number((await (await request('/credits', key)).json()).data.remaining_usd);
}

export async function streamChat(
  body: object,
  key: string,
  signal: AbortSignal,
  onDelta: (delta: { content: string; reasoning: string }) => void,
): Promise<void> {
  const res = await request('/chat/completions', key, { method: 'POST', body: JSON.stringify(body), signal });
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? '\n' : decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        const event = JSON.parse(data);
        if (event.error) throw new ApiError(`답변이 도중에 끊겼습니다. ${String(event.error.message ?? '').replaceAll(key, '***')}`);
        const delta = event.choices?.[0]?.delta;
        // 생각 과정의 필드 이름은 공식 문서에 없어 널리 쓰는 두 이름을 모두 읽는다.
        if (delta) onDelta({ content: delta.content ?? '', reasoning: delta.reasoning_content ?? delta.reasoning ?? '' });
      }
      if (done) break;
    }
  } catch (e) {
    throw e instanceof ApiError ? e : new ApiError('연결이 끊겨 답변을 끝까지 받지 못했습니다.');
  } finally {
    reader.cancel().catch(() => {});
  }
  throw new ApiError('연결이 끊겨 답변을 끝까지 받지 못했습니다.');
}
