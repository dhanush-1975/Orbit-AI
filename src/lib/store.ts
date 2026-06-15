import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ChatSession, Message, Branch, AgentConfig, Project, VaultItem } from '../types';
import { AGENTS } from './agents';

interface OrbitState {
  sessions: ChatSession[];
  activeSessionId: string | null;
  flowMode: 'free-flow' | 'independent-flow';
  selectedIndependentAgents: ('llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2')[];
  sidebarCollapsed: boolean;
  darkMode: boolean;
  apiKeys: {
    OPENROUTER_API_KEY?: string;
    OPENAI_API_KEY?: string;
    ANTHROPIC_API_KEY?: string;
    GOOGLE_AI_KEY?: string;
  };
  branchPanelOpen: boolean;
  activeBranchId: string | null; // branch inside active session
  projects: Project[];
  activeProjectId: string | null;
  selectedChats: string[];
  vaultItems: VaultItem[];
  selectedMessages: string[];

  // Actions
  createSession: () => void;
  deleteSession: (id: string) => void;
  selectSession: (id: string) => void;
  setFlowMode: (mode: 'free-flow' | 'independent-flow') => void;
  toggleIndependentAgent: (agentId: 'llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2') => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleDarkMode: () => void;
  updateApiKeys: (keys: Partial<OrbitState['apiKeys']>) => void;
  
  createProject: (name: string) => void;
  deleteProject: (id: string) => void;
  setActiveProject: (id: string) => void;

  toggleChatSelection: (id: string) => void;
  clearSelection: () => void;
  renameSession: (id: string, title: string) => void;
  moveChatsToProject: (ids: string[], projectId: string) => void;
  deleteSessions: (ids: string[]) => void;
  renameProject: (id: string, name: string) => void;

  // Message Actions
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => string;
  updateMessage: (messageId: string, updates: Partial<Message>) => void;
  addMessageVersion: (messageId: string, content: string) => void;
  switchMessageVersion: (messageId: string, versionIndex: number) => void;
  togglePinMessage: (messageId: string) => void;
  
  // Branch Actions
  createBranch: (parentMessageId: string, name: string, selectedText?: string) => string;
  selectBranch: (branchId: string | null) => void;
  mergeBranch: (branchId: string) => void;
  setBranchPanelOpen: (open: boolean) => void;
  addMessageToBranch: (branchId: string, message: Omit<Message, 'id' | 'timestamp'>) => string;
  updateBranchMessage: (branchId: string, messageId: string, updates: Partial<Message>) => void;
  addBranchMessageVersion: (branchId: string, messageId: string, content: string) => void;
  switchBranchMessageVersion: (branchId: string, messageId: string, versionIndex: number) => void;
  
  // Vault Actions
  saveResponseToVault: (messageId: string, customTitle?: string) => void;
  saveMultipleResponsesToVault: (messageIds: string[], customTitle: string) => void;
  saveChatToVault: (sessionId: string) => void;
  savePDFRecordToVault: (sessionId: string) => void;
  removeFromVault: (itemId: string) => void;
  renameVaultItem: (itemId: string, newTitle: string) => void;
  toggleMessageSelection: (messageId: string) => void;
  clearMessageSelection: () => void;
}

