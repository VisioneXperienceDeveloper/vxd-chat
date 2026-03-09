'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Send, Paperclip, Image, FileText, Square, X, Film } from 'lucide-react';
import { MediaAttachment } from '@/types/types';

interface ChatInputProps {
  onSend: (content: string, media: MediaAttachment[]) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled: boolean;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export default function ChatInput({ onSend, onStop, isStreaming, disabled }: ChatInputProps) {
  const [content, setContent] = useState('');
  const [media, setMedia] = useState<MediaAttachment[]>([]);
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
      case 'image': return <Image size={14} />;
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

        <div className="chat-input-row">
          <div className="chat-input-actions">
            <button
              className="input-action-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Attach file"
            >
              <Paperclip size={20} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.doc,.docx,.txt,.md"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </div>

          <textarea
            ref={textareaRef}
            className="chat-textarea"
            placeholder="Message Advanced AI Chat..."
            value={content}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            rows={1}
          />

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
              <Send size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
