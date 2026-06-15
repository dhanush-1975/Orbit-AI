'use client';

import React, { useState } from 'react';
import { useOrbitStore } from '../../lib/store';
import { OrbitLogo, OrbitWordmark, AgentTag } from '../logo/OrbitLogo';
import { 
  Plus, 
  Trash2, 
  Pin, 
  Key, 
  Settings, 
  PanelLeftClose, 
  PanelLeft, 
  Sun, 
  Moon, 
  MessageSquare, 
  Star,
  CheckSquare,
  Square,
  HelpCircle,
  Search,
  Folder,
  FolderPlus,
  Pencil,
  Circle,
  CheckCircle,
  FileText,
  FileDown,
  ChevronRight,
  ChevronDown,
  BookOpen
} from 'lucide-react';
import { cn, truncate } from '../../lib/utils';
import { AGENTS } from '../../lib/agents';
import { exportToPDF, exportToWord } from '../../lib/exportChat';

export default function Sidebar() {
  const {
    sessions,
    activeSessionId,
    flowMode,
    selectedIndependentAgents,
    sidebarCollapsed,
    darkMode,
    apiKeys,
    createSession,
    deleteSession,
    selectSession,
    toggleIndependentAgent,
    setSidebarCollapsed,
    toggleDarkMode,
    updateApiKeys,
    projects,
    activeProjectId,
    createProject,
    deleteProject,
    setActiveProject,
    selectedChats,
    toggleChatSelection,
    clearSelection,
    renameSession,
    moveChatsToProject,
    deleteSessions,
    renameProject,
    vaultItems,
    saveChatToVault,
    savePDFRecordToVault,
    removeFromVault,
    renameVaultItem,
  } = useOrbitStore();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [localKeys, setLocalKeys] = useState(apiKeys);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [moveModalOpen, setMoveModalOpen] = useState(false);

  // Vault tree states
  const [vaultOpen, setVaultOpen] = useState(true);
  const [responsesFolderOpen, setResponsesFolderOpen] = useState(false);
  const [chatsFolderOpen, setChatsFolderOpen] = useState(false);
  const [pdfFolderOpen, setPdfFolderOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<any | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  // Filter sessions by active project
  const filteredSessions = sessions.filter((s) => s.projectId === (activeProjectId || 'general'));

  // Group sessions
  const pinnedSessions = filteredSessions.filter((s) => s.isPinned);
  const regularSessions = filteredSessions.filter((s) => !s.isPinned);

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    updateApiKeys(localKeys);
    setSettingsOpen(false);
  };

  const handleOpenSettings = () => {
    setLocalKeys(apiKeys);
    setSettingsOpen(true);
  };

  return (
    <aside
      className={cn(
        "h-screen flex flex-col bg-surface border-r border-border transition-all duration-300 relative z-30",
        sidebarCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* TOP BAR: Logo and Collapsible Trigger */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-border shrink-0">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2.5">
            <OrbitLogo size={28} />
            <OrbitWordmark />
          </div>
        )}
        {sidebarCollapsed && (
          <div className="mx-auto">
            <OrbitLogo size={28} />
          </div>
        )}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5 p-1.5 rounded-lg transition-colors absolute right-[-14px] top-3.5 bg-background border border-border"
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? <PanelLeft className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* NEW WORKSPACE BUTTON & SEARCH */}
      <div className="p-3 shrink-0 space-y-1.5">
        <button
          onClick={createSession}
          className={cn(
            "w-full flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white rounded-xl transition-all shadow-sm font-medium",
            sidebarCollapsed ? "p-2.5" : "px-3.5 py-2.5 text-sm"
          )}
          title="Create New Workspace"
        >
          <Plus className="w-4 h-4" />
          {!sidebarCollapsed && <span>New Workspace</span>}
        </button>
        <button
          onClick={() => window.dispatchEvent(new Event('orbit-search-open'))}
          className={cn(
            "w-full flex items-center gap-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors font-medium border border-border/50 text-ink2",
            sidebarCollapsed ? "p-2.5 justify-center" : "px-3.5 py-2 text-sm"
          )}
          title="Search current workspace"
        >
          <Search className="w-4 h-4 text-ink3" />
          {!sidebarCollapsed && <span>Search Chat</span>}
        </button>
      </div>

      {/* WORKSPACE SECTIONS (SCROLLABLE) */}
      <div className="flex-1 overflow-y-auto px-2 space-y-4 py-2 scrollbar-thin">
        {/* PROJECTS SECTION */}
        <div className="border-b border-border/40 pb-3 mb-2 shrink-0">
          {!sidebarCollapsed ? (
            <div className="flex items-center justify-between px-2.5 mb-2 text-[11px] font-bold text-ink3 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Folder className="w-3.5 h-3.5 text-ink3" />
                <span>Projects</span>
              </span>
              <button 
                onClick={() => setCreateProjectOpen(true)}
                className="hover:text-accent p-0.5 rounded transition-colors cursor-pointer"
                title="Create Project"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex justify-center mb-2">
              <button
                onClick={() => setCreateProjectOpen(true)}
                className="text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5 p-1.5 rounded-lg transition-colors cursor-pointer"
                title="New Project"
              >
                <FolderPlus className="w-4 h-4" />
              </button>
            </div>
          )}

          <ul className="space-y-0.5">
            {projects.map((project) => (
              <li key={project.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveProject(project.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveProject(project.id);
                    }
                  }}
                  className={cn(
                    "w-full flex items-center justify-between rounded-xl group transition-all text-left cursor-pointer border focus:outline-none focus:ring-1 focus:ring-accent/50",
                    sidebarCollapsed ? "p-2.5 justify-center" : "px-3 py-1.5 text-sm",
                    activeProjectId === project.id
                      ? "bg-accent/10 text-accent font-medium border-accent/20"
                      : "text-ink2 hover:bg-black/5 dark:hover:bg-white/5 border-transparent"
                  )}
                  title={project.name}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <Folder className={cn("w-4 h-4 shrink-0", activeProjectId === project.id ? "text-accent fill-accent/10" : "text-ink3")} />
                    {!sidebarCollapsed && (
                      <span className="truncate">{project.name}</span>
                    )}
                  </div>
                  {!sidebarCollapsed && project.id !== 'general' && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          const name = prompt("Rename Project", project.name);
                          if (name?.trim()) {
                            renameProject(project.id, name.trim());
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            e.preventDefault();
                            const name = prompt("Rename Project", project.name);
                            if (name?.trim()) {
                              renameProject(project.id, name.trim());
                            }
                          }
                        }}
                        className="text-ink3 hover:text-accent p-0.5 rounded transition-colors cursor-pointer"
                        title="Rename Project"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </div>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Are you sure you want to delete project "${project.name}"? All its chats will be moved to the General project.`)) {
                            deleteProject(project.id);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            e.preventDefault();
                            if (confirm(`Are you sure you want to delete project "${project.name}"? All its chats will be moved to the General project.`)) {
                              deleteProject(project.id);
                            }
                          }
                        }}
                        className="text-ink3 hover:text-flame p-0.5 rounded transition-colors cursor-pointer"
                        title="Delete Project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* BULK ACTIONS BAR */}
        {!sidebarCollapsed && selectedChats.length > 0 && (
          <div className="mx-2 mb-2 p-3 rounded-xl bg-accent/10 border border-accent/20 animate-in fade-in-50 duration-200">
            <div className="text-xs font-semibold text-accent flex items-center justify-between mb-2">
              <span>{selectedChats.length} selected</span>
              <button 
                onClick={clearSelection}
                className="text-ink3 hover:text-ink text-xs font-semibold px-1.5 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                title="Cancel selection"
              >
                Cancel
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setMoveModalOpen(true)}
                className="flex-1 text-[11px] px-2 py-1.5 rounded-lg bg-accent text-white font-semibold hover:bg-accent/90 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Folder className="w-3.5 h-3.5" />
                <span>Move</span>
              </button>
              <button
                onClick={() => {
                  if (confirm(`Are you sure you want to delete ${selectedChats.length} workspaces?`)) {
                    deleteSessions(selectedChats);
                    clearSelection();
                  }
                }}
                className="flex-1 text-[11px] px-2 py-1.5 rounded-lg bg-flame text-white font-semibold hover:bg-flame/90 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}

        {/* PINNED SECTION */}
        {pinnedSessions.length > 0 && (
          <div>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-1.5 px-2.5 mb-1.5 text-[11px] font-bold text-[#B8860B] uppercase tracking-wider">
                <Star className="w-3 h-3 fill-current" />
                <span>Pinned Workspaces</span>
              </div>
            )}
            <ul className="space-y-0.5">
              {pinnedSessions.map((session) => (
                <li key={session.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => selectSession(session.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectSession(session.id);
                      }
                    }}
                    className={cn(
                      "w-full flex items-center justify-between rounded-xl group transition-all text-left cursor-pointer border focus:outline-none focus:ring-1 focus:ring-accent/50 relative overflow-hidden",
                      sidebarCollapsed ? "p-2.5 justify-center" : "px-3 py-2 text-sm",
                      activeSessionId === session.id
                        ? "bg-accent/10 text-accent font-medium border border-accent/20"
                        : "text-ink2 hover:bg-black/5 dark:hover:bg-white/5 border border-transparent"
                    )}
                  >
                    {activeSessionId === session.id && (
                      <div className="absolute left-0 top-0 h-full w-0.5 bg-accent animate-pulse" />
                    )}
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <Star className="w-4 h-4 text-pin shrink-0 fill-current" />
                      {!sidebarCollapsed && (
                        <span className="truncate">{session.title}</span>
                      )}
                    </div>
                    {!sidebarCollapsed && (
                      <div className={cn(
                        "flex items-center gap-1 transition-opacity duration-150 shrink-0",
                        selectedChats.includes(session.id) ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      )}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const newName = prompt("Rename Workspace", session.title);
                            if (newName?.trim()) {
                              renameSession(session.id, newName.trim());
                            }
                          }}
                          className="text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                          title="Rename Workspace"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            exportToPDF(session);
                            savePDFRecordToVault(session.id);
                          }}
                          className="text-ink3 hover:text-red-500 hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                          title="Export PDF & Add to Vault"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            exportToWord(session);
                          }}
                          className="text-ink3 hover:text-blue-500 hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                          title="Export Word"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            saveChatToVault(session.id);
                            alert("Chat snapshot saved to Vault!");
                          }}
                          className="text-ink3 hover:text-yellow-500 hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                          title="Save Chat to Vault"
                        >
                          <Star className="w-3.5 h-3.5 text-yellow-500" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleChatSelection(session.id);
                          }}
                          className={cn(
                            "p-1 rounded transition-colors",
                            selectedChats.includes(session.id)
                              ? "text-accent hover:text-accent/80"
                              : "text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5"
                          )}
                          title={selectedChats.includes(session.id) ? "Deselect Workspace" : "Select Workspace"}
                        >
                          {selectedChats.includes(session.id) ? (
                            <CheckCircle className="w-3.5 h-3.5 text-accent fill-accent/10" />
                          ) : (
                            <Circle className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm("Are you sure you want to delete this workspace?")) {
                              deleteSession(session.id);
                            }
                          }}
                          className="text-ink3 hover:text-flame hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                          title="Delete Workspace"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-flame" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ALL WORKSPACES SECTION */}
        <div>
          {!sidebarCollapsed && (
            <div className="px-2.5 mb-1.5 text-[11px] font-bold text-ink3 uppercase tracking-wider">
              <span>Workspaces</span>
            </div>
          )}
          <ul className="space-y-0.5">
            {regularSessions.length === 0 && pinnedSessions.length === 0 && !sidebarCollapsed && (
              <li className="px-3 py-4 text-xs text-ink3 text-center bg-black/5 dark:bg-white/5 rounded-xl border border-dashed border-border-strong/50">
                No active workspaces. Click above to start one.
              </li>
            )}
            {regularSessions.map((session) => (
              <li key={session.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => selectSession(session.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectSession(session.id);
                    }
                  }}
                  className={cn(
                    "w-full flex items-center justify-between rounded-xl group transition-all text-left cursor-pointer border focus:outline-none focus:ring-1 focus:ring-accent/50 relative overflow-hidden",
                    sidebarCollapsed ? "p-2.5 justify-center" : "px-3 py-2 text-sm",
                    activeSessionId === session.id
                      ? "bg-accent/10 text-accent font-medium border-accent/20"
                      : "text-ink2 hover:bg-black/5 dark:hover:bg-white/5 border-transparent"
                  )}
                >
                  {activeSessionId === session.id && (
                    <div className="absolute left-0 top-0 h-full w-0.5 bg-accent animate-pulse" />
                  )}
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <MessageSquare className="w-4 h-4 text-ink3 shrink-0" />
                    {!sidebarCollapsed && (
                      <span className="truncate">{session.title}</span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <div className={cn(
                      "flex items-center gap-1 transition-opacity duration-150 shrink-0",
                      selectedChats.includes(session.id) ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      )}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const newName = prompt("Rename Workspace", session.title);
                          if (newName?.trim()) {
                            renameSession(session.id, newName.trim());
                          }
                        }}
                        className="text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                        title="Rename Workspace"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          exportToPDF(session);
                          savePDFRecordToVault(session.id);
                        }}
                        className="text-ink3 hover:text-red-500 hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                        title="Export PDF & Add to Vault"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          exportToWord(session);
                        }}
                        className="text-ink3 hover:text-blue-500 hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                        title="Export Word"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveChatToVault(session.id);
                          alert("Chat snapshot saved to Vault!");
                        }}
                        className="text-ink3 hover:text-yellow-500 hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                        title="Save Chat to Vault"
                      >
                        <Star className="w-3.5 h-3.5 text-yellow-500" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleChatSelection(session.id);
                        }}
                        className={cn(
                          "p-1 rounded transition-colors",
                          selectedChats.includes(session.id)
                            ? "text-accent hover:text-accent/80"
                            : "text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5"
                        )}
                        title={selectedChats.includes(session.id) ? "Deselect Workspace" : "Select Workspace"}
                      >
                        {selectedChats.includes(session.id) ? (
                          <CheckCircle className="w-3.5 h-3.5 text-accent fill-accent/10" />
                        ) : (
                          <Circle className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm("Are you sure you want to delete this workspace?")) {
                            deleteSession(session.id);
                          }
                        }}
                        className="text-ink3 hover:text-flame hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded transition-colors"
                        title="Delete Workspace"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-flame" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* VAULT SECTION */}
        {!sidebarCollapsed && (
          <div className="border-t border-border/40 pt-3 mt-3 shrink-0">
            <div 
              onClick={() => setVaultOpen(!vaultOpen)}
              className="flex items-center justify-between px-2.5 mb-2 text-[11px] font-bold text-ink3 uppercase tracking-wider cursor-pointer hover:text-ink transition-colors"
              title="Toggle Vault"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-accent" />
                <span>📚 Vault</span>
              </span>
              {vaultOpen ? <ChevronDown className="w-3 h-3 text-ink3" /> : <ChevronRight className="w-3 h-3 text-ink3" />}
            </div>

            {vaultOpen && (
              <div className="pl-2 space-y-1.5 animate-in fade-in-50 duration-150">
                {/* 1. SAVED RESPONSES FOLDER */}
                <div>
                  <div 
                    onClick={() => setResponsesFolderOpen(!responsesFolderOpen)}
                    className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-xs text-ink2 font-semibold cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Folder className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500/10" />
                      <span>Saved Responses</span>
                    </span>
                    <span className="text-[10px] text-ink3 bg-black/5 dark:bg-white/5 px-1.5 py-0.5 rounded-full font-mono">
                      {vaultItems ? vaultItems.filter(item => item.type === 'response').length : 0}
                    </span>
                  </div>

                  {responsesFolderOpen && (
                    <ul className="pl-4 mt-1 space-y-0.5 max-h-40 overflow-y-auto scrollbar-thin">
                      {(vaultItems || []).filter(item => item.type === 'response').length === 0 ? (
                        <li className="px-2 py-1.5 text-[10px] text-ink3 italic">No saved responses</li>
                      ) : (
                        (vaultItems || []).filter(item => item.type === 'response').map(item => (
                          <li key={item.id} className="group flex items-center justify-between px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-xs text-ink2 cursor-pointer">
                            <span 
                              onClick={() => setPreviewItem(item)}
                              className="truncate flex-1"
                              title={item.title}
                            >
                              {item.title}
                            </span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const name = prompt("Rename Saved Item", item.title);
                                  if (name?.trim()) renameVaultItem(item.id, name.trim());
                                }}
                                className="text-ink3 hover:text-accent p-0.5 rounded transition-colors"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm("Delete this saved response?")) removeFromVault(item.id);
                                }}
                                className="text-ink3 hover:text-flame p-0.5 rounded transition-colors"
                              >
                                <Trash2 className="w-3 h-3 text-flame" />
                              </button>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  )}
                </div>

                {/* 2. SAVED CHATS FOLDER */}
                <div>
                  <div 
                    onClick={() => setChatsFolderOpen(!chatsFolderOpen)}
                    className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-xs text-ink2 font-semibold cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Folder className="w-3.5 h-3.5 text-teal-500 fill-teal-500/10" />
                      <span>Saved Chats</span>
                    </span>
                    <span className="text-[10px] text-ink3 bg-black/5 dark:bg-white/5 px-1.5 py-0.5 rounded-full font-mono">
                      {vaultItems ? vaultItems.filter(item => item.type === 'chat').length : 0}
                    </span>
                  </div>

                  {chatsFolderOpen && (
                    <ul className="pl-4 mt-1 space-y-0.5 max-h-40 overflow-y-auto scrollbar-thin">
                      {(vaultItems || []).filter(item => item.type === 'chat').length === 0 ? (
                        <li className="px-2 py-1.5 text-[10px] text-ink3 italic">No saved chats</li>
                      ) : (
                        (vaultItems || []).filter(item => item.type === 'chat').map(item => (
                          <li key={item.id} className="group flex items-center justify-between px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-xs text-ink2 cursor-pointer">
                            <span 
                              onClick={() => setPreviewItem(item)}
                              className="truncate flex-1"
                              title={item.title}
                            >
                              {item.title}
                            </span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const name = prompt("Rename Saved Chat", item.title);
                                  if (name?.trim()) renameVaultItem(item.id, name.trim());
                                }}
                                className="text-ink3 hover:text-accent p-0.5 rounded transition-colors"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm("Delete this saved chat?")) removeFromVault(item.id);
                                }}
                                className="text-ink3 hover:text-flame p-0.5 rounded transition-colors"
                              >
                                <Trash2 className="w-3 h-3 text-flame" />
                              </button>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  )}
                </div>

                {/* 3. PDF EXPORTS FOLDER */}
                <div>
                  <div 
                    onClick={() => setPdfFolderOpen(!pdfFolderOpen)}
                    className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-xs text-ink2 font-semibold cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Folder className="w-3.5 h-3.5 text-red-500 fill-red-500/10" />
                      <span>PDF Exports</span>
                    </span>
                    <span className="text-[10px] text-ink3 bg-black/5 dark:bg-white/5 px-1.5 py-0.5 rounded-full font-mono">
                      {vaultItems ? vaultItems.filter(item => item.type === 'pdf').length : 0}
                    </span>
                  </div>

                  {pdfFolderOpen && (
                    <ul className="pl-4 mt-1 space-y-0.5 max-h-40 overflow-y-auto scrollbar-thin">
                      {(vaultItems || []).filter(item => item.type === 'pdf').length === 0 ? (
                        <li className="px-2 py-1.5 text-[10px] text-ink3 italic">No exported PDFs</li>
                      ) : (
                        (vaultItems || []).filter(item => item.type === 'pdf').map(item => (
                          <li key={item.id} className="group flex items-center justify-between px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-xs text-ink2 cursor-pointer">
                            <span 
                              onClick={() => {
                                exportToPDF(item);
                              }}
                              className="truncate flex-1 hover:text-red-500 transition-colors flex items-center gap-1"
                              title={`Export ${item.title}`}
                            >
                              <FileDown className="w-3 h-3 text-red-500 shrink-0" />
                              <span className="truncate">{item.title}</span>
                            </span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const name = prompt("Rename PDF Shortcut", item.title);
                                  if (name?.trim()) renameVaultItem(item.id, name.trim());
                                }}
                                className="text-ink3 hover:text-accent p-0.5 rounded transition-colors"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm("Delete this PDF export shortcut?")) removeFromVault(item.id);
                                }}
                                className="text-ink3 hover:text-flame p-0.5 rounded transition-colors"
                              >
                                <Trash2 className="w-3 h-3 text-flame" />
                              </button>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* AGENT ORCHESTRATION PICKER (INDEPENDENT MODE ONLY) */}
        {!sidebarCollapsed && flowMode === 'independent-flow' && (
          <div className="mt-4 pt-4 border-t border-border px-1">
            <div className="px-2 mb-2.5 text-[11px] font-bold text-ink3 uppercase tracking-wider">
              <span>Agent Orchestration</span>
            </div>
            <div className="space-y-1">
              {(Object.keys(AGENTS) as Array<keyof typeof AGENTS>).map((agentId) => {
                const agent = AGENTS[agentId];
                const isChecked = selectedIndependentAgents.includes(agentId);
                return (
                  <button
                    key={agentId}
                    onClick={() => toggleIndependentAgent(agentId)}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left transition-colors border",
                      isChecked 
                        ? "bg-black/5 dark:bg-white/5 border-border-strong" 
                        : "hover:bg-black/5 dark:hover:bg-white/5 border-transparent text-ink3"
                    )}
                  >
                    <div className="shrink-0 text-accent">
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 fill-current text-accent" />
                      ) : (
                        <Square className="w-4 h-4 text-ink3" />
                      )}
                    </div>
                    <AgentTag agentId={agentId} size="sm" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM CONTROL BAR */}
      <div className="p-3 border-t border-border shrink-0 flex flex-col gap-2">
        {/* Toggle Dark Mode & Settings */}
        <div className={cn("flex gap-2", sidebarCollapsed ? "flex-col items-center" : "flex-row")}>
          <button
            onClick={toggleDarkMode}
            className="flex-1 flex items-center justify-center p-2 rounded-xl bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 text-ink2 transition-colors"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
          </button>
          
          <button
            onClick={handleOpenSettings}
            className="flex-1 flex items-center justify-center p-2 rounded-xl bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 text-ink2 transition-colors"
            title="Configure API Keys"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="text-[10px] text-ink3 text-center">
            Orbit workspace v0.1.0
          </div>
        )}
      </div>

      {/* SETTINGS DRAWER / DIALOG */}
      {settingsOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-background border border-border w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border flex justify-between items-center bg-surface">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-accent" />
                <h3 className="font-semibold text-ink">API Key Configuration</h3>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                className="text-ink3 hover:text-ink"
              >
                &times;
              </button>
            </div>
            
            <form onSubmit={handleSaveKeys} className="p-6 space-y-4">
              <p className="text-xs text-ink2 leading-relaxed">
                Provide an <strong>OpenRouter API Key</strong> to activate live agent completions. 
                All 5 configured agents are free-tier models on OpenRouter, meaning usage is completely free of charge.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-ink2 mb-1">
                    OpenRouter API Key (Free Tier Models Enabled)
                  </label>
                  <input
                    type="password"
                    value={localKeys.OPENROUTER_API_KEY || ''}
                    onChange={(e) => setLocalKeys({ ...localKeys, OPENROUTER_API_KEY: e.target.value })}
                    placeholder="sk-or-..."
                    className="w-full px-3 py-2 text-sm bg-surface border border-border rounded-xl text-ink placeholder-ink3 focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 rounded-xl text-ink2 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm bg-accent text-white font-medium rounded-xl hover:bg-accent/90 transition-colors"
                >
                  Save Keys
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE PROJECT MODAL */}
      {createProjectOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-background border border-border w-full max-w-sm rounded-2xl shadow-xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="px-5 py-4 border-b border-border bg-surface flex justify-between items-center">
              <h3 className="font-semibold text-ink text-sm flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-accent" />
                <span>Create Project</span>
              </h3>
              <button
                onClick={() => setCreateProjectOpen(false)}
                className="text-ink3 hover:text-ink text-lg"
              >
                &times;
              </button>
            </div>
            
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (projectName.trim()) {
                  createProject(projectName.trim());
                  setProjectName('');
                  setCreateProjectOpen(false);
                }
              }} 
              className="p-5 space-y-4"
            >
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-ink2">
                  Project Name
                </label>
                <input
                  autoFocus
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Semester 6 Research"
                  className="w-full px-3 py-2 text-sm bg-surface border border-border rounded-xl text-ink placeholder-ink3 focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setCreateProjectOpen(false)}
                  className="px-4 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 rounded-xl text-ink2 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!projectName.trim()}
                  className="px-4 py-2 text-sm bg-accent text-white font-medium rounded-xl hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOVE CHATS MODAL */}
      {moveModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-background border border-border w-full max-w-sm rounded-2xl shadow-xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="px-5 py-4 border-b border-border bg-surface flex justify-between items-center">
              <h3 className="font-semibold text-ink text-sm flex items-center gap-2">
                <Folder className="w-4 h-4 text-accent" />
                <span>Move to Project</span>
              </h3>
              <button
                onClick={() => setMoveModalOpen(false)}
                className="text-ink3 hover:text-ink text-lg"
              >
                &times;
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <p className="text-xs text-ink2 font-medium">Select a project to move the {selectedChats.length} selected chats into:</p>
              <div className="max-h-60 overflow-y-auto space-y-1 scrollbar-thin">
                {projects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => {
                      moveChatsToProject(selectedChats, project.id);
                      clearSelection();
                      setMoveModalOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-sm text-ink hover:bg-black/5 dark:hover:bg-white/5 border border-transparent hover:border-border transition-colors cursor-pointer"
                  >
                    <Folder className="w-4 h-4 text-ink3" />
                    <span className="truncate">{project.name}</span>
                  </button>
                ))}
              </div>
              <div className="flex justify-end pt-2 border-t border-border">
                <button
                  onClick={() => setMoveModalOpen(false)}
                  className="px-4 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 rounded-xl text-ink2 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VAULT PREVIEW MODAL */}
      {previewItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-background border border-border w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-border bg-surface flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-accent" />
                <h3 className="font-bold text-ink truncate max-w-[400px]" title={previewItem.title}>
                  {previewItem.title}
                </h3>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="text-ink3 hover:text-ink text-2xl"
              >
                &times;
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {previewItem.type === 'response' ? (
                // Single Response Preview
                <div className="space-y-3">
                  <div className="text-[10px] text-ink3 uppercase font-bold tracking-wider flex justify-between items-center">
                    <span>
                      Saved from: <strong className="text-ink2">{previewItem.chatSessionTitle || 'Workspace'}</strong>
                    </span>
                    <span>{new Date(previewItem.timestamp).toLocaleString()}</span>
                  </div>
                  
                  {previewItem.messages ? (
                    // Grouped messages preview
                    <div className="space-y-4">
                      {previewItem.messages.map((msg: any) => (
                        <div key={msg.id} className={cn("p-3.5 rounded-xl border", msg.role === 'user' ? "bg-accent/5 border-accent/20" : "bg-surface/40 border-border")}>
                          <span className="text-[10px] font-bold text-accent uppercase block mb-1">
                            {msg.role === 'user' ? 'User' : (msg.agent ? `AI (${msg.agent})` : 'AI')}
                          </span>
                          <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    // Single message content
                    <div className="p-4 bg-surface border border-border rounded-xl">
                      <span className="text-[10px] font-bold text-accent uppercase block mb-1">
                        {previewItem.role === 'user' ? 'User' : (previewItem.agent ? `AI (${previewItem.agent})` : 'AI')}
                      </span>
                      <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{previewItem.content}</p>
                    </div>
                  )}
                </div>
              ) : (
                // Full Saved Chat Preview
                <div className="space-y-4">
                  <div className="text-[10px] text-ink3 uppercase font-bold tracking-wider flex justify-between items-center">
                    <span>Full Saved Conversation Snapshot</span>
                    <span>{new Date(previewItem.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="space-y-3">
                    {previewItem.messages && previewItem.messages.length > 0 ? (
                      previewItem.messages.map((msg: any) => (
                        <div key={msg.id} className={cn("p-3.5 rounded-xl border", msg.role === 'user' ? "bg-accent/5 border-accent/20" : "bg-surface/40 border-border")}>
                          <span className="text-[10px] font-bold text-accent uppercase block mb-1">
                            {msg.role === 'user' ? 'User' : (msg.agent ? `AI (${msg.agent})` : 'AI')}
                          </span>
                          <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-ink3 italic text-center py-6">No messages in this snapshot</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-border bg-surface flex justify-end gap-3 shrink-0">
              {previewItem.type === 'response' && !previewItem.messages && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(previewItem.content || '');
                    alert("Copied to clipboard!");
                  }}
                  className="px-4 py-2 text-xs bg-accent text-white font-medium rounded-xl hover:bg-accent/90 transition-all cursor-pointer"
                >
                  Copy Snippet
                </button>
              )}
              <button
                onClick={() => setPreviewItem(null)}
                className="px-4 py-2 text-xs hover:bg-black/5 dark:hover:bg-white/5 rounded-xl text-ink2 border border-border transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
