'use client';

import { useState, useCallback, useRef } from 'react';
import Sidebar from '@/components/Sidebar';
import ChatArea from '@/components/ChatArea';
import SettingsModal from '@/components/SettingsModal';
import { useChatStore } from '@/hooks/useChatStore';
import { MediaAttachment, InlineAnswer } from '@/types/types';

export default function Home() {
  const {
    state, activeChat, activeGroup,
    createGroup, renameGroup, deleteGroup,
    createChat, renameChat, deleteChat,
    setActiveChat, setActiveGroup,
    addMessage, updateMessage,
    addInlineAnswer, toggleInlineAnswer, deleteInlineAnswer,
    setSelectedModel, getGroupContext,
    addTemplate, updateTemplate, deleteTemplate,
  } = useChatStore();

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleSendMessage = useCallback(async (content: string, media: MediaAttachment[]) => {
    let chatId = state.activeChatId;

    // Create new chat if none active
    if (!chatId) {
      const newChat = createChat();
      chatId = newChat.id;
    }

    // Add user message
    addMessage(chatId, {
      role: 'user',
      content,
      media: media.length > 0 ? media : undefined,
    });

    // Start streaming
    setIsStreaming(true);
    setStreamingMessageId(null);
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // Create placeholder assistant message
    const assistantMsg = addMessage(chatId, {
      role: 'assistant',
      content: '',
      model: state.selectedModel,
    });
    setStreamingMessageId(assistantMsg.id);

    try {
      // Build clean messages for API (only role + content + media)
      // Read latest state from the store to avoid stale closure issues
      const allChats = state.chats;
      const currentChat = allChats.find(c => c.id === chatId);
      const existingMessages = currentChat?.messages || [];

      // Build messages list: existing + the new user message
      const apiMessages = [
        ...existingMessages.filter(m => m.role === 'user' || m.role === 'assistant').map(m => ({
          role: m.role,
          content: m.content,
          media: m.media,
        })),
        { role: 'user' as const, content, media },
      ];

      // Get group context
      const groupId = currentChat?.groupId || state.activeGroupId;
      const groupContext = groupId ? getGroupContext(groupId, chatId!) : [];

      const apiUrl = state.selectedModel === 'gemini' ? '/api/chat' : '/api/chat/ollama';
      const body = state.selectedModel === 'gemini'
        ? { messages: apiMessages, groupContext }
        : { messages: apiMessages, model: 'llama3.2' };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: abortController.signal,
      });

      if (!response.ok) {
        let errorMsg = 'Failed to get response';
        try {
          const errorData = await response.json();
          errorMsg = errorData.error || errorMsg;
        } catch {}
        updateMessage(chatId!, assistantMsg.id, {
          content: `❌ Error: ${errorMsg}`,
        });
        setIsStreaming(false);
        setStreamingMessageId(null);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        fullContent += text;
        updateMessage(chatId!, assistantMsg.id, { content: fullContent });
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name !== 'AbortError') {
        updateMessage(chatId!, assistantMsg.id, {
          content: `❌ Error: 연결 실패. 설정을 확인해주세요.`,
        });
      }
    }

    setIsStreaming(false);
    setStreamingMessageId(null);
    abortControllerRef.current = null;
  }, [state, createChat, addMessage, updateMessage, getGroupContext]);

  const handleStopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStreamingMessageId(null);
  }, []);

  const handleNewChat = useCallback(() => {
    createChat();
  }, [createChat]);

  const handleSuggestionClick = useCallback((text: string) => {
    handleSendMessage(text, []);
  }, [handleSendMessage]);

  const handleAddInlineAnswer = useCallback((messageId: string, answer: Omit<InlineAnswer, 'id'>) => {
    if (state.activeChatId) {
      addInlineAnswer(state.activeChatId, messageId, answer);
    }
  }, [state.activeChatId, addInlineAnswer]);

  const handleToggleInlineAnswer = useCallback((messageId: string, answerId: string) => {
    if (state.activeChatId) {
      toggleInlineAnswer(state.activeChatId, messageId, answerId);
    }
  }, [state.activeChatId, toggleInlineAnswer]);

  const handleDeleteInlineAnswer = useCallback((messageId: string, answerId: string) => {
    if (state.activeChatId) {
      deleteInlineAnswer(state.activeChatId, messageId, answerId);
    }
  }, [state.activeChatId, deleteInlineAnswer]);

  return (
    <div className="app-container">
      <Sidebar
        groups={state.groups}
        allChats={state.chats}
        activeGroupId={state.activeGroupId}
        activeChatId={state.activeChatId}
        onCreateChat={handleNewChat}
        onCreateGroup={createGroup}
        onRenameGroup={renameGroup}
        onDeleteGroup={deleteGroup}
        onSelectChat={setActiveChat}
        onSelectGroup={setActiveGroup}
        onDeleteChat={deleteChat}
        onRenameChat={renameChat}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <ChatArea
        chat={activeChat}
        group={activeGroup}
        selectedModel={state.selectedModel}
        onSelectModel={setSelectedModel}
        onSendMessage={handleSendMessage}
        onAddInlineAnswer={handleAddInlineAnswer}
        onToggleInlineAnswer={handleToggleInlineAnswer}
        onDeleteInlineAnswer={handleDeleteInlineAnswer}
        isStreaming={isStreaming}
        streamingMessageId={streamingMessageId}
        onStopStreaming={handleStopStreaming}
        onNewChat={handleNewChat}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onSuggestionClick={handleSuggestionClick}
        templates={state.templates}
      />

      {isSettingsOpen && (
        <SettingsModal 
          onClose={() => setIsSettingsOpen(false)} 
          templates={state.templates}
          addTemplate={addTemplate}
          updateTemplate={updateTemplate}
          deleteTemplate={deleteTemplate}
        />
      )}
    </div>
  );
}
