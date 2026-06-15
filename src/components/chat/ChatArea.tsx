'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useOrbitStore } from '../../lib/store';
import { OrbitLogo } from '../logo/OrbitLogo';
import MessageBubble from './MessageBubble';
import { Sparkles, Brain, Compass, Terminal, ArrowDown, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import OrbitLoader, { SynthesisLoader } from '../ui/OrbitLoader';

interface ChatAreaProps {
  isThinking: boolean;
  onSelectPrompt: (text: string) => void;
}

export default function ChatArea({ isThinking, onSelectPrompt }: ChatAreaProps) {
  const { 
    sessions, 
    activeSessionId, 
    activeBranchId,
    selectedMessages,
    saveMultipleResponsesToVault,
    clearMessageSelection,
    flowMode
  } = useOrbitStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const messages = activeSession ? activeSession.messages : [];

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Close search when active session changes
  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery('');
  }, [activeSessionId]);

  // Global search keyboard shortcuts and events
  useEffect(() => {
    const openSearch = () => {
      setSearchOpen(true);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    };

    const keyboardHandler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => {
          searchInputRef.current?.focus();
        }, 50);
      }

      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
      }
    };

    window.addEventListener('orbit-search-open', openSearch);
    window.addEventListener('keydown', keyboardHandler);

    return () => {
      window.removeEventListener('orbit-search-open', openSearch);
      window.removeEventListener('keydown', keyboardHandler);
    };
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  const starterPrompts = [
    {
      title: "Write an API route",
      desc: "Implement a TypeScript service with Zod schema validation",
      icon: Terminal,
      color: "text-[#BF360C] bg-[#FBE9E7]/60",
      prompt: "Write a complete TypeScript function and API route to fetch data from an external API, with robust Zod validation schema and detailed error handling."
    },
    {
      title: "Research Edge WebSockets",
      desc: "Compare latency and server state across cloud hosts",
      icon: Compass,
      color: "text-[#1E40AF] bg-[#DBEAFE]/60",
      prompt: "Compare WebSocket support on Edge middleware platforms (like Vercel Edge, Cloudflare Workers) versus traditional Node servers. Highlight latency, horizontal scale, and session persistence."
    },
    {
      title: "Design a Pitch Deck",
      desc: "Create an outline for a SaaS tool startup idea",
      icon: Sparkles,
      color: "text-[#166534] bg-[#DCFCE7]/60",
      prompt: "I want to pitch a SaaS startup for multi-agent workflows. Help me design a 10-slide outline for the pitch deck, focusing on target audience, agent orchestration value proposition, and business model."
    },
    {
      title: "Nuanced Logic Analysis",
      desc: "Solve a complex architectural riddle from first principles",
      icon: Brain,
      color: "text-[#4527A0] bg-[#EDE7F6]/60",
      prompt: "Analyze the developer overhead versus operational complexity of WebSockets versus SSE (Server-Sent Events) for real-time streaming in serverless systems."
    }
  ];

  if (!activeSessionId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-background">
        <p className="text-sm text-ink3">Select or create a workspace from the sidebar to begin.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 flex flex-col relative" ref={scrollRef}>
      {searchOpen && (
        <div className="sticky top-0 z-50 mb-4 max-w-4xl w-full mx-auto shrink-0 animate-in slide-in-from-top-2 duration-200">
          <div className="bg-surface/95 border border-border-strong rounded-2xl shadow-xl p-3.5 flex items-center gap-3 backdrop-blur-md">
            <Search className={cn("w-4 h-4 text-ink3 shrink-0", searchQuery ? "animate-spin text-accent" : "")} />
            <input
              ref={searchInputRef}
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search in current chat..."
              className="flex-1 bg-transparent outline-none text-sm text-ink placeholder-ink3"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-ink3 hover:text-ink px-1.5 py-0.5 rounded hover:bg-black/5 dark:hover:bg-white/5 transition-colors mr-1 font-medium cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery('');
              }}
              className="text-ink3 hover:text-ink hover:bg-black/5 dark:hover:bg-white/5 p-1 rounded-lg transition-colors shrink-0 cursor-pointer"
              title="Close search (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {messages.length === 0 ? (
        // EMPTY STATE HERO
        <div className="flex-1 flex flex-col items-center justify-center max-w-3xl mx-auto py-12 px-4 select-none">
          {/* Animated Hero Logo */}
          <div className="mb-6 relative flex items-center justify-center">
            <div className="absolute inset-0 bg-accent/5 blur-2xl rounded-full w-24 h-24 -z-10 animate-pulse"></div>
            <OrbitLogo size={56} thinking={false} />
          </div>

          <h1 className="text-3xl font-extrabold text-ink tracking-tight mb-2">
            Orbit AI Workspace
          </h1>
          <p className="text-md text-ink2 italic mb-8 font-medium">
            "Everything revolves around your idea"
          </p>

          {/* Quick Explanatory Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-10 text-left">
            <div className="p-4 bg-surface/50 border border-border rounded-2xl">
              <h3 className="font-bold text-sm text-ink mb-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-ping"></span>
                Free Flow Mode
              </h3>
              <p className="text-xs text-ink2 leading-relaxed">
                Type normally. The workspace automatically classifies your task and routes it to 2-4 appropriate, specialized models in parallel, synthesizing one final unified answer.
              </p>
            </div>
            <div className="p-4 bg-surface/50 border border-border rounded-2xl">
              <h3 className="font-bold text-sm text-ink mb-1 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-flame animate-pulse"></span>
                Independent Flow Mode
              </h3>
              <p className="text-xs text-ink2 leading-relaxed">
                Manually control which models respond in the sidebar (GPT-4o, Claude, Gemini, DeepSeek). Inspect individual streams side-by-side or read the Synthesizer output.
              </p>
            </div>
          </div>

          {/* Prompt Starters */}
          <div className="w-full text-left">
            <p className="text-xs font-bold text-ink3 uppercase tracking-wider mb-3 px-1">
              Select a starter prompt
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
              {starterPrompts.map((p, idx) => {
                const Icon = p.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => onSelectPrompt(p.prompt)}
                    className="flex items-start gap-3.5 p-4 rounded-2xl bg-surface border border-border hover:border-border-strong hover:bg-surface/70 transition-all text-left group"
                  >
                    <div className={cn("p-2 rounded-xl shrink-0 transition-transform group-hover:scale-110", p.color)}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-ink mb-0.5 group-hover:text-accent transition-colors">
                        {p.title}
                      </h4>
                      <p className="text-[11px] text-ink3 leading-normal">
                        {p.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        // MESSAGES STREAM
        <div className="max-w-4xl w-full mx-auto space-y-6 pb-20">
          {(() => {
            const filtered = messages.filter((msg) =>
              searchQuery
                ? msg.content.toLowerCase().includes(searchQuery.toLowerCase())
                : true
            );
            if (filtered.length === 0) {
              return (
                <div className="py-12 text-center text-ink3 text-sm border border-dashed border-border rounded-2xl bg-surface/30">
                  No messages match "{searchQuery}"
                </div>
              );
            }
            return filtered.map((message) => (
              <MessageBubble 
                key={message.id} 
                message={message} 
                isThinking={isThinking && messages[messages.length - 1].id === message.id}
              />
            ));
          })()}
          {isThinking && !searchQuery && (
            <div className="flex justify-center py-6 animate-in fade-in duration-300">
              {flowMode === 'free-flow' ? <OrbitLoader /> : <SynthesisLoader />}
            </div>
          )}
        </div>
      )}

      {/* FLOATING BULK ACTIONS FOR SELECTED MESSAGES */}
      {selectedMessages.length > 0 && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 bg-accent/95 backdrop-blur border border-accent/20 px-5 py-3 rounded-2xl shadow-xl flex items-center gap-4 animate-in fade-in slide-in-from-bottom-5 duration-200">
          <span className="text-xs font-bold text-white shrink-0">
            {selectedMessages.length} message{selectedMessages.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const title = prompt("Enter a title for this saved response collection:", `Saved Collection (${new Date().toLocaleDateString()})`);
                if (title !== null) {
                  saveMultipleResponsesToVault(selectedMessages, title.trim());
                }
              }}
              className="text-[11px] px-3.5 py-1.5 rounded-xl bg-white text-accent hover:bg-white/95 font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <span>Save to Vault</span>
            </button>
            <button
              onClick={clearMessageSelection}
              className="text-[11px] px-3 py-1.5 rounded-xl border border-white/30 text-white hover:bg-white/10 font-bold transition-all cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
