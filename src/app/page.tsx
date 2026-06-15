'use client';

import React, { useEffect, useState } from 'react';
import { useOrbitStore } from '../lib/store';
import { useChat } from '../hooks/useChat';
import Sidebar from '../components/layout/Sidebar';
import Topbar from '../components/layout/Topbar';
import ChatArea from '../components/chat/ChatArea';
import ChatInput from '../components/chat/ChatInput';
import BranchPanel from '../components/branch/BranchPanel';
import { NeuralOrbitLoader } from '../components/ui/OrbitLoader';
import { cn } from '../lib/utils';

export default function WorkspacePage() {
  const { 
    sessions, 
    activeSessionId, 
    createSession,
    darkMode 
  } = useOrbitStore();

  const { sendMessage, isThinking } = useChat();
  
  const [isMounted, setIsMounted] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    setIsMounted(true);

    // Keep splash loader visible for 1.5s for brand presentation, then start fadeout
    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, 1500);

    // Completely unmount the splash overlay after fadeout transition completes (2.0s total)
    const removeTimer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  // Create a default session if none exist
  useEffect(() => {
    if (sessions.length === 0) {
      createSession();
    }
  }, [sessions, createSession]);

  // Sync dark mode class with state on mount/update
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <div className="h-screen w-screen relative bg-background text-ink overflow-hidden font-sans">
      {/* Main Workspace Frame */}
      {isMounted && (
        <div className="h-screen w-screen flex bg-background text-ink overflow-hidden font-sans">
          {/* Collapsible Sidebar */}
          <Sidebar />

          {/* Main Workspace Column */}
          <div className="flex-1 flex flex-col h-full min-w-0 relative">
            {/* Workspace Title & Settings header */}
            <Topbar />

            {/* Chat Conversation Area */}
            <ChatArea 
              isThinking={isThinking} 
              onSelectPrompt={(text) => sendMessage(text)} 
            />

            {/* Chat input box */}
            <ChatInput 
              onSendMessage={(text) => sendMessage(text)} 
              isThinking={isThinking} 
            />
          </div>

          {/* Isolated Side Branch Panel */}
          <BranchPanel />
        </div>
      )}

      {/* Startup Neural Splash Screen Overlay */}
      {showSplash && (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-background text-ink z-50 transition-opacity duration-500 ease-out",
            fadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
          )}
        >
          <NeuralOrbitLoader />
        </div>
      )}
    </div>
  );
}
