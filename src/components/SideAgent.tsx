'use client';

import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Sparkles, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface SideAgentProps {
  selectedText: string;
  messageContent: string;
  position: { x: number; y: number };
  onClose: () => void;
  onAddAnswer: (question: string, answer: string) => void;
}

export default function SideAgent({ selectedText, messageContent, position, onClose, onAddAnswer }: SideAgentProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Adjust position if popup goes offscreen
  useEffect(() => {
    if (popupRef.current) {
      const rect = popupRef.current.getBoundingClientRect();
      const popup = popupRef.current;
      if (rect.right > window.innerWidth - 20) {
        popup.style.left = `${window.innerWidth - rect.width - 20}px`;
      }
      if (rect.bottom > window.innerHeight - 20) {
        popup.style.top = `${window.innerHeight - rect.height - 20}px`;
      }
    }
  }, [answer]);

  // Close on Escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleAsk = async () => {
    if (!question.trim() || isLoading) return;
    setIsLoading(true);
    setAnswer('');

    try {
      const res = await fetch('/api/side-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedText,
          question: question.trim(),
          messageContext: messageContent,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        setAnswer(err.error || 'Failed to get answer.');
        setIsLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let fullAnswer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        fullAnswer += text;
        setAnswer(fullAnswer);
      }
    } catch {
      setAnswer('Failed to connect. Please check your API key.');
    }
    setIsLoading(false);
  };

  const handleAddToMessage = () => {
    if (answer) {
      onAddAnswer(question, answer);
      onClose();
    }
  };

  return (
    <div
      ref={popupRef}
      className="side-agent-popup"
      style={{ left: position.x, top: position.y }}
    >
      <div className="side-agent-header">
        <div className="side-agent-title">
          <Sparkles size={14} />
          Side Agent
        </div>
        <button className="side-agent-close" onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <div className="side-agent-selected-text">
        &ldquo;{selectedText.length > 150 ? selectedText.slice(0, 150) + '...' : selectedText}&rdquo;
      </div>

      <div className="side-agent-input-row">
        <input
          ref={inputRef}
          className="side-agent-input"
          placeholder="Ask a follow-up question..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
        />
        <button
          className="side-agent-send"
          onClick={handleAsk}
          disabled={!question.trim() || isLoading}
        >
          {isLoading ? <Loader2 size={14} className="spinning" /> : <Send size={14} />}
        </button>
      </div>

      {answer && (
        <>
          <div className="side-agent-answer">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {answer}
            </ReactMarkdown>
          </div>
          <button className="side-agent-add-btn" onClick={handleAddToMessage}>
            <span>+</span> Add answer to message
          </button>
        </>
      )}
    </div>
  );
}
