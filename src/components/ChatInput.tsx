'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Send, Image as ImageIcon, FileText, Square, X, Film, LayoutTemplate, Plus } from 'lucide-react';
import { MediaAttachment, PromptTemplate } from '@/types/types';

interface ChatInputProps {
  onSend: (content: string, media: MediaAttachment[]) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled: boolean;
  templates: PromptTemplate[];
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export default function ChatInput({ onSend, onStop, isStreaming, disabled, templates }: ChatInputProps) {
  const [content, setContent] = useState('');
  const [media, setMedia] = useState<MediaAttachment[]>([]);
  const [isTemplatePickerOpen, setIsTemplatePickerOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(() => {
    if ((!content.trim() && media.length === 0) || disabled) return;
    onSend(content.trim(), media);
    setContent('');
    setMedia([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [content, media, disabled, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    // Auto-resize
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  };

  const handleSelectTemplate = (template: PromptTemplate) => {
    const newContent = content.trim() ? content + '\n\n' + template.content : template.content;
    setContent(newContent);
    setIsTemplatePickerOpen(false);
    
    // Focus and auto-resize
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
      }
    }, 0);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
      const mediaItem: MediaAttachment = {
        id: generateId(),
        type: file.type.startsWith('image/') ? 'image'
            : file.type.startsWith('video/') ? 'video'
            : file.type === 'application/pdf' ? 'pdf'
            : 'file',
        name: file.name,
        url: URL.createObjectURL(file),
        mimeType: file.type,
        size: file.size,
      };

      // Read base64
      const reader = new FileReader();
      reader.onload = () => {
        mediaItem.base64 = reader.result as string;
        setMedia(prev => [...prev, mediaItem]);
      };
      reader.readAsDataURL(file);
    }

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeMedia = (id: string) => {
    setMedia(prev => {
      const item = prev.find(m => m.id === id);
      if (item?.url) URL.revokeObjectURL(item.url);
      return prev.filter(m => m.id !== id);
    });
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'image': return <ImageIcon size={14} />;
      case 'video': return <Film size={14} />;
      case 'pdf': return <FileText size={14} />;
      default: return <FileText size={14} />;
    }
  };

  return (
    <div className="chat-input-container">
      <div className="chat-input-wrapper">
        {/* Media Preview */}
        {media.length > 0 && (
          <div className="media-preview-bar">
            {media.map(item => (
              <div key={item.id} className="media-preview-item">
                {item.type === 'image' && item.url ? (
                  <img src={item.url} alt={item.name} className="media-preview-thumb" />
                ) : (
                  getFileIcon(item.type)
                )}
                <span style={{ maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </span>
                <button className="media-preview-remove" onClick={() => removeMedia(item.id)}>
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="chat-input-content">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            placeholder="Ask anything..."
            value={content}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            rows={1}
          />
        </div>

        <div className="chat-input-bottom-row">
          <div className="chat-input-actions-left">
            <button
              className="input-action-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach file"
            >
              <Plus size={20} />
            </button>
            <div style={{ position: 'relative' }}>
              <button
                className="input-action-btn tools-btn"
                onClick={() => setIsTemplatePickerOpen(!isTemplatePickerOpen)}
                title="Insert Template"
              >
                <LayoutTemplate size={18} />
                <span>Tools</span>
              </button>
              
              {isTemplatePickerOpen && (
                <>
                  <div className="template-picker-popover" onClick={e => e.stopPropagation()}>
                    {templates.length === 0 ? (
                      <div style={{ padding: '8px 12px', fontSize: 13, color: 'var(--text-tertiary)' }}>
                        No templates found.<br/>Add one in Settings.
                      </div>
                    ) : (
                      templates.map(t => (
                        <button 
                          key={t.id} 
                          className="template-picker-item"
                          onClick={() => handleSelectTemplate(t)}
                        >
                          <span className="template-picker-title">{t.title}</span>
                          <span className="template-picker-preview">
                            {t.content.slice(0, 40) + (t.content.length > 40 ? '...' : '')}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.doc,.docx,.txt,.md"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </div>

          <div className="chat-input-actions-right">
            <span className="model-indicator">Pro <span>v</span></span>
            {isStreaming ? (
              <button className="send-btn stop-btn" onClick={onStop} title="Stop generating">
                <Square size={16} fill="white" />
              </button>
            ) : (
              <button
                className="send-btn"
                onClick={handleSubmit}
                disabled={!content.trim() && media.length === 0}
                title="Send message"
              >
                <Send size={18} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
