import { startKeepAlive, stopKeepAlive } from '../../modules/keep-alive';
import { ApiError, fetchModels, streamChat } from './api';
import * as db from './db';
import { loadKey } from './key';
import { buildRequest } from './request';
import type { Message, Model } from './types';

const DEFAULT_MODEL = 'deepseek-v4.1-flash-1214-uncensored';

export const SAVE_FAILED = '휴대폰에 저장하지 못했습니다. 저장 공간을 확인해 주세요.';

type Snapshot = {
  live: Message | null;
  conversationId: number | null;
  /** 저장된 메시지 목록이 바뀔 때마다 는다 */
  revision: number;
  problem: string;
};

let snapshot: Snapshot = { live: null, conversationId: null, revision: 0, problem: '' };
let controller: AbortController | null = null;
let savedAt = 0;
let notifiedAt = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export const getSnapshot = () => snapshot;
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function publish(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

export const cachedModels = (): Model[] => JSON.parse(db.getSetting('models') || '[]');
export const refreshModels = async () => db.setSetting('models', JSON.stringify(await fetchModels()));
export const defaultModel = () => db.getSetting('model') || DEFAULT_MODEL;
/** 목록에 없는 모델은 막지 않고 서버의 판단에 맡긴다. */
export const readsImages = (model: string) => cachedModels().find((m) => m.id === model)?.image ?? true;

/** 답변을 받는 중이면 보내지 않고 null을 돌려준다. */
export function send(conversationId: number | null, model: string, text: string, images: string[]): number | null {
  if (controller) return null;
  const id = conversationId ?? db.createConversation(text.trim().split('\n')[0]!.slice(0, 40) || '이미지', model);
  db.addMessage(id, { role: 'user', content: text.trim(), images });
  void answer(id, null);
  return id;
}

export function regenerate(conversationId: number) {
  if (controller) return;
  const last = db.listMessages(conversationId).at(-1);
  if (last) void answer(conversationId, last.role === 'assistant' ? last.id : null);
}

export function stop() {
  finish('stopped');
}

export function removeConversation(id: number) {
  if (snapshot.conversationId === id) stop();
  db.deleteConversation(id);
}

function finish(status: Message['status'], error = '') {
  if (!controller) return;
  controller.abort();
  controller = null;
  clearTimeout(timer);
  timer = undefined;
  stopKeepAlive();
  const { live } = snapshot;
  let problem = live ? '' : SAVE_FAILED;
  try {
    if (live) db.settle(status === 'done' && !live.content ? { ...live, status: 'error', error: '모델이 빈 답변을 보냈습니다.' } : { ...live, status, error });
  } catch {
    problem = SAVE_FAILED;
  }
  publish({ live: null, conversationId: null, revision: snapshot.revision + 1, problem });
}

function save() {
  savedAt = Date.now();
  try {
    db.updateMessage(snapshot.live!);
  } catch {
    // 답변은 계속 받는다. 끝날 때 다시 저장하고, 그때도 안 되면 알린다.
  }
}

async function answer(conversationId: number, replaces: number | null) {
  const mine = (controller = new AbortController());
  publish({ problem: '' });
  try {
    const messages = db.listMessages(conversationId).filter((m) => m.id !== replaces);
    const { model } = db.getConversation(conversationId)!;
    const id = db.addMessage(conversationId, { role: 'assistant', status: 'streaming', replaces });
    const live: Message = { id, role: 'assistant', content: '', reasoning: '', images: [], status: 'streaming', error: '', replaces };
    publish({ live, conversationId, revision: snapshot.revision + 1 });
    startKeepAlive();
    savedAt = Date.now();
    const key = await loadKey();
    if (!key) throw new ApiError('설정에서 API 키를 먼저 저장해 주세요.');
    if (controller !== mine) return;
    const body = buildRequest({ model, system: db.getSetting('system'), messages, image: readsImages(model) });
    await streamChat(body, key, mine.signal, (delta) => {
      if (controller !== mine) return;
      const now = Date.now();
      const next = { ...snapshot.live!, content: snapshot.live!.content + delta.content, reasoning: snapshot.live!.reasoning + delta.reasoning };
      snapshot = { ...snapshot, live: next };
      if (now - savedAt > 1000) save();
      // 글자마다 다시 그리면 긴 답변에서 느려지므로 화면에는 0.1초마다 알린다.
      if (now - notifiedAt > 100) {
        notifiedAt = now;
        publish({});
      }
      // 다음 조각이 늦어도 마지막 글자까지 저장하고 보여 준다.
      timer ??= setTimeout(() => {
        timer = undefined;
        save();
        publish({});
      }, 1000);
    });
    if (controller === mine) finish('done');
  } catch (e) {
    if (controller === mine) finish('error', e instanceof ApiError ? e.message : '알 수 없는 오류로 답변을 받지 못했습니다.');
  }
}
