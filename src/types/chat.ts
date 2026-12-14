export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  isStreaming?: boolean;
  isError?: boolean;
}

export interface SuggestionItem {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  category: 'code' | 'explain' | 'creative' | 'summary';
}