export const useOrbitStore = create<OrbitState>()(
  persist(
    (set, get) => ({
      sessions: [],
      activeSessionId: null,
      flowMode: 'free-flow',
      selectedIndependentAgents: ['llama33', 'gemini25flash'],
      sidebarCollapsed: false,
      darkMode: false,
      apiKeys: {},
      branchPanelOpen: false,
      activeBranchId: null,
      projects: [
        {
          id: 'general',
          name: 'General',
          createdAt: Date.now()
        }
      ],
      activeProjectId: 'general',
      selectedChats: [],
      vaultItems: [],
      selectedMessages: [],

      createSession: () => {
        const id = crypto.randomUUID();
        const { activeProjectId } = get();
        const newSession: ChatSession = {
          id,
          title: 'New Workspace',
          messages: [],
          branches: {},
          isPinned: false,
          activeBranchId: null,
          createdAt: Date.now(),
          projectId: activeProjectId || 'general',
        };
        set((state) => ({
          sessions: [newSession, ...state.sessions],
          activeSessionId: id,
          activeBranchId: null,
          branchPanelOpen: false,
        }));
      },

      deleteSession: (id) => {
        set((state) => {
          const newSessions = state.sessions.filter((s) => s.id !== id);
          let nextActive = state.activeSessionId;
          if (state.activeSessionId === id) {
            nextActive = newSessions.length > 0 ? newSessions[0].id : null;
          }
          return {
            sessions: newSessions,
            activeSessionId: nextActive,
            activeBranchId: null,
            branchPanelOpen: false,
          };
        });
      },

      selectSession: (id) => {
        set({
          activeSessionId: id,
          activeBranchId: null,
          branchPanelOpen: false,
        });
      },

      createProject: (name) => {
        const id = crypto.randomUUID();
        const newProject = {
          id,
          name,
          createdAt: Date.now()
        };
        set((state) => ({
          projects: [...state.projects, newProject],
          activeProjectId: id,
        }));
      },

      deleteProject: (id) => {
        if (id === 'general') return;
        set((state) => {
          const newProjects = state.projects.filter((p) => p.id !== id);
          let nextActive = state.activeProjectId;
          if (state.activeProjectId === id) {
            nextActive = 'general';
          }
          
          // Reassign sessions belonging to the project being deleted to 'general'
          const newSessions = state.sessions.map((s) => {
            if (s.projectId === id) {
              return { ...s, projectId: 'general' };
            }
            return s;
          });

          return {
            projects: newProjects,
            activeProjectId: nextActive,
            sessions: newSessions,
          };
        });
      },

      setActiveProject: (id) => {
        set((state) => {
          const projectSessions = state.sessions.filter((s) => s.projectId === id);
          const nextActiveSession = projectSessions.length > 0 ? projectSessions[0].id : null;
          return {
            activeProjectId: id,
            activeSessionId: nextActiveSession,
            activeBranchId: null,
            branchPanelOpen: false,
          };
        });
      },

      toggleChatSelection: (id) => {
        set((state) => ({
          selectedChats: state.selectedChats.includes(id)
            ? state.selectedChats.filter((x) => x !== id)
            : [...state.selectedChats, id],
        }));
      },

      clearSelection: () => set({ selectedChats: [] }),

      renameSession: (id, title) => {
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id ? { ...s, title } : s
          ),
        }));
      },

      moveChatsToProject: (ids, projectId) => {
        set((state) => ({
          sessions: state.sessions.map((s) =>
            ids.includes(s.id) ? { ...s, projectId } : s
          ),
        }));
      },

      deleteSessions: (ids) => {
        set((state) => {
          const newSessions = state.sessions.filter((s) => !ids.includes(s.id));
          let nextActive = state.activeSessionId;
          if (state.activeSessionId && ids.includes(state.activeSessionId)) {
            const activeProjSessions = newSessions.filter((s) => s.projectId === state.activeProjectId);
            nextActive = activeProjSessions.length > 0 ? activeProjSessions[0].id : null;
          }
          return {
            sessions: newSessions,
            activeSessionId: nextActive,
            activeBranchId: null,
            branchPanelOpen: false,
          };
        });
      },

      renameProject: (id, name) => {
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id ? { ...p, name } : p
          ),
        }));
      },

      setFlowMode: (mode) => set({ flowMode: mode }),

      toggleIndependentAgent: (agentId) => {
        set((state) => {
          const validAgents = ['llama33', 'deepseekr1', 'qwen25coder', 'gemini25flash', 'gemma2'];
          const cleanCurrent = state.selectedIndependentAgents.filter((id) => validAgents.includes(id as any));
          const agents = cleanCurrent.includes(agentId)
            ? cleanCurrent.filter((id) => id !== agentId)
            : [...cleanCurrent, agentId];
          return { selectedIndependentAgents: agents };
        });
      },

      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      
      toggleDarkMode: () => {
        set((state) => {
          const newMode = !state.darkMode;
          if (newMode) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
          return { darkMode: newMode };
        });
      },

      updateApiKeys: (keys) => {
        set((state) => ({
          apiKeys: { ...state.apiKeys, ...keys },
        }));
      },

      addMessage: (msg) => {
        const { activeSessionId } = get();
        if (!activeSessionId) return '';
        const id = crypto.randomUUID();
        const timestamp = Date.now();
        const newMessage: Message = {
          id,
          timestamp,
          ...msg,
          versions: msg.versions || (msg.content ? [msg.content] : []),
          activeVersion: msg.activeVersion !== undefined ? msg.activeVersion : 0,
        };

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            const updatedMessages = [...s.messages, newMessage];
            // Auto rename title if it was default
            let newTitle = s.title;
            if (s.title === 'New Workspace' && msg.role === 'user') {
              newTitle = msg.content.length > 30 ? msg.content.slice(0, 30) + '...' : msg.content;
            }
            return {
              ...s,
              title: newTitle,
              messages: updatedMessages,
            };
          }),
        }));
        return id;
      },

      updateMessage: (messageId, updates) => {
        const { activeSessionId } = get();
        if (!activeSessionId) return;

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            return {
              ...s,
              messages: s.messages.map((m) => {
                if (m.id !== messageId) return m;
                const newMsg = { ...m, ...updates };
                if (updates.content && (!newMsg.versions || newMsg.versions.length === 0)) {
                  newMsg.versions = [updates.content];
                  newMsg.activeVersion = 0;
                }
                return newMsg;
              }),
            };
          }),
        }));
      },

      addMessageVersion: (messageId, content) => {
        const { activeSessionId } = get();
        if (!activeSessionId) return;

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            return {
              ...s,
              messages: s.messages.map((m) => {
                if (m.id !== messageId) return m;
                const currentVersions = m.versions || [m.content];
                const newVersions = [...currentVersions, content];
                return {
                  ...m,
                  versions: newVersions,
                  activeVersion: newVersions.length - 1,
                  content: content,
                };
              }),
            };
          }),
        }));
      },

      switchMessageVersion: (messageId, versionIndex) => {
        const { activeSessionId } = get();
        if (!activeSessionId) return;

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            return {
              ...s,
              messages: s.messages.map((m) => {
                if (m.id !== messageId) return m;
                if (!m.versions || versionIndex < 0 || versionIndex >= m.versions.length) return m;
                return {
                  ...m,
                  activeVersion: versionIndex,
                  content: m.versions[versionIndex],
                };
              }),
            };
          }),
        }));
      },

      togglePinMessage: (messageId) => {
        const { activeSessionId } = get();
        if (!activeSessionId) return;

        set((state) => {
          let targetIsPinned = false;
          const updatedSessions = state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            
            const updatedMessages = s.messages.map((m) => {
              if (m.id === messageId) {
                targetIsPinned = !m.isPinned;
                return { ...m, isPinned: targetIsPinned };
              }
              return m;
            });

            // Also search in branches
            const updatedBranches = { ...s.branches };
            Object.keys(updatedBranches).forEach((bId) => {
              updatedBranches[bId] = {
                ...updatedBranches[bId],
                messages: updatedBranches[bId].messages.map((m) => {
                  if (m.id === messageId) {
                    targetIsPinned = !m.isPinned;
                    return { ...m, isPinned: targetIsPinned };
                  }
                  return m;
                }),
              };
            });

            // Check if session itself needs a "pinned" update in case there are pinned chats
            // In sidebar, we show sessions that have at least one pinned message or if the session is pinned
            const hasPinnedMsg = updatedMessages.some((m) => m.isPinned) || 
                                 Object.values(updatedBranches).some((b) => b.messages.some((m) => m.isPinned));

            return {
              ...s,
              messages: updatedMessages,
              branches: updatedBranches,
              isPinned: hasPinnedMsg,
            };
          });

          return { sessions: updatedSessions };
        });
      },

      createBranch: (parentMessageId, name, selectedText) => {
        console.log('store.createBranch called', { parentMessageId, name, selectedText });
        const { activeSessionId, sessions } = get();
        if (!activeSessionId) return '';

        const session = sessions.find((s) => s.id === activeSessionId);
        if (!session) return '';

        // Find the parent message (could be in main or another branch)
        let parentMsg = session.messages.find((m) => m.id === parentMessageId);
        let parentBranchId: string | undefined = undefined;
        let currentDepth = 0;

        if (!parentMsg) {
          // Check branches
          for (const bId of Object.keys(session.branches)) {
            const b = session.branches[bId];
            parentMsg = b.messages.find((m) => m.id === parentMessageId);
            if (parentMsg) {
              parentBranchId = bId;
              currentDepth = b.depth;
              break;
            }
          }
        }

        if (!parentMsg) {
          console.log('createBranch: parent message not found', { parentMessageId });
          return '';
        }
        if (currentDepth >= 3) {
          // Limit depth to 3
          console.log('createBranch: max depth reached', { currentDepth });
          return '';
        }

        const newBranchId = crypto.randomUUID();
        const nextDepth = currentDepth + 1;

        // Build breadcrumbs
        let breadcrumbs = ['Main'];
        if (parentBranchId) {
          const parentBranch = session.branches[parentBranchId];
          breadcrumbs = [...parentBranch.breadcrumbs];
        }
        breadcrumbs.push(name);

        // Branch starts with a snapshot/copy of the parent message context
        const contextMessage: Message = {
          id: crypto.randomUUID(),
          role: parentMsg.role,
          content: selectedText ? `Context (Selected text):\n"${selectedText}"` : parentMsg.content,
          timestamp: Date.now(),
          agent: parentMsg.agent,
          branchedFromText: selectedText,
          versions: selectedText ? [selectedText] : (parentMsg.versions ? [...parentMsg.versions] : [parentMsg.content]),
          activeVersion: selectedText ? 0 : parentMsg.activeVersion,
        };

        const newBranch: Branch = {
          id: newBranchId,
          name,
          parentMessageId,
          parentBranchId,
          messages: [contextMessage],
          depth: nextDepth,
          breadcrumbs,
        };

        set((state) => ({
          activeBranchId: newBranchId,
          branchPanelOpen: true,
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            
            // Mark parent message as branched
            const updatedMessages = s.messages.map((m) => {
              if (m.id === parentMessageId) {
                return {
                  ...m,
                  branchIds: [...(m.branchIds || []), newBranchId]
                };
              }
              return m;
            });

            // Also check branch parent message to mark it
            const updatedBranches = { ...s.branches };
            Object.keys(updatedBranches).forEach((bId) => {
              updatedBranches[bId] = {
                ...updatedBranches[bId],
                messages: updatedBranches[bId].messages.map((m) => {
                  if (m.id === parentMessageId) {
                    return {
                      ...m,
                      branchIds: [...(m.branchIds || []), newBranchId]
                    };
                  }
                  return m;
                })
              };
            });

            updatedBranches[newBranchId] = newBranch;

            return {
              ...s,
              messages: updatedMessages,
              branches: updatedBranches,
            };
          }),
        }));

        console.log('createBranch: created', { newBranchId, name });
        return newBranchId;
      },

      selectBranch: (branchId) => {
        console.log('store.selectBranch', { branchId });
        set({
          activeBranchId: branchId,
          branchPanelOpen: branchId !== null,
        });
      },

      mergeBranch: (branchId) => {
        const { activeSessionId, sessions } = get();
        if (!activeSessionId) return;

        const session = sessions.find((s) => s.id === activeSessionId);
        if (!session) return;

        const branch = session.branches[branchId];
        if (!branch) return;

        console.log('store.mergeBranch called', { branchId, branchName: branch?.name });

        // Find the last assistant message in this branch to serve as the insight
        const assistantMsgs = branch.messages.filter((m) => m.role === 'assistant');
        if (assistantMsgs.length === 0) return;
        const lastAssistantMsg = assistantMsgs[assistantMsgs.length - 1];

        // Format the merge message
        const mergeContent = `### Merged Insights from Branch: **${branch.name}**\n\n${lastAssistantMsg.content}`;
        
        // Add as a new message to the main session
        get().addMessage({
          role: 'assistant',
          content: mergeContent,
          agent: 'synth',
          versions: [mergeContent],
          activeVersion: 0,
        });

        // Close branch panel
        set({
          branchPanelOpen: false,
          activeBranchId: null,
        });
        console.log('store.mergeBranch: merged and closed branch', { branchId });
      },

      setBranchPanelOpen: (open) => {
        console.log('store.setBranchPanelOpen', { open });
        set((state) => ({
          branchPanelOpen: open,
          // If closing, set active branch to null
          activeBranchId: open ? state.activeBranchId : null,
        }));
      },

      addMessageToBranch: (branchId, msg) => {
        console.log('store.addMessageToBranch', { branchId, msg });
        const { activeSessionId } = get();
        if (!activeSessionId) {
          console.log('addMessageToBranch: no active session');
          return '';
        }
        const id = crypto.randomUUID();
        const timestamp = Date.now();
        const newMessage: Message = {
          id,
          timestamp,
          ...msg,
          versions: msg.versions || (msg.content ? [msg.content] : []),
          activeVersion: msg.activeVersion !== undefined ? msg.activeVersion : 0,
          parentBranchId: branchId,
        };

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            const branch = s.branches[branchId];
            if (!branch) return s;

            return {
              ...s,
              branches: {
                ...s.branches,
                [branchId]: {
                  ...branch,
                  messages: [...branch.messages, newMessage],
                },
              },
            };
          }),
        }));

        console.log('addMessageToBranch: added', { id, branchId });
        return id;
      },

      updateBranchMessage: (branchId, messageId, updates) => {
        console.log('store.updateBranchMessage', { branchId, messageId, updates });
        const { activeSessionId } = get();
        if (!activeSessionId) {
          console.log('updateBranchMessage: no active session');
          return;
        }

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            const branch = s.branches[branchId];
            if (!branch) return s;

            return {
              ...s,
              branches: {
                ...s.branches,
                [branchId]: {
                  ...branch,
                  messages: branch.messages.map((m) => {
                    if (m.id !== messageId) return m;
                    console.log('updateBranchMessage: found message to update', { messageId });
                    const newMsg = { ...m, ...updates };
                    if (updates.content && (!newMsg.versions || newMsg.versions.length === 0)) {
                      newMsg.versions = [updates.content];
                      newMsg.activeVersion = 0;
                    }
                    return newMsg;
                  }),
                },
              },
            };
          }),
        }));
      },

      addBranchMessageVersion: (branchId, messageId, content) => {
        console.log('store.addBranchMessageVersion', { branchId, messageId });
        const { activeSessionId } = get();
        if (!activeSessionId) {
          console.log('addBranchMessageVersion: no active session');
          return;
        }

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            const branch = s.branches[branchId];
            if (!branch) return s;

            return {
              ...s,
              branches: {
                ...s.branches,
                [branchId]: {
                  ...branch,
                  messages: branch.messages.map((m) => {
                    if (m.id !== messageId) return m;
                    const currentVersions = m.versions || [m.content];
                    const newVersions = [...currentVersions, content];
                    return {
                      ...m,
                      versions: newVersions,
                      activeVersion: newVersions.length - 1,
                      content: content,
                    };
                  }),
                },
              },
            };
          }),
        }));
      },

      switchBranchMessageVersion: (branchId, messageId, versionIndex) => {
        const { activeSessionId } = get();
        if (!activeSessionId) return;

        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== activeSessionId) return s;
            const branch = s.branches[branchId];
            if (!branch) return s;

            return {
              ...s,
              branches: {
                ...s.branches,
                [branchId]: {
                  ...branch,
                  messages: branch.messages.map((m) => {
                    if (m.id !== messageId) return m;
                    if (!m.versions || versionIndex < 0 || versionIndex >= m.versions.length) return m;
                    return {
                      ...m,
                      activeVersion: versionIndex,
                      content: m.versions[versionIndex],
                    };
                  }),
                },
              },
            };
          }),
        }));
      },

      saveResponseToVault: (messageId, customTitle) => {
        const { activeSessionId, sessions } = get();
        if (!activeSessionId) return;
        const session = sessions.find((s) => s.id === activeSessionId);
        if (!session) return;
        
        let msg = session.messages.find((m) => m.id === messageId);
        if (!msg) {
          // Check branches
          for (const b of Object.values(session.branches)) {
            msg = b.messages.find((m) => m.id === messageId);
            if (msg) break;
          }
        }
        if (!msg) return;

        const defaultTitle = msg.content.length > 30 ? msg.content.slice(0, 30) + '...' : msg.content;
        const title = customTitle || defaultTitle;
        const newItem: VaultItem = {
          id: messageId,
          type: 'response',
          title,
          timestamp: Date.now(),
          role: msg.role,
          content: msg.content,
          agent: msg.agent,
          chatSessionId: session.id,
          chatSessionTitle: session.title,
        };

        set((state) => ({
          vaultItems: [newItem, ...state.vaultItems],
        }));
      },

      saveMultipleResponsesToVault: (messageIds, customTitle) => {
        const { activeSessionId, sessions } = get();
        if (!activeSessionId) return;
        const session = sessions.find((s) => s.id === activeSessionId);
        if (!session) return;

        // Collect messages in order
        const allMsgs: Message[] = [];
        session.messages.forEach((m) => {
          if (messageIds.includes(m.id)) allMsgs.push(m);
        });
        Object.values(session.branches).forEach((b) => {
          b.messages.forEach((m) => {
            if (messageIds.includes(m.id) && !allMsgs.some(existing => existing.id === m.id)) {
              allMsgs.push(m);
            }
          });
        });

        if (allMsgs.length === 0) return;

        const newItem: VaultItem = {
          id: crypto.randomUUID(),
          type: 'response',
          title: customTitle || `${session.title} Collection`,
          timestamp: Date.now(),
          messages: allMsgs,
          chatSessionId: session.id,
          chatSessionTitle: session.title,
        };

        set((state) => ({
          vaultItems: [newItem, ...state.vaultItems],
          selectedMessages: [], // clear selection
        }));
      },

      saveChatToVault: (sessionId) => {
        const { sessions } = get();
        const session = sessions.find((s) => s.id === sessionId);
        if (!session) return;

        const newItem: VaultItem = {
          id: crypto.randomUUID(),
          type: 'chat',
          title: session.title,
          timestamp: Date.now(),
          messages: [...session.messages],
          chatSessionId: session.id,
          chatSessionTitle: session.title,
        };

        set((state) => ({
          vaultItems: [newItem, ...state.vaultItems],
        }));
      },

      savePDFRecordToVault: (sessionId) => {
        const { sessions } = get();
        const session = sessions.find((s) => s.id === sessionId);
        if (!session) return;

        const newItem: VaultItem = {
          id: crypto.randomUUID(),
          type: 'pdf',
          title: `${session.title}.pdf`,
          timestamp: Date.now(),
          chatSessionId: session.id,
          chatSessionTitle: session.title,
          messages: [...session.messages]
        };

        set((state) => ({
          vaultItems: [newItem, ...state.vaultItems],
        }));
      },

      removeFromVault: (itemId) => {
        set((state) => ({
          vaultItems: state.vaultItems.filter((item) => item.id !== itemId),
        }));
      },

      renameVaultItem: (itemId, newTitle) => {
        set((state) => ({
          vaultItems: state.vaultItems.map((item) =>
            item.id === itemId ? { ...item, title: newTitle } : item
          ),
        }));
      },

      toggleMessageSelection: (messageId) => {
        set((state) => ({
          selectedMessages: state.selectedMessages.includes(messageId)
            ? state.selectedMessages.filter((id) => id !== messageId)
            : [...state.selectedMessages, messageId],
        }));
      },

      clearMessageSelection: () => {
        set({ selectedMessages: [] });
      },
    }),
    {
      name: 'orbit-workspace-store',
      partialize: (state) => ({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
        flowMode: state.flowMode,
        selectedIndependentAgents: state.selectedIndependentAgents,
        sidebarCollapsed: state.sidebarCollapsed,
        darkMode: state.darkMode,
        apiKeys: state.apiKeys,
        projects: state.projects,
        activeProjectId: state.activeProjectId,
        vaultItems: state.vaultItems,
      }),
      merge: (persistedState: any, currentState) => {
        const merged = { ...currentState, ...persistedState };
        const validAgents = ['llama33', 'deepseekr1', 'qwen25coder', 'gemini25flash', 'gemma2'];
        if (merged.selectedIndependentAgents) {
          merged.selectedIndependentAgents = merged.selectedIndependentAgents.filter((id: any) =>
            validAgents.includes(id)
          );
          if (merged.selectedIndependentAgents.length === 0) {
            merged.selectedIndependentAgents = ['llama33', 'gemini25flash'];
          }
        }

        // Projects migration logic
        if (!merged.projects || merged.projects.length === 0) {
          merged.projects = [
            {
              id: 'general',
              name: 'General',
              createdAt: Date.now()
            }
          ];
          merged.activeProjectId = 'general';
        }

        if (merged.sessions) {
          merged.sessions = merged.sessions.map((s: any) => {
            if (!s.projectId) {
              return { ...s, projectId: 'general' };
            }
            return s;
          });
        }

        if (!merged.vaultItems) {
          merged.vaultItems = [];
        }

        return merged;
      },
    }
  )
);
