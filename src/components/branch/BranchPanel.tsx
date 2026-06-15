'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useOrbitStore } from '../../lib/store';
import { useChat } from '../../hooks/useChat';
import MessageBubble from '../chat/MessageBubble';
import OrbitLoader from '../ui/OrbitLoader';
import { 
  X, 
  GitBranch, 
  GitMerge, 
  ArrowUp, 
  ChevronRight, 
  CornerDownRight, 
  Maximize2,
  Minimize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

export default function BranchPanel() {
  const { 
    sessions, 
    activeSessionId, 
    activeBranchId, 
    branchPanelOpen, 
    setBranchPanelOpen, 
    selectBranch,
    mergeBranch 
  } = useOrbitStore();

  const { sendMessage, isThinking } = useChat();

  const [input, setInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const activeBranch = activeSession && activeBranchId ? activeSession.branches[activeBranchId] : null;

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  // Scroll to bottom on messages load
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeBranch?.messages, isThinking]);

  if (!branchPanelOpen || !activeBranch) return null;

  // Build breadcrumb steps with IDs
  const breadcrumbSteps: { name: string; id: string | null }[] = [{ name: 'Main', id: null }];
  const ancestors: { name: string; id: string }[] = [];
  let curr = activeBranch;
  
  while (curr) {
    ancestors.unshift({ name: curr.name, id: curr.id });
    if (curr.parentBranchId && activeSession) {
      curr = activeSession.branches[curr.parentBranchId];
    } else {
      break;
    }
  }
  breadcrumbSteps.push(...ancestors);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isThinking) return;
    
    // Send message specifically overriding targeting to this branch
    sendMessage(input.trim(), activeBranch.id);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      className={cn(
        "h-screen flex flex-col bg-surface border-l border-border transition-all duration-300 relative z-20 shadow-2xl",
        isFullscreen ? "w-full md:w-3/4 lg:w-2/3" : "w-full md:w-[450px]"
      )}
    >
      {/* HEADER: Breadcrumbs & Panel Actions */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-border bg-background/50 backdrop-blur shrink-0 select-none">
        {/* Breadcrumb path */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none text-xs text-ink3 pr-2">
          <GitBranch className="w-3.5 h-3.5 text-branch shrink-0" />
          {breadcrumbSteps.map((step, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <ChevronRight className="w-3 h-3 text-ink3/50 shrink-0" />}
              <button
                onClick={() => selectBranch(step.id)}
                className={cn(
                  "hover:text-accent font-semibold transition-colors shrink-0",
                  step.id === activeBranchId ? "text-accent font-bold" : ""
                )}
              >
                {step.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Panel controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Fullscreen Toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-lg text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            title={isFullscreen ? "Minimize panel" : "Maximize panel"}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Close Panel */}
          <button
            onClick={() => setBranchPanelOpen(false)}
            className="p-1.5 rounded-lg text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            title="Close branch panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BRANCH DETAILS / METADATA & MERGE TRIGGER */}
      <div className="bg-background border-b border-border/80 p-3 flex items-center justify-between gap-4 select-none shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-branch"></span>
          <span className="text-[10px] font-bold text-ink2 uppercase tracking-wider">
            Branch Depth: {activeBranch.depth} of 3
          </span>
        </div>

        {/* One-click merge back to main */}
        <button
          onClick={() => mergeBranch(activeBranch.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-branch text-white hover:bg-branch/90 rounded-xl text-[10px] font-bold shadow-sm transition-all"
          title="Merge last response insights into main conversation"
        >
          <GitMerge className="w-3.5 h-3.5" />
          <span>Merge to Main</span>
        </button>
      </div>

      {/* BRANCH MESSAGES CONTAINER */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4" ref={scrollRef}>
        {activeBranch.messages.map((message, idx) => (
          <React.Fragment key={message.id}>
            {idx === 0 && (
              <div className="flex items-center gap-2 px-1 text-[10px] font-semibold text-ink3/80 uppercase select-none">
                <CornerDownRight className="w-3.5 h-3.5 text-branch" />
                <span>Isolated Branch Context</span>
              </div>
            )}
            <MessageBubble 
              message={message} 
              isThinking={isThinking && activeBranch.messages[activeBranch.messages.length - 1].id === message.id}
            />
          </React.Fragment>
        ))}
        {isThinking && (
          <div className="flex justify-center py-4 animate-in fade-in duration-300">
            <OrbitLoader />
          </div>
        )}
      </div>

      {/* BRANCH INPUT BAR */}
      <div className="border-t border-border bg-background/50 backdrop-blur px-4 py-3 shrink-0">
        <form onSubmit={handleSubmit} className="relative">
          <div className="flex flex-col bg-surface border border-border focus-within:border-branch/40 rounded-xl p-1 transition-all shadow-sm">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isThinking ? "Streaming branch..." : "Type follow-up prompt..."}
              disabled={isThinking}
              className="w-full px-2.5 py-2 bg-transparent border-0 text-xs text-ink placeholder-ink3 focus:outline-none resize-none min-h-[36px] max-h-[120px] leading-relaxed scrollbar-thin"
            />
            <div className="flex items-center justify-between px-2 pb-1 select-none">
              <span className="text-[9px] font-semibold text-ink3">
                Branch Context Isolated
              </span>
              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className={cn(
                  "p-1.5 rounded-lg transition-all",
                  input.trim() && !isThinking
                    ? "bg-branch hover:bg-branch/90 text-white shadow"
                    : "bg-black/5 dark:bg-white/5 text-ink3 cursor-not-allowed"
                )}
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
