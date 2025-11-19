export interface MessageSource {
  url: string;
  title: string;
  snippet?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  sources?: MessageSource[];
}

export interface Conversation {
  id: number;
  title: string;
  createdAt: Date;
}
