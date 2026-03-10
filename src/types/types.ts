export interface MediaAttachment {
  id: string;
  type: 'image' | 'video' | 'pdf' | 'file';
  name: string;
  url: string;         // object URL for preview
  base64?: string;     // base64 data for API
  mimeType: string;
  size: number;
}

export interface InlineAnswer {
  id: string;
  selectedText?: string;
  question: string;
  answer: string;
  lineIndex: number;   // which paragraph/line this Q&A is attached to
  isExpanded: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  media?: MediaAttachment[];
  inlineAnswers?: InlineAnswer[];
  timestamp: number;
  model?: string;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  groupId: string;
  createdAt: number;
  updatedAt: number;
}

export interface ChatGroup {
  id: string;
  name: string;
  color: string;
  chatIds: string[];
  createdAt: number;
}

export type AIModel = 'gemini' | 'ollama';

export interface PromptTemplate {
  id: string;
  title: string;
  content: string;
}

export interface ChatState {
  chats: Chat[];
  groups: ChatGroup[];
  activeChatId: string | null;
  activeGroupId: string | null;
  selectedModel: AIModel;
  templates: PromptTemplate[];
}
