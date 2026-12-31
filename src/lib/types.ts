export type Message = {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  reasoning: string;
  /** 줄인 사진의 data URL */
  images: string[];
  status: 'done' | 'streaming' | 'stopped' | 'error';
  error: string;
  /** 다시 받는 중이면 이전 답변의 id */
  replaces: number | null;
};

export type Conversation = { id: number; title: string; model: string };

export type Model = {
  id: string;
  image: boolean;
  promptPerMillion: number;
  completionPerMillion: number;
};
