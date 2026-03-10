'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Chat, ChatGroup, ChatState, Message, AIModel, InlineAnswer, PromptTemplate } from '@/types/types';

const GROUP_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#ef4444'];

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function getEmptyState(): ChatState {
  return { 
    chats: [], 
    groups: [], 
    activeChatId: null, 
    activeGroupId: null, 
    selectedModel: 'gemini',
    templates: [
      {
        id: 'default-tcrei',
        title: 'TCREI Template',
        content: '[Task]\n\n[Context]\n\n[Reference]\n\n[Output]\n\n[Evaluate]',
      }
    ]
  };
}

function loadState(): ChatState {
  if (typeof window === 'undefined') {
    return getEmptyState();
  }
  try {
    const saved = localStorage.getItem('advanced-ai-chat-state');
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...getEmptyState(), ...parsed, templates: parsed.templates || getEmptyState().templates };
    }
  } catch {}
  return getEmptyState();
}

function saveState(state: ChatState) {
  if (typeof window === 'undefined') return;
  try {
    const lightState = {
      ...state,
      chats: state.chats.map(chat => ({
        ...chat,
        messages: chat.messages.map(msg => ({
          ...msg,
          media: msg.media?.map(m => ({ ...m, base64: undefined, url: '' }))
        }))
      }))
    };
    localStorage.setItem('advanced-ai-chat-state', JSON.stringify(lightState));
  } catch {}
}

