import type { Message } from './types';

export function buildRequest(o: { model: string; system: string; messages: Message[]; image: boolean }) {
  const system = o.system.trim();
  return {
    model: o.model,
    stream: true,
    routing: { allow_fallbacks: false },
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...o.messages
        .filter((m) => m.content || m.images.length)
        .map((m) => ({
          role: m.role,
          content:
            m.images.length && o.image
              ? [
                  ...(m.content ? [{ type: 'text', text: m.content }] : []),
                  ...m.images.map((url) => ({ type: 'image_url', image_url: { url } })),
                ]
              : m.content || '(사진)',
        })),
    ],
  };
}
