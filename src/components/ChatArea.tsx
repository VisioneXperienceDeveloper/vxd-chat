'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, Sparkles, Code, Lightbulb, BookOpen, Menu } from 'lucide-react';
import { Chat, ChatGroup, Message, MediaAttachment, AIModel, InlineAnswer, PromptTemplate } from '@/types/types';
import ChatInput from './ChatInput';
import MessageBubble from './MessageBubble';

interface ChatAreaProps {
  chat: Chat | null;
  group: ChatGroup | null;
  selectedModel: AIModel;
  onSelectModel: (model: AIModel) => void;
  onSendMessage: (content: string, media: MediaAttachment[]) => void;
  onAddInlineAnswer: (messageId: string, answer: Omit<InlineAnswer, 'id'>) => void;
  onToggleInlineAnswer: (messageId: string, answerId: string) => void;
  onDeleteInlineAnswer: (messageId: string, answerId: string) => void;
  isStreaming: boolean;
  streamingMessageId: string | null;
  onStopStreaming: () => void;
  onNewChat: () => void;
  onToggleSidebar: () => void;
  onSuggestionClick: (text: string) => void;
  templates: PromptTemplate[];
}

const SUGGESTIONS = [
  { icon: <Sparkles size={18} />, text: 'Explain quantum computing in simple terms' },
  { icon: <Code size={18} />, text: 'Write a Python function to sort a list' },
  { icon: <Lightbulb size={18} />, text: 'Give me creative ideas for a mobile app' },
  { icon: <BookOpen size={18} />, text: 'Summarize the key concepts of machine learning' },
];

export default function ChatArea({
  chat, group, selectedModel, onSelectModel,
  onSendMessage, onAddInlineAnswer, onToggleInlineAnswer, onDeleteInlineAnswer,
  isStreaming, streamingMessageId, onStopStreaming,
  onNewChat, onToggleSidebar, onSuggestionClick, templates,
}: ChatAreaProps) {
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const modelDropdownRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat?.messages, isStreaming]);

  // Close model dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target as Node)) {
        setShowModelDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleSend = useCallback((content: string, media: MediaAttachment[]) => {
    onSendMessage(content, media);
  }, [onSendMessage]);

  return (
    <div className="chat-area">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-left">
          <button className="menu-toggle" onClick={onToggleSidebar}>
            <Menu size={20} />
          </button>
          
          <div ref={modelDropdownRef} style={{ position: 'relative' }}>
            <button
              className="model-selector"
              onClick={() => setShowModelDropdown(!showModelDropdown)}
            >
              <span className="model-selector-dot" style={{
                background: selectedModel === 'gemini' ? '#10b981' : '#f59e0b'
              }} />
              {selectedModel === 'gemini' ? 'Gemini' : 'Ollama (Local)'}
              <ChevronDown size={14} />
            </button>

            {showModelDropdown && (
              <div className="model-dropdown">
                <button
                  className={`model-option ${selectedModel === 'gemini' ? 'active' : ''}`}
                  onClick={() => { onSelectModel('gemini'); setShowModelDropdown(false); }}
                >
                  <span className="model-selector-dot" style={{ background: '#10b981' }} />
                  Gemini 2.0 Flash
                </button>
                <button
                  className={`model-option ${selectedModel === 'ollama' ? 'active' : ''}`}
                  onClick={() => { onSelectModel('ollama'); setShowModelDropdown(false); }}
                >
                  <span className="model-selector-dot" style={{ background: '#f59e0b' }} />
                  Ollama (Local)
                </button>
              </div>
            )}
          </div>
        </div>

        {group && (
          <div className="chat-header-group-badge">
            <span className="group-color-dot" style={{ background: group.color }} />
            {group.name}
          </div>
        )}
      </div>

      {/* Messages */}
      {chat && chat.messages.length > 0 ? (
        <div className="messages-container">
          <div className="messages-list">
            {chat.messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isStreaming={isStreaming && msg.id === streamingMessageId}
                onAddInlineAnswer={(answer) => onAddInlineAnswer(msg.id, answer)}
                onToggleInlineAnswer={(answerId) => onToggleInlineAnswer(msg.id, answerId)}
                onDeleteInlineAnswer={(answerId) => onDeleteInlineAnswer(msg.id, answerId)}
              />
            ))}

            {isStreaming && !streamingMessageId && (
              <div className="message">
                <div className="message-avatar assistant">
                  <Sparkles size={16} />
                </div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      ) : (
        <div className="messages-container">
          <div className="welcome-screen">
            <div className="welcome-logo">✦</div>
            <h1 className="welcome-title">Advanced AI Chat</h1>
            <p className="welcome-subtitle">
              Powered by Gemini & Open-Source AI. Ask anything, attach files,
              and use the side agent for follow-up questions.
            </p>
            <div className="welcome-suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  className="suggestion-card"
                  onClick={() => onSuggestionClick(s.text)}
                >
                  <div className="suggestion-card-icon">{s.icon}</div>
                  {s.text}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        onStop={onStopStreaming}
        isStreaming={isStreaming}
        disabled={false}
        templates={templates}
      />
    </div>
  );
}
