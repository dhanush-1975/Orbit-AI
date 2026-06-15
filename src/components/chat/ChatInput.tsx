'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useOrbitStore } from '../../lib/store';
import { ArrowUp, Sparkles, Terminal, Brain, Compass, HelpCircle, Mic, MicOff } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ChatInputProps {
  onSendMessage: (text: string) => void;
  isThinking: boolean;
}

export default function ChatInput({ onSendMessage, isThinking }: ChatInputProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const initialInputRef = useRef<string>('');
  
  const { sessions, activeSessionId, flowMode, selectedIndependentAgents } = useOrbitStore();
  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const messages = activeSession ? activeSession.messages : [];

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, []);

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser. Please try using Google Chrome or Microsoft Edge.");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
      setIsListening(false);
      return;
    }

    // Capture the existing input so we append to it
    initialInputRef.current = input;

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        
        // Format spacing cleanly
        const spacing = initialInputRef.current && !initialInputRef.current.endsWith(' ') ? ' ' : '';
        setInput(initialInputRef.current + spacing + transcript);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition warning:', event.error);
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      console.warn('Failed to start voice input:', err);
      setIsListening(false);
    }
  };
  
  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [input]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isThinking) return;

    // Automatically stop voice recognition when sending
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      setIsListening(false);
    }

    onSendMessage(input.trim());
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

  // Extract smart follow-up chips based on last message content
  const getFollowUpChips = (): string[] => {
    if (messages.length === 0) return [];
    
    // Find last assistant message
    const lastAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');
    if (!lastAssistantMessage || !lastAssistantMessage.content) return [];

    const content = lastAssistantMessage.content.toLowerCase();

    // 1. Coding-focused response
    if (content.includes('```') || content.includes('code') || content.includes('function') || content.includes('api')) {
      return [
        "Write unit tests for this code",
        "Add robust error handling",
        "Refactor to optimize performance",
        "Explain how this works step-by-step"
      ];
    }

    // 2. Comparison/Research-focused response
    if (content.includes('compare') || content.includes('vs') || content.includes('research') || content.includes('options')) {
      return [
        "Create a pros and cons comparison table",
        "Explain security risks of each",
        "What is the industry consensus in 2026?",
        "Provide a quick summary for non-tech users"
      ];
    }

    // 3. Design/Creative/Business outline
    if (content.includes('design') || content.includes('marketing') || content.includes('plan') || content.includes('slide')) {
      return [
        "Suggest a color palette & typography",
        "Draft a short elevator pitch based on this",
        "What are the launch milestones?",
        "Identify potential competitors"
      ];
    }

    // Default general follow-ups
    return [
      "Can you elaborate on this point?",
      "Give me a practical example of this",
      "What are the main drawbacks?",
      "Summarize this into 3 bullet points"
    ];
  };

  const chips = getFollowUpChips();

  const handleChipClick = (chipText: string) => {
    setInput(chipText);
    textareaRef.current?.focus();
  };

  if (!activeSessionId) return null;

  return (
    <div className="border-t border-border bg-background/80 backdrop-blur-md px-6 py-4 space-y-3 shrink-0 z-20">
      {/* 1. SMART CHIPS */}
      {!isThinking && chips.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none select-none max-w-4xl mx-auto">
          {chips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleChipClick(chip)}
              className="shrink-0 px-3 py-1.5 bg-surface hover:bg-surface/80 hover:border-border-strong border border-border text-[11px] font-semibold text-ink2 rounded-full transition-all active:scale-95"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* 2. CHAT TEXTAREA CONTAINER */}
      <form onSubmit={handleSubmit} className="relative max-w-4xl mx-auto">
        <div className="flex flex-col bg-surface border border-border focus-within:border-accent/40 rounded-2xl p-1.5 transition-all shadow-sm">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isThinking ? "Agents are working..." : "Orbit your prompt..."}
            disabled={isThinking}
            className="w-full px-3.5 py-2.5 bg-transparent border-0 text-xs text-ink placeholder-ink3 focus:outline-none resize-none min-h-[40px] max-h-[180px] leading-relaxed scrollbar-thin"
          />

          <div className="flex items-center justify-between px-3 pb-1.5 select-none">
            {/* Input helpers: active mode indicator */}
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-bold text-ink3 uppercase tracking-wider">
                {flowMode === 'free-flow' ? 'Free Flow Classifier Ready' : `${selectedIndependentAgents.length} Agents Selected`}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              {/* Mic Button */}
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={isThinking}
                className={cn(
                  "p-2 rounded-xl transition-all flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
                  isListening
                    ? "orbit-voice bg-accent text-white"
                    : "bg-black/5 dark:bg-white/5 text-ink3 hover:bg-black/10 dark:hover:bg-white/10"
                )}
                title={isListening ? "Stop listening" : "Start voice typing"}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className={cn(
                  "p-2 rounded-xl transition-all flex items-center justify-center cursor-pointer",
                  input.trim() && !isThinking
                    ? "bg-accent hover:bg-accent/90 text-white shadow"
                    : "bg-black/5 dark:bg-white/5 text-ink3 cursor-not-allowed"
                )}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
