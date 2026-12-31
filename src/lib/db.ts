import { openDatabaseSync } from 'expo-sqlite';
import type { Conversation, Message } from './types';

const db = openDatabaseSync('chat.db');
db.execSync(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, model TEXT NOT NULL, updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY,
    conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    reasoning TEXT NOT NULL DEFAULT '',
    images TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'done',
    error TEXT NOT NULL DEFAULT '',
    replaces INTEGER
  );
  CREATE INDEX IF NOT EXISTS messages_by_conversation ON messages(conversation_id);
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);

export const listConversations = () =>
  db.getAllSync<Conversation>('SELECT id, title, model FROM conversations ORDER BY updated_at DESC, id DESC');

export const getConversation = (id: number) =>
  db.getFirstSync<Conversation>('SELECT id, title, model FROM conversations WHERE id = ?', id);

export const createConversation = (title: string, model: string): number =>
  db.runSync('INSERT INTO conversations (title, model, updated_at) VALUES (?, ?, ?)', title, model, Date.now()).lastInsertRowId;

export const setModel = (id: number, model: string) =>
  void db.runSync('UPDATE conversations SET model = ? WHERE id = ?', model, id);

export const deleteConversation = (id: number) => void db.runSync('DELETE FROM conversations WHERE id = ?', id);

const parse = (row: any): Message => ({ ...row, images: JSON.parse(row.images) });

/** 다시 받는 중이면 이전 답변은 빼고 돌려준다. */
export const listMessages = (conversationId: number): Message[] =>
  db
    .getAllSync(
      `SELECT id, role, content, reasoning, images, status, error, replaces FROM messages
       WHERE conversation_id = ?1
         AND id NOT IN (SELECT replaces FROM messages WHERE conversation_id = ?1 AND replaces IS NOT NULL)
       ORDER BY id`,
      conversationId,
    )
    .map(parse);

export function addMessage(conversationId: number, m: Pick<Message, 'role'> & Partial<Message>): number {
  db.runSync('UPDATE conversations SET updated_at = ? WHERE id = ?', Date.now(), conversationId);
  return db.runSync(
    'INSERT INTO messages (conversation_id, role, content, images, status, replaces) VALUES (?, ?, ?, ?, ?, ?)',
    conversationId, m.role, m.content ?? '', JSON.stringify(m.images ?? []), m.status ?? 'done', m.replaces ?? null,
  ).lastInsertRowId;
}

export const updateMessage = (m: Message) =>
  void db.runSync(
    'UPDATE messages SET content = ?, reasoning = ?, status = ?, error = ?, replaces = ? WHERE id = ?',
    m.content, m.reasoning, m.status, m.error, m.replaces, m.id,
  );

const deleteMessage = (id: number) => db.runSync('DELETE FROM messages WHERE id = ?', id);

/** 끝난 답변을 저장한다. 다시 받기가 끝까지 가지 못했으면 내용이 있던 이전 답변을 되살린다. */
export const settle = (m: Message) =>
  db.withTransactionSync(() => {
    if (m.replaces) {
      const old = db.getFirstSync<{ content: string }>('SELECT content FROM messages WHERE id = ?', m.replaces);
      if (old?.content && m.status !== 'done') {
        // 이유가 없으면(중지) 이전 답변에 있던 오류 표시를 그대로 둔다.
        if (m.error) db.runSync('UPDATE messages SET error = ? WHERE id = ?', m.error, m.replaces);
        deleteMessage(m.id);
        return;
      }
    }
    updateMessage({ ...m, replaces: null });
    if (m.replaces) deleteMessage(m.replaces);
  });

/** 앱이 꺼져 마무리하지 못한 답변을 정리한다. */
export const recover = () =>
  db.getAllSync("SELECT * FROM messages WHERE status = 'streaming'").forEach((row) => settle({ ...parse(row), status: 'stopped' }));

export const getSetting = (key: string) =>
  db.getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key)?.value ?? '';

export const setSetting = (key: string, value: string) =>
  void db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
