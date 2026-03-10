'use client';

import React, { useState } from 'react';
import { MessageSquarePlus, Plus, Folder, Trash2, ChevronDown, ChevronRight, Pencil, Check, X, Settings } from 'lucide-react';
import { Chat, ChatGroup } from '@/types/types';

interface SidebarProps {
  groups: ChatGroup[];
  allChats: Chat[];           // ALL chats (unfiltered) for correct counting
  activeGroupId: string | null;
  activeChatId: string | null;
  onCreateChat: () => void;
  onCreateGroup: (name: string, color: string) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onDeleteGroup: (groupId: string) => void;
  onSelectChat: (chatId: string) => void;
  onSelectGroup: (groupId: string | null) => void;
  onDeleteChat: (chatId: string) => void;
  onRenameChat: (chatId: string, title: string) => void;
  onOpenSettings?: () => void;
}

const GROUP_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#ef4444'];

export default function Sidebar({
  groups, allChats, activeGroupId, activeChatId,
  onCreateChat, onCreateGroup, onRenameGroup, onDeleteGroup,
  onSelectChat, onSelectGroup, onDeleteChat, onRenameChat, onOpenSettings
}: SidebarProps) {
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupColor, setNewGroupColor] = useState(GROUP_COLORS[0]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  
  // Rename states
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupName, setEditingGroupName] = useState('');
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingChatTitle, setEditingChatTitle] = useState('');

  const handleCreateGroup = () => {
    if (newGroupName.trim()) {
      onCreateGroup(newGroupName.trim(), newGroupColor);
      setNewGroupName('');
      setShowGroupModal(false);
    }
  };

  const toggleGroupExpand = (groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  // Use allChats for counting - this is the fix
  const getGroupChats = (groupId: string) => allChats.filter(c => c.groupId === groupId);

  // Group rename handlers
  const startEditGroup = (e: React.MouseEvent, group: ChatGroup) => {
    e.stopPropagation();
    setEditingGroupId(group.id);
    setEditingGroupName(group.name);
  };

  const submitGroupRename = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (editingGroupId && editingGroupName.trim()) {
      onRenameGroup(editingGroupId, editingGroupName.trim());
    }
    setEditingGroupId(null);
  };

  // Chat rename handlers
  const startEditChat = (e: React.MouseEvent, chat: Chat) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setEditingChatTitle(chat.title);
  };

  const submitChatRename = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (editingChatId && editingChatTitle.trim()) {
      onRenameChat(editingChatId, editingChatTitle.trim());
    }
    setEditingChatId(null);
  };

  const renderChatItem = (chat: Chat, showGroupDot = false) => {
    const group = showGroupDot ? groups.find(g => g.id === chat.groupId) : null;
    
    if (editingChatId === chat.id) {
      return (
        <form
          key={chat.id}
          className="chat-item active"
          onSubmit={submitChatRename}
          style={{ gap: 4 }}
        >
          <input
            className="group-modal-input"
            style={{ margin: 0, padding: '4px 8px', fontSize: 13 }}
            value={editingChatTitle}
            onChange={(e) => setEditingChatTitle(e.target.value)}
            onBlur={submitChatRename}
            onKeyDown={(e) => e.key === 'Escape' && setEditingChatId(null)}
            autoFocus
          />
          <button type="submit" className="chat-item-delete" style={{ opacity: 1, color: '#10b981' }}>
            <Check size={14} />
          </button>
        </form>
      );
    }

    return (
      <div
        key={chat.id}
        className={`chat-item ${activeChatId === chat.id ? 'active' : ''}`}
        onClick={() => onSelectChat(chat.id)}
      >
        {group && (
          <span className="group-color-dot" style={{ background: group.color }} />
        )}
        <MessageSquarePlus size={14} style={{ opacity: 0.5, flexShrink: 0 }} />
        <span className="chat-item-title">{chat.title}</span>
        <button
          className="chat-item-delete"
          onClick={(e) => startEditChat(e, chat)}
          title="Rename chat"
        >
          <Pencil size={12} />
        </button>
        <button
          className="chat-item-delete"
          onClick={(e) => { e.stopPropagation(); onDeleteChat(chat.id); }}
          title="Delete chat"
        >
          <Trash2 size={14} />
        </button>
      </div>
    );
  };

  return (
    <>
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">AI</div>
            <span>VXD Chat</span>
          </div>
        </div>

        <button className="new-chat-btn" onClick={onCreateChat}>
          <MessageSquarePlus size={18} />
          New Chat
        </button>

        {/* Groups */}
        <div className="sidebar-groups">
          <div className="sidebar-section-title">Groups</div>

          <button
            className={`group-item ${!activeGroupId ? 'active' : ''}`}
            onClick={() => onSelectGroup(null)}
          >
            <Folder size={16} />
            <span className="group-item-name">All Chats</span>
            <span className="group-item-count">{allChats.length}</span>
          </button>

          {groups.map(group => (
            <div key={group.id}>
              {editingGroupId === group.id ? (
                <form className="group-item active" onSubmit={submitGroupRename} style={{ gap: 4 }}>
                  <input
                    className="group-modal-input"
                    style={{ margin: 0, padding: '4px 8px', fontSize: 13 }}
                    value={editingGroupName}
                    onChange={(e) => setEditingGroupName(e.target.value)}
                    onBlur={submitGroupRename}
                    onKeyDown={(e) => e.key === 'Escape' && setEditingGroupId(null)}
                    autoFocus
                  />
                  <button type="submit" className="chat-item-delete" style={{ opacity: 1, color: '#10b981' }}>
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    className="chat-item-delete"
                    style={{ opacity: 1 }}
                    onClick={() => setEditingGroupId(null)}
                  >
                    <X size={14} />
                  </button>
                </form>
              ) : (
                <div
                  className={`group-item ${activeGroupId === group.id ? 'active' : ''}`}
                  onClick={() => {
                    onSelectGroup(group.id);
                    toggleGroupExpand(group.id);
                  }}
                >
                  {expandedGroups.has(group.id) ?
                    <ChevronDown size={14} /> :
                    <ChevronRight size={14} />
                  }
                  <span className="group-color-dot" style={{ background: group.color }} />
                  <span className="group-item-name">{group.name}</span>
                  <span className="group-item-count">{getGroupChats(group.id).length}</span>
                  <button
                    className="chat-item-delete"
                    onClick={(e) => startEditGroup(e, group)}
                    title="Rename group"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    className="chat-item-delete"
                    onClick={(e) => { e.stopPropagation(); onDeleteGroup(group.id); }}
                    title="Delete group"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}

              {expandedGroups.has(group.id) && (
                <div style={{ paddingLeft: 16 }}>
                  {getGroupChats(group.id).map(chat => renderChatItem(chat))}
                </div>
              )}
            </div>
          ))}

          <button className="add-group-btn" onClick={() => setShowGroupModal(true)}>
            <Plus size={16} />
            New Group
          </button>
        </div>

        {/* Chat List (when not viewing a specific group) */}
        {!activeGroupId && (
          <div className="sidebar-chats">
            <div className="sidebar-section-title">Recent Chats</div>
          </div>
        )}
        
        <div style={{ flex: 1 }} />
        
        <div className="sidebar-footer">
          <button className="sidebar-settings-btn" onClick={onOpenSettings}>
            <Settings size={18} />
            Settings
          </button>
        </div>
      </aside>

      {/* New Group Modal */}
      {showGroupModal && (
        <div className="group-modal-overlay" onClick={() => setShowGroupModal(false)}>
          <div className="group-modal" onClick={(e) => e.stopPropagation()}>
            <h3>New Group</h3>
            <input
              className="group-modal-input"
              placeholder="Group name..."
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateGroup()}
              autoFocus
            />
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>Color</div>
            <div className="group-color-picker">
              {GROUP_COLORS.map(color => (
                <button
                  key={color}
                  className={`group-color-option ${newGroupColor === color ? 'selected' : ''}`}
                  style={{ background: color }}
                  onClick={() => setNewGroupColor(color)}
                />
              ))}
            </div>
            <div className="group-modal-actions">
              <button className="btn-secondary" onClick={() => setShowGroupModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleCreateGroup}>Create</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