export function useChatStore() {
  const [state, setState] = useState<ChatState>(getEmptyState);
  const [isHydrated, setIsHydrated] = useState(false);
  const stateRef = useRef(state);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadState());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (isHydrated) {
      stateRef.current = state;
      saveState(state);
    }
  }, [state, isHydrated]);

  // Groups
  const createGroup = useCallback((name: string, color?: string) => {
    const group: ChatGroup = {
      id: generateId(),
      name,
      color: color || GROUP_COLORS[Math.floor(Math.random() * GROUP_COLORS.length)],
      chatIds: [],
      createdAt: Date.now(),
    };
    setState(prev => ({ ...prev, groups: [...prev.groups, group], activeGroupId: group.id }));
    return group;
  }, []);

  const renameGroup = useCallback((groupId: string, newName: string) => {
    setState(prev => ({
      ...prev,
      groups: prev.groups.map(g =>
        g.id === groupId ? { ...g, name: newName } : g
      ),
    }));
  }, []);

  const deleteGroup = useCallback((groupId: string) => {
    setState(prev => ({
      ...prev,
      groups: prev.groups.filter(g => g.id !== groupId),
      chats: prev.chats.filter(c => c.groupId !== groupId),
      activeGroupId: prev.activeGroupId === groupId ? null : prev.activeGroupId,
      activeChatId: prev.chats.find(c => c.id === prev.activeChatId)?.groupId === groupId
        ? null
        : prev.activeChatId,
    }));
  }, []);

  // Chats
  const createChat = useCallback((groupId?: string) => {
    const targetGroupId = groupId || stateRef.current.activeGroupId;
    let finalGroupId = targetGroupId;

    let newState: Partial<ChatState> = {};

    // If no group exists, create a default one
    if (!finalGroupId) {
      const defaultGroup: ChatGroup = {
        id: generateId(),
        name: 'General',
        color: GROUP_COLORS[0],
        chatIds: [],
        createdAt: Date.now(),
      };
      finalGroupId = defaultGroup.id;
      newState = {
        groups: [...stateRef.current.groups, defaultGroup],
        activeGroupId: defaultGroup.id,
      };
    }

    const chat: Chat = {
      id: generateId(),
      title: 'New Chat',
      messages: [],
      groupId: finalGroupId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setState(prev => {
      const groups = newState.groups || prev.groups;
      return {
        ...prev,
        ...newState,
        chats: [...prev.chats, chat],
        groups: groups.map(g =>
          g.id === finalGroupId ? { ...g, chatIds: [...g.chatIds, chat.id] } : g
        ),
        activeChatId: chat.id,
        activeGroupId: finalGroupId!,
      };
    });

    return chat;
  }, []);

  const renameChat = useCallback((chatId: string, newTitle: string) => {
    setState(prev => ({
      ...prev,
      chats: prev.chats.map(c =>
        c.id === chatId ? { ...c, title: newTitle } : c
      ),
    }));
  }, []);

  const deleteChat = useCallback((chatId: string) => {
    setState(prev => ({
      ...prev,
      chats: prev.chats.filter(c => c.id !== chatId),
      groups: prev.groups.map(g => ({
        ...g,
        chatIds: g.chatIds.filter(id => id !== chatId),
      })),
      activeChatId: prev.activeChatId === chatId ? null : prev.activeChatId,
    }));
  }, []);

  const setActiveChat = useCallback((chatId: string) => {
    setState(prev => {
      const chat = prev.chats.find(c => c.id === chatId);
      return { ...prev, activeChatId: chatId, activeGroupId: chat?.groupId || prev.activeGroupId };
    });
  }, []);

  const setActiveGroup = useCallback((groupId: string | null) => {
    setState(prev => ({ ...prev, activeGroupId: groupId }));
  }, []);

  // Messages
  const addMessage = useCallback((chatId: string, message: Omit<Message, 'id' | 'timestamp'>) => {
    const newMsg: Message = {
      ...message,
      id: generateId(),
      timestamp: Date.now(),
    };
    setState(prev => ({
      ...prev,
      chats: prev.chats.map(c => {
        if (c.id !== chatId) return c;
        const updatedMessages = [...c.messages, newMsg];
        const title = c.messages.length === 0 && message.role === 'user'
          ? message.content.slice(0, 40) + (message.content.length > 40 ? '...' : '')
          : c.title;
        return { ...c, messages: updatedMessages, title, updatedAt: Date.now() };
      }),
    }));
    return newMsg;
  }, []);

  const updateMessage = useCallback((chatId: string, messageId: string, updates: Partial<Message>) => {
    setState(prev => ({
      ...prev,
      chats: prev.chats.map(c => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          messages: c.messages.map(m =>
            m.id === messageId ? { ...m, ...updates } : m
          ),
          updatedAt: Date.now(),
        };
      }),
    }));
  }, []);

  // Inline Answers
  const addInlineAnswer = useCallback((chatId: string, messageId: string, answer: Omit<InlineAnswer, 'id'>) => {
    const newAnswer: InlineAnswer = { ...answer, id: generateId() };
    setState(prev => ({
      ...prev,
      chats: prev.chats.map(c => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          messages: c.messages.map(m => {
            if (m.id !== messageId) return m;
            return { ...m, inlineAnswers: [...(m.inlineAnswers || []), newAnswer] };
          }),
        };
      }),
    }));
    return newAnswer;
  }, []);

  const toggleInlineAnswer = useCallback((chatId: string, messageId: string, answerId: string) => {
    setState(prev => ({
      ...prev,
      chats: prev.chats.map(c => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          messages: c.messages.map(m => {
            if (m.id !== messageId) return m;
            return {
              ...m,
              inlineAnswers: m.inlineAnswers?.map(a =>
                a.id === answerId ? { ...a, isExpanded: !a.isExpanded } : a
              ),
            };
          }),
        };
      }),
    }));
  }, []);

  const deleteInlineAnswer = useCallback((chatId: string, messageId: string, answerId: string) => {
    setState(prev => ({
      ...prev,
      chats: prev.chats.map(c => {
        if (c.id !== chatId) return c;
        return {
          ...c,
          messages: c.messages.map(m => {
            if (m.id !== messageId) return m;
            return {
              ...m,
              inlineAnswers: m.inlineAnswers?.filter(a => a.id !== answerId),
            };
          }),
        };
      }),
    }));
  }, []);

  // Model
  const setSelectedModel = useCallback((model: AIModel) => {
    setState(prev => ({ ...prev, selectedModel: model }));
  }, []);

  // Get context messages for a group (for shared context)
  const getGroupContext = useCallback((groupId: string, currentChatId: string) => {
    return stateRef.current.chats
      .filter(c => c.groupId === groupId && c.id !== currentChatId)
      .flatMap(c => c.messages)
      .slice(-20);
  }, []);

  // Templates
  const addTemplate = useCallback((title: string, content: string) => {
    setState(prev => ({
      ...prev,
      templates: [...prev.templates, { id: generateId(), title, content }]
    }));
  }, []);

  const updateTemplate = useCallback((id: string, updates: Partial<PromptTemplate>) => {
    setState(prev => ({
      ...prev,
      templates: prev.templates.map(t => t.id === id ? { ...t, ...updates } : t)
    }));
  }, []);

  const deleteTemplate = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      templates: prev.templates.filter(t => t.id !== id)
    }));
  }, []);

  const activeChat = state.chats.find(c => c.id === state.activeChatId) || null;
  const activeGroup = state.groups.find(g => g.id === state.activeGroupId) || null;
  const filteredChats = state.activeGroupId
    ? state.chats.filter(c => c.groupId === state.activeGroupId)
    : state.chats;

  return {
    state,
    activeChat,
    activeGroup,
    filteredChats,
    createGroup,
    renameGroup,
    deleteGroup,
    createChat,
    renameChat,
    deleteChat,
    setActiveChat,
    setActiveGroup,
    addMessage,
    updateMessage,
    addInlineAnswer,
    toggleInlineAnswer,
    deleteInlineAnswer,
    setSelectedModel,
    getGroupContext,
    addTemplate,
    updateTemplate,
    deleteTemplate,
  };
}
