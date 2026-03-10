'use client';

import React, { useState } from 'react';
import { X, Plus, Trash2, Save, AppWindow } from 'lucide-react';
import { PromptTemplate } from '@/types/types';

interface SettingsModalProps {
  onClose: () => void;
  templates: PromptTemplate[];
  addTemplate: (title: string, content: string) => void;
  updateTemplate: (id: string, updates: Partial<PromptTemplate>) => void;
  deleteTemplate: (id: string) => void;
}

export default function SettingsModal({ onClose, templates, addTemplate, updateTemplate, deleteTemplate }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'templates'>('templates');
  
  // Template editing state
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  
  // New template state
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const handleStartEdit = (template: PromptTemplate) => {
    setEditingTemplateId(template.id);
    setEditTitle(template.title);
    setEditContent(template.content);
    setIsAddingNew(false);
  };

  const handleSaveEdit = () => {
    if (editingTemplateId && editTitle.trim() && editContent.trim()) {
      updateTemplate(editingTemplateId, { title: editTitle.trim(), content: editContent.trim() });
      setEditingTemplateId(null);
    }
  };

  const handleSaveNew = () => {
    if (newTitle.trim() && newContent.trim()) {
      addTemplate(newTitle.trim(), newContent.trim());
      setIsAddingNew(false);
      setNewTitle('');
      setNewContent('');
    }
  };

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={e => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="settings-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <div className="settings-body">
          <div className="settings-sidebar">
            <button 
              className={`settings-tab ${activeTab === 'templates' ? 'active' : ''}`}
              onClick={() => setActiveTab('templates')}
            >
              <AppWindow size={16} />
              Prompt Templates
            </button>
          </div>
          
          <div className="settings-content">
            {activeTab === 'templates' && (
              <div className="settings-templates-view">
                <div className="settings-content-header">
                  <h3>Prompt Templates</h3>
                  <button 
                    className="btn-primary" 
                    onClick={() => { setIsAddingNew(true); setEditingTemplateId(null); }}
                    style={{ padding: '6px 12px', fontSize: 13 }}
                  >
                    <Plus size={14} /> Add Template
                  </button>
                </div>
                
                <p className="settings-desc">Manage reusable prompt templates available in the chat input.</p>
                
                {isAddingNew && (
                  <div className="template-edit-card">
                    <h4>New Template</h4>
                    <input 
                      value={newTitle}
                      onChange={e => setNewTitle(e.target.value)}
                      placeholder="Template Title"
                      className="template-input"
                    />
                    <textarea 
                      value={newContent}
                      onChange={e => setNewContent(e.target.value)}
                      placeholder="Template Content..."
                      className="template-textarea"
                      rows={5}
                    />
                    <div className="template-actions">
                      <button className="btn-secondary" onClick={() => setIsAddingNew(false)}>Cancel</button>
                      <button className="btn-primary" onClick={handleSaveNew} disabled={!newTitle.trim() || !newContent.trim()}>
                        <Save size={14} /> Save
                      </button>
                    </div>
                  </div>
                )}

                <div className="template-list">
                  {templates.map(template => (
                    <div key={template.id} className="template-item">
                      {editingTemplateId === template.id ? (
                        <div className="template-edit-card">
                          <input 
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            placeholder="Template Title"
                            className="template-input"
                          />
                          <textarea 
                            value={editContent}
                            onChange={e => setEditContent(e.target.value)}
                            className="template-textarea"
                            rows={5}
                          />
                          <div className="template-actions">
                            <button className="btn-secondary" onClick={() => setEditingTemplateId(null)}>Cancel</button>
                            <button className="btn-primary" onClick={handleSaveEdit} disabled={!editTitle.trim() || !editContent.trim()}>
                              <Save size={14} /> Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="template-card">
                          <div className="template-card-header">
                            <span className="template-title">{template.title}</span>
                            <div className="template-card-actions">
                              <button onClick={() => handleStartEdit(template)}>Edit</button>
                              {templates.length > 1 && (
                                <button className="danger" onClick={() => deleteTemplate(template.id)}>
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="template-preview">
                            {template.content.length > 100 ? template.content.slice(0, 100) + '...' : template.content}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
