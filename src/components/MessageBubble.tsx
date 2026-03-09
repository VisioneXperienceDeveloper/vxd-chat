'use client';

import React, { useState, useCallback, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import { Copy, Check, User, Sparkles, Plus, Minus, X, MessageSquare } from 'lucide-react';
import { Message, InlineAnswer } from '@/types/types';
import SideAgent from './SideAgent';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  onAddInlineAnswer: (answer: Omit<InlineAnswer, 'id'>) => void;
  onToggleInlineAnswer: (answerId: string) => void;
  onDeleteInlineAnswer: (answerId: string) => void;
}

export default function MessageBubble({
  message,
  isStreaming,
  onAddInlineAnswer,
  onToggleInlineAnswer,
  onDeleteInlineAnswer,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [sideAgent, setSideAgent] = useState<{
    selectedText: string;
    position: { x: number; y: number };
    paragraphIndex: number;
  } | null>(null);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.content]);

  const handleCopyCode = useCallback(async (code: string) => {
    await navigator.clipboard.writeText(code);
  }, []);

  // Handle text selection for side agent
  const handleMouseUp = useCallback((e: React.MouseEvent, paragraphIndex: number) => {
    const selection = window.getSelection();
    const selectedText = selection?.toString().trim();
    if (selectedText && selectedText.length > 2 && message.role === 'assistant') {
      const rect = selection!.getRangeAt(0).getBoundingClientRect();
      setSideAgent({
        selectedText,
        position: { x: rect.left, y: rect.bottom + 8 },
        paragraphIndex,
      });
    }
  }, [message.role]);

  const handleAddSideAgentAnswer = useCallback((question: string, answer: string) => {
    if (sideAgent) {
      onAddInlineAnswer({
        selectedText: sideAgent.selectedText,
        question,
        answer,
        lineIndex: sideAgent.paragraphIndex,
        isExpanded: true,
      });
    }
  }, [sideAgent, onAddInlineAnswer]);

  // Split content into paragraphs for inline answer attachment
  const contentParagraphs = useMemo(() => {
    return message.content.split('\n\n').filter(Boolean);
  }, [message.content]);

  const getInlineAnswersForParagraph = useCallback((index: number) => {
    return (message.inlineAnswers || []).filter(a => a.lineIndex === index);
  }, [message.inlineAnswers]);

  const getHighlightedParagraph = useCallback((paragraph: string, index: number) => {
    let p = paragraph;
    const answers = getInlineAnswersForParagraph(index);
    answers.forEach(ia => {
      if (ia.selectedText && p.includes(ia.selectedText)) {
        p = p.replace(ia.selectedText, `<mark class="inline-highlight">${ia.selectedText}</mark>`);
      }
    });
    return p;
  }, [getInlineAnswersForParagraph]);

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="message">
      <div className={`message-avatar ${message.role}`}>
        {message.role === 'user' ? <User size={16} /> : <Sparkles size={16} />}
      </div>

      <div className="message-content">
        <div className="message-header">
          <span className="message-sender">
            {message.role === 'user' ? 'You' : (message.model === 'ollama' ? 'Ollama' : 'Gemini')}
          </span>
          <span className="message-time">{formatTime(message.timestamp)}</span>
        </div>

        {/* Media Attachments */}
        {message.media && message.media.length > 0 && (
          <div className="message-media">
            {message.media.map(m => (
              <div key={m.id} className="message-media-item">
                {m.type === 'image' && m.url ? (
                  <img src={m.url} alt={m.name} />
                ) : (
                  <div className="message-media-file">
                    {m.type === 'pdf' ? '📄' : m.type === 'video' ? '🎥' : '📎'}
                    <span>{m.name}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Message Content with Inline Answers */}
        <div className={`message-body ${isStreaming ? 'streaming-cursor' : ''}`}>
          {message.role === 'assistant' ? (
            <>
              {contentParagraphs.map((paragraph, index) => (
                <div key={index} className="inline-answer-wrapper">
                  <div onMouseUp={(e) => handleMouseUp(e, index)}>
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      rehypePlugins={[rehypeRaw, rehypeHighlight]}
                      components={{
                        pre: ({ children, ...props }) => {
                          const codeChild = React.Children.toArray(children).find(
                            (child) => React.isValidElement(child) && child.type === 'code'
                          );
                          let codeText = '';
                          let lang = '';
                          if (React.isValidElement(codeChild)) {
                            const codeProps = codeChild.props as { children?: React.ReactNode; className?: string };
                            codeText = typeof codeProps.children === 'string' ? codeProps.children : '';
                            lang = codeProps.className?.replace('language-', '') || '';
                          }
                          return (
                            <pre {...props}>
                              <div className="code-block-header">
                                <span>{lang}</span>
                                <CopyCodeButton code={codeText} onCopy={handleCopyCode} />
                              </div>
                              {children}
                            </pre>
                          );
                        },
                      }}
                    >
                      {getHighlightedParagraph(paragraph, index)}
                    </ReactMarkdown>
                  </div>

                  {/* Inline Answers for this paragraph */}
                  {getInlineAnswersForParagraph(index).map(ia => (
                    <div key={ia.id}>
                      <button
                        className="inline-answer-toggle"
                        onClick={() => onToggleInlineAnswer(ia.id)}
                      >
                        {ia.isExpanded ? <Minus size={12} /> : <Plus size={12} />}
                        <MessageSquare size={12} />
                        <span>{ia.question.length > 30 ? ia.question.slice(0, 30) + '...' : ia.question}</span>
                      </button>
                      {ia.isExpanded && (
                        <div className="inline-answer-content">
                          <div className="inline-answer-question">
                            <MessageSquare size={12} />
                            Q: {ia.question}
                            <button 
                              className="inline-answer-delete"
                              onClick={() => onDeleteInlineAnswer(ia.id)}
                            >
                              <X size={12} />
                            </button>
                          </div>
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {ia.answer}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          )}
        </div>

        {/* Message Actions */}
        {message.role === 'assistant' && !isStreaming && (
          <div className="message-actions">
            <button
              className={`message-action-btn ${copied ? 'copied' : ''}`}
              onClick={handleCopy}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        )}

        {/* Side Agent Popup */}
        {sideAgent && (
          <SideAgent
            selectedText={sideAgent.selectedText}
            messageContent={message.content}
            position={sideAgent.position}
            onClose={() => setSideAgent(null)}
            onAddAnswer={handleAddSideAgentAnswer}
          />
        )}
      </div>
    </div>
  );
}

// Copy Code Button sub-component
function CopyCodeButton({ code, onCopy }: { code: string; onCopy: (code: string) => void }) {
  const [copied, setCopied] = useState(false);
  const handleClick = () => {
    onCopy(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button className="copy-code-btn" onClick={handleClick}>
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
