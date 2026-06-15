import { useState } from 'react';
import { useOrbitStore } from '../lib/store';
import { classifyTask } from '../lib/agents';
import { Message } from '../types';

export function useChat() {
  const [isThinking, setIsThinking] = useState(false);
  const [activeAgents, setActiveAgents] = useState<string[]>([]);
  
  const {
    sessions,
    activeSessionId,
    activeBranchId,
    flowMode,
    selectedIndependentAgents,
    apiKeys,
    addMessage,
    updateMessage,
    addMessageToBranch,
    updateBranchMessage,
    addMessageVersion,
    addBranchMessageVersion,
  } = useOrbitStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  const sendMessage = async (content: string, overrideBranchId?: string | null) => {
    if (!activeSessionId || !content.trim()) return;

    setIsThinking(true);
    
    // 1. Determine active agents based on Flow Mode
    let agentsToUse: ('llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2')[] = [];
    if (flowMode === 'free-flow') {
      const classification = classifyTask(content);
      agentsToUse = classification.agents;
    } else {
      agentsToUse = selectedIndependentAgents;
    }
    
    setActiveAgents(agentsToUse);

    const isBranch = overrideBranchId !== undefined ? !!overrideBranchId : !!activeBranchId;
    const branchId = overrideBranchId !== undefined ? overrideBranchId : activeBranchId;

    // 2. Add user message
    const userMsg: Omit<Message, 'id' | 'timestamp'> = {
      role: 'user',
      content,
      versions: [content],
      activeVersion: 0,
    };

    if (isBranch && branchId) {
      addMessageToBranch(branchId, userMsg);
    } else {
      addMessage(userMsg);
    }

    // 3. Create placeholder assistant message
    const initialAgentResponses: Record<string, { content: string; isComplete: boolean }> = {};
    agentsToUse.forEach((agent) => {
      initialAgentResponses[agent] = { content: '', isComplete: false };
    });

    const assistantMsg: Omit<Message, 'id' | 'timestamp'> = {
      role: 'assistant',
      content: '',
      agent: 'synth', // Synthesized response
      versions: [''],
      activeVersion: 0,
      agentResponses: initialAgentResponses,
      selectedView: 'synthesized',
    };

    let assistantMsgId = '';
    if (isBranch && branchId) {
      assistantMsgId = addMessageToBranch(branchId, assistantMsg);
    } else {
      assistantMsgId = addMessage(assistantMsg);
    }

    // 4. Assemble session messages for LLM context
    let contextMessages: { role: string; content: string }[] = [];
    if (isBranch && branchId) {
      const branch = activeSession?.branches[branchId];
      if (branch) {
        // Map messages up to current (exclude the placeholder we just created)
        contextMessages = branch.messages
          .filter((m) => m.id !== assistantMsgId)
          .map((m) => ({
            role: m.role,
            content: m.content,
          }));
      }
    } else {
      if (activeSession) {
        contextMessages = activeSession.messages
          .filter((m) => m.id !== assistantMsgId)
          .map((m) => ({
            role: m.role,
            content: m.content,
          }));
      }
    }
    // Append current user message if not already included due to state snapshot lags
    if (contextMessages.length === 0 || contextMessages[contextMessages.length - 1].content !== content) {
      contextMessages.push({ role: 'user', content });
    }

    try {
      // 5. Invoke API
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: contextMessages,
          agents: agentsToUse,
          flowMode,
          apiKeys,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader from response stream');

      const decoder = new TextDecoder();
      let buffer = '';
      
      // Keep track of accumulated content locally to update store efficiently
      let synthContent = '';
      const localAgentResponses = { ...initialAgentResponses };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine) continue;

          // Parse SSE event and data
          const eventParts = cleanLine.split('\n');
          let event = 'message';
          let dataStr = '';

          for (const part of eventParts) {
            if (part.startsWith('event:')) {
              event = part.substring(6).trim();
            } else if (part.startsWith('data:')) {
              dataStr = part.substring(5).trim();
            }
          }

          if (!dataStr) continue;

          try {
            const data = JSON.parse(dataStr);

            switch (event) {
              case 'agent_start': {
                // Agent started generating
                break;
              }

              case 'agent_chunk': {
                const { agent, chunk } = data;
                if (localAgentResponses[agent]) {
                  localAgentResponses[agent] = {
                    content: localAgentResponses[agent].content + chunk,
                    isComplete: false,
                  };

                  if (isBranch && branchId) {
                    updateBranchMessage(branchId, assistantMsgId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  } else {
                    updateMessage(assistantMsgId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  }
                }
                break;
              }

              case 'agent_end': {
                const { agent } = data;
                if (localAgentResponses[agent]) {
                  localAgentResponses[agent] = {
                    ...localAgentResponses[agent],
                    isComplete: true,
                  };

                  if (isBranch && branchId) {
                    updateBranchMessage(branchId, assistantMsgId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  } else {
                    updateMessage(assistantMsgId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  }
                }
                break;
              }

              case 'synth_start': {
                // Synthesizer started. We keep isThinking as true to show the loader
                // until the first chunk of text actually arrives.
                break;
              }

              case 'synth_chunk': {
                const { chunk } = data;
                synthContent += chunk;
                
                // Turn off loader now that content is starting to stream
                setIsThinking(false);

                if (isBranch && branchId) {
                  updateBranchMessage(branchId, assistantMsgId, {
                    content: synthContent,
                    versions: [synthContent],
                    activeVersion: 0,
                  });
                } else {
                  updateMessage(assistantMsgId, {
                    content: synthContent,
                    versions: [synthContent],
                    activeVersion: 0,
                  });
                }
                break;
              }

              case 'synth_end': {
                // Synthesis complete
                break;
              }
            }
          } catch (e) {
            console.error('Error parsing SSE packet:', e, cleanLine);
          }
        }
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMsg = `Error: ${err.message || 'Unable to connect to the agent network.'}`;
      
      if (isBranch && branchId) {
        updateBranchMessage(branchId, assistantMsgId, {
          content: errorMsg,
          versions: [errorMsg],
        });
      } else {
        updateMessage(assistantMsgId, {
          content: errorMsg,
          versions: [errorMsg],
        });
      }
    } finally {
      setIsThinking(false);
      setActiveAgents([]);
    }
  };

  const regenerateMessage = async (messageId: string) => {
    if (!activeSessionId || isThinking) return;

    setIsThinking(true);
    const isBranch = !!activeBranchId;
    const branchId = activeBranchId;

    // Find the message history up to this message
    let contextMessages: { role: string; content: string }[] = [];
    let originalUserMessage = '';

    if (isBranch && branchId) {
      const branch = activeSession?.branches[branchId];
      if (branch) {
        const msgIdx = branch.messages.findIndex((m) => m.id === messageId);
        if (msgIdx !== -1) {
          // Context is messages before the message we are regenerating
          contextMessages = branch.messages.slice(0, msgIdx).map((m) => ({
            role: m.role,
            content: m.content,
          }));
          // Find the last user message before this assistant message
          const lastUser = branch.messages.slice(0, msgIdx).reverse().find((m) => m.role === 'user');
          originalUserMessage = lastUser?.content || '';
        }
      }
    } else {
      if (activeSession) {
        const msgIdx = activeSession.messages.findIndex((m) => m.id === messageId);
        if (msgIdx !== -1) {
          contextMessages = activeSession.messages.slice(0, msgIdx).map((m) => ({
            role: m.role,
            content: m.content,
          }));
          const lastUser = activeSession.messages.slice(0, msgIdx).reverse().find((m) => m.role === 'user');
          originalUserMessage = lastUser?.content || '';
        }
      }
    }

    // Determine agents
    let agentsToUse: ('llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2')[] = [];
    if (flowMode === 'free-flow') {
      const classification = classifyTask(originalUserMessage || 'Regenerate response');
      agentsToUse = classification.agents;
    } else {
      agentsToUse = selectedIndependentAgents;
    }
    setActiveAgents(agentsToUse);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: contextMessages,
          agents: agentsToUse,
          flowMode,
          apiKeys,
        }),
      });

      if (!response.ok) throw new Error(`Server returned ${response.status}`);

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader from response stream');

      const decoder = new TextDecoder();
      let buffer = '';
      let synthContent = '';
      const localAgentResponses: Record<string, { content: string; isComplete: boolean }> = {};
      agentsToUse.forEach((agent) => {
        localAgentResponses[agent] = { content: '', isComplete: false };
      });

      // Clear/Setup for the new version
      if (isBranch && branchId) {
        // We will add a new version to the existing versions array
        const msg = activeSession?.branches[branchId].messages.find((m) => m.id === messageId);
        const nextVersionIndex = msg?.versions?.length || 1;
        
        updateBranchMessage(branchId, messageId, {
          agentResponses: localAgentResponses,
        });
        
        // We add it to versions array and make active
        addBranchMessageVersion(branchId, messageId, '');
      } else {
        const msg = activeSession?.messages.find((m) => m.id === messageId);
        const nextVersionIndex = msg?.versions?.length || 1;

        updateMessage(messageId, {
          agentResponses: localAgentResponses,
        });

        addMessageVersion(messageId, '');
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine) continue;

          const eventParts = cleanLine.split('\n');
          let event = 'message';
          let dataStr = '';

          for (const part of eventParts) {
            if (part.startsWith('event:')) {
              event = part.substring(6).trim();
            } else if (part.startsWith('data:')) {
              dataStr = part.substring(5).trim();
            }
          }

          if (!dataStr) continue;

          try {
            const data = JSON.parse(dataStr);

            switch (event) {
              case 'agent_chunk': {
                const { agent, chunk } = data;
                if (localAgentResponses[agent]) {
                  localAgentResponses[agent] = {
                    content: localAgentResponses[agent].content + chunk,
                    isComplete: false,
                  };

                  if (isBranch && branchId) {
                    updateBranchMessage(branchId, messageId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  } else {
                    updateMessage(messageId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  }
                }
                break;
              }

              case 'agent_end': {
                const { agent } = data;
                if (localAgentResponses[agent]) {
                  localAgentResponses[agent] = {
                    ...localAgentResponses[agent],
                    isComplete: true,
                  };

                  if (isBranch && branchId) {
                    updateBranchMessage(branchId, messageId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  } else {
                    updateMessage(messageId, {
                      agentResponses: { ...localAgentResponses },
                    });
                  }
                }
                break;
              }

              case 'synth_start': {
                // Keep loader active until the first chunk arrives
                break;
              }

              case 'synth_chunk': {
                const { chunk } = data;
                synthContent += chunk;
                
                // Stop loader when content starts streaming
                setIsThinking(false);

                if (isBranch && branchId) {
                  // We must update the active version content
                  const msg = activeSession?.branches[branchId].messages.find((m) => m.id === messageId);
                  if (msg && msg.versions) {
                    const activeVer = msg.versions.length - 1; // latest
                    const updatedVers = [...msg.versions];
                    updatedVers[activeVer] = synthContent;
                    
                    updateBranchMessage(branchId, messageId, {
                      content: synthContent,
                      versions: updatedVers,
                      activeVersion: activeVer,
                    });
                  }
                } else {
                  const msg = activeSession?.messages.find((m) => m.id === messageId);
                  if (msg && msg.versions) {
                    const activeVer = msg.versions.length - 1; // latest
                    const updatedVers = [...msg.versions];
                    updatedVers[activeVer] = synthContent;

                    updateMessage(messageId, {
                      content: synthContent,
                      versions: updatedVers,
                      activeVersion: activeVer,
                    });
                  }
                }
                break;
              }
            }
          } catch (e) {
            console.error('Error parsing SSE chunk:', e);
          }
        }
      }
    } catch (err: any) {
      console.error('Regenerate error:', err);
    } finally {
      setIsThinking(false);
      setActiveAgents([]);
    }
  };

  return {
    sendMessage,
    regenerateMessage,
    isThinking,
    activeAgents,
  };
}
