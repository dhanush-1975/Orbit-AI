'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../../types';
import { useOrbitStore } from '../../lib/store';
import { AgentTag } from '../logo/OrbitLogo';
import { 
  Pin, 
  GitBranch, 
  Copy, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  Star, 
  LayoutGrid, 
  MessageSquare,
  Sparkles,
  GitMerge,
  Circle,
  CheckCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface MessageBubbleProps {
  message: Message;
  isThinking?: boolean;
}

export default function MessageBubble({ message, isThinking }: MessageBubbleProps) {
  const { 
    togglePinMessage, 
    createBranch, 
    switchMessageVersion, 
    activeBranchId,
    switchBranchMessageVersion,
    vaultItems,
    selectedMessages,
    saveResponseToVault,
    removeFromVault,
    toggleMessageSelection
  } = useOrbitStore();

  const isSaved = vaultItems ? vaultItems.some((item) => item.id === message.id) : false;
  const isSelected = selectedMessages ? selectedMessages.includes(message.id) : false;

  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'synthesized' | 'comparison'>('synthesized');
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedText, setSelectedText] = useState('');
  const [branchNameInput, setBranchNameInput] = useState(false);
  const [branchName, setBranchName] = useState('');

  const bubbleRef = useRef<HTMLDivElement>(null);

  const isAssistant = message.role === 'assistant';
  const versions = message.versions || [];
  const activeVer = message.activeVersion !== undefined ? message.activeVersion : 0;
  
  // Format versions display (e.g., v1, v2)
  const hasMultipleVersions = versions.length > 1;

  // Handle version switching
  const handlePrevVersion = () => {
    if (activeVer > 0) {
      if (message.parentBranchId) {
        switchBranchMessageVersion(message.parentBranchId, message.id, activeVer - 1);
      } else {
        switchMessageVersion(message.id, activeVer - 1);
      }
    }
  };

  const handleNextVersion = () => {
    if (activeVer < versions.length - 1) {
      if (message.parentBranchId) {
        switchBranchMessageVersion(message.parentBranchId, message.id, activeVer + 1);
      } else {
        switchMessageVersion(message.id, activeVer + 1);
      }
    }
  };

  // Copy message contents
  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Selection tooltip trigger
  const handleTextSelection = () => {
    if (!isAssistant) return;
    const selection = window.getSelection();
    if (!selection) return;
    
    const text = selection.toString().trim();
    if (text.length > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      // Calculate position relative to viewport / overlay
      setTooltipPosition({
        x: rect.left + rect.width / 2 + window.scrollX,
        y: rect.top - 40 + window.scrollY
      });
      setSelectedText(text);
    } else {
      setTooltipPosition(null);
      setSelectedText('');
      setBranchNameInput(false);
    }
  };

  // Clear selection tooltip
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (bubbleRef.current && !bubbleRef.current.contains(e.target as Node)) {
        setTooltipPosition(null);
        setBranchNameInput(false);
      }
    };
    document.addEventListener('mousedown', handleDocumentClick);
    return () => document.removeEventListener('mousedown', handleDocumentClick);
  }, []);

  const triggerBranchFromSelection = () => {
    setBranchNameInput(true);
    // prefill branch name based on selection
    setBranchName(selectedText.slice(0, 20) + ' branch');
  };

  const submitBranchCreation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) return;

    createBranch(message.id, branchName.trim(), selectedText);
    setTooltipPosition(null);
    setBranchNameInput(false);
    setBranchName('');
    setSelectedText('');
  };

  // Basic Parser for Markdown, Code Blocks, and GitHub alerts
  const formatMarkdown = (text: string) => {
    if (!text) return '';

    // Split into lines/blocks
    const paragraphs = text.split('\n');
    let inCodeBlock = false;
    let codeBlockContent: string[] = [];
    let codeLanguage = '';
    const renderedElements: React.ReactNode[] = [];

    paragraphs.forEach((line, idx) => {
      // 1. Code Block detection
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          // close block
          inCodeBlock = false;
          renderedElements.push(
            <div key={`code-${idx}`} className="my-4 rounded-xl overflow-hidden border border-[#2D2A26] bg-[#0F0E0C] text-sm">
              <div className="flex justify-between items-center px-4 py-2 bg-[#1E1C19] border-b border-[#2D2A26] text-xs text-[#9A9690] font-mono select-none">
                <span>{codeLanguage || 'code'}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(codeBlockContent.join('\n'));
                  }}
                  className="flex items-center gap-1 hover:text-white transition-colors"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </button>
              </div>
              <pre className="p-4 overflow-x-auto font-mono text-[#FAF7F2] leading-relaxed">
                <code>{codeBlockContent.join('\n')}</code>
              </pre>
            </div>
          );
          codeBlockContent = [];
          codeLanguage = '';
        } else {
          // start block
          inCodeBlock = true;
          codeLanguage = line.trim().slice(3);
        }
        return;
      }

      if (inCodeBlock) {
        codeBlockContent.push(line);
        return;
      }

      // 2. Alert blocks
      // > [!WARNING]
      // > Content...
      if (line.trim().startsWith('>')) {
        const cleanAlert = line.replace(/^>\s*/, '').trim();
        const alertTypeMatch = cleanAlert.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);

        if (alertTypeMatch) {
          const alertType = alertTypeMatch[1].toUpperCase();
          const alertContent = cleanAlert.replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/, '').trim();
          
          let alertClass = 'bg-accent/5 border-accent text-accent';
          let alertTitle = 'Note';
          
          if (alertType === 'WARNING') {
            alertClass = 'bg-amber-500/5 border-amber-500 text-amber-600 dark:text-amber-500';
            alertTitle = 'Warning';
          } else if (alertType === 'IMPORTANT') {
            alertClass = 'bg-red-500/5 border-red-500 text-red-600 dark:text-red-500';
            alertTitle = 'Important';
          } else if (alertType === 'TIP') {
            alertClass = 'bg-emerald-500/5 border-emerald-500 text-emerald-600 dark:text-emerald-500';
            alertTitle = 'Tip';
          } else if (alertType === 'CAUTION') {
            alertClass = 'bg-rose-500/5 border-rose-500 text-rose-600 dark:text-rose-500';
            alertTitle = 'Caution';
          }

          renderedElements.push(
            <div key={`alert-${idx}`} className={cn("my-4 p-4 border-l-4 rounded-r-xl text-xs leading-relaxed", alertClass)}>
              <span className="font-bold uppercase tracking-wider block mb-1">{alertTitle}</span>
              <div>{parseInlineMarkdown(alertContent)}</div>
            </div>
          );
          return;
        }
      }

      // 3. Regular Headings
      if (line.startsWith('### ')) {
        renderedElements.push(
          <h4 key={idx} className="text-sm font-bold text-ink mt-4 mb-2">
            {parseInlineMarkdown(line.slice(4))}
          </h4>
        );
        return;
      }
      if (line.startsWith('## ')) {
        renderedElements.push(
          <h3 key={idx} className="text-base font-bold text-ink mt-5 mb-2.5">
            {parseInlineMarkdown(line.slice(3))}
          </h3>
        );
        return;
      }
      if (line.startsWith('# ')) {
        renderedElements.push(
          <h2 key={idx} className="text-lg font-extrabold text-ink mt-6 mb-3">
            {parseInlineMarkdown(line.slice(2))}
          </h2>
        );
        return;
      }

      // 4. Bullet lists
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        const itemText = line.trim().slice(2);
        renderedElements.push(
          <ul key={idx} className="list-disc pl-5 my-1.5 text-xs text-ink2 space-y-1">
            <li>{parseInlineMarkdown(itemText)}</li>
          </ul>
        );
        return;
      }

      // 5. Numbered lists
      const numberListMatch = line.trim().match(/^(\d+)\.\s(.*)/);
      if (numberListMatch) {
        const itemText = numberListMatch[2];
        renderedElements.push(
          <ol key={idx} className="list-decimal pl-5 my-1.5 text-xs text-ink2 space-y-1">
            <li value={parseInt(numberListMatch[1])}>{parseInlineMarkdown(itemText)}</li>
          </ol>
        );
        return;
      }

      // 6. Plain line block
      if (line.trim() === '') {
        renderedElements.push(<div key={idx} className="h-2" />);
      } else {
        renderedElements.push(
          <p key={idx} className="my-1.5 text-xs text-ink2 leading-relaxed">
            {parseInlineMarkdown(line)}
          </p>
        );
      }
    });

    return renderedElements;
  };

  // Helper to parse bold, italics, code snippet tags in lines
  const parseInlineMarkdown = (line: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    let currentIndex = 0;

    // Bold text (**text**) & Code tags (`code`) regex
    const regex = /(\*\*.*?\*\*|`.*?`)/g;
    let match;

    while ((match = regex.exec(line)) !== null) {
      const matchIndex = match.index;
      const matchText = match[0];

      // Add text before match
      if (matchIndex > currentIndex) {
        parts.push(line.slice(currentIndex, matchIndex));
      }

      if (matchText.startsWith('**') && matchText.endsWith('**')) {
        parts.push(
          <strong key={matchIndex} className="font-bold text-ink">
            {matchText.slice(2, -2)}
          </strong>
        );
      } else if (matchText.startsWith('`') && matchText.endsWith('`')) {
        parts.push(
          <code key={matchIndex} className="px-1.5 py-0.5 bg-surface border border-border rounded font-mono text-[11px] text-flame">
            {matchText.slice(1, -1)}
          </code>
        );
      }

      currentIndex = regex.lastIndex;
    }

    if (currentIndex < line.length) {
      parts.push(line.slice(currentIndex));
    }

    return parts;
  };

  return (
    <div
      ref={bubbleRef}
      className={cn(
        "flex flex-col w-full relative transition-all duration-300",
        message.role === 'user' ? "items-end" : "items-start"
      )}
    >
      {/* PIN STAR STRIP */}
      {isAssistant && message.isPinned && (
        <div className="w-full max-w-3xl bg-pin/10 border-t border-x border-pin/30 rounded-t-2xl py-1 px-4 flex items-center gap-1.5 text-[10px] font-bold text-pin select-none">
          <Star className="w-3.5 h-3.5 fill-current animate-pulse" />
          <span>PINNED INSIGHT</span>
        </div>
      )}

      {/* CHAT BUBBLE BOX */}
      <div
        className={cn(
          "max-w-3xl w-full p-4 md:p-5 rounded-2xl border transition-all duration-300 relative shadow-sm",
          message.role === 'user'
            ? "bg-accent/5 border-accent/20 text-ink rounded-tr-sm"
            : cn(
                "bg-surface/30 border-border text-ink rounded-tl-sm",
                message.isPinned ? "border-pin/30 rounded-t-none" : ""
              )
        )}
      >
        {/* ASSISTANT UTILITY TOP BAR (TABS + AGENT TAG) */}
        {isAssistant && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 mb-3.5 border-b border-border select-none">
            <div className="flex items-center gap-2">
              <AgentTag agentId={message.agent || 'synth'} size="sm" />
              {hasMultipleVersions && (
                <span className="text-[10px] bg-black/5 dark:bg-white/5 text-ink3 px-2 py-0.5 rounded font-mono">
                  version {activeVer + 1} of {versions.length}
                </span>
              )}
            </div>

            {/* If has multiple agent responses (Independent Mode) */}
            {message.agentResponses && Object.keys(message.agentResponses).length > 0 && (
              <div className="flex bg-background border border-border p-0.5 rounded-lg shrink-0">
                <button
                  onClick={() => setActiveTab('synthesized')}
                  className={cn(
                    "flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all",
                    activeTab === 'synthesized'
                      ? "bg-surface text-accent shadow-sm border border-border"
                      : "text-ink3 hover:text-ink2"
                  )}
                >
                  <GitMerge className="w-3 h-3" />
                  <span>Synthesized</span>
                </button>
                <button
                  onClick={() => setActiveTab('comparison')}
                  className={cn(
                    "flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all",
                    activeTab === 'comparison'
                      ? "bg-surface text-accent shadow-sm border border-border"
                      : "text-ink3 hover:text-ink2"
                  )}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>Side-by-Side</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* BUBBLE CONTENT DISPLAY */}
        <div 
          className="text-xs leading-relaxed overflow-x-auto text-ink selection:bg-accent/20"
          onMouseUp={handleTextSelection}
        >
          {message.role === 'user' ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            // ASSISTANT RENDER
            <div>
              {activeTab === 'synthesized' ? (
                // Display synthesized message (or versioned synthesized message)
                formatMarkdown(message.content)
              ) : (
                // Display side-by-side agent outputs
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  {Object.keys(message.agentResponses || {}).map((agentKey) => {
                    const agentRes = message.agentResponses?.[agentKey];
                    return (
                      <div key={agentKey} className="p-3 bg-background border border-border rounded-xl flex flex-col">
                        <div className="pb-2 mb-2 border-b border-border flex justify-between items-center">
                          <AgentTag agentId={agentKey as any} size="sm" />
                          {!agentRes?.isComplete && (
                            <span className="text-[9px] text-accent animate-pulse font-medium">streaming...</span>
                          )}
                        </div>
                        <div className="text-xs text-ink2 leading-relaxed whitespace-pre-wrap break-words min-h-[50px]">
                          {agentRes?.content ? formatMarkdown(agentRes.content) : <span className="text-ink3 italic">Awaiting response...</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM ACTION BAR */}
        {isAssistant && (
          <div className="flex items-center justify-between border-t border-border/80 pt-3 mt-4 select-none">
            {/* Version Switcher Controls */}
            <div className="flex items-center gap-1">
              {hasMultipleVersions && (
                <>
                  <button
                    onClick={handlePrevVersion}
                    disabled={activeVer === 0}
                    className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-35 disabled:cursor-not-allowed text-ink3"
                    title="Previous version"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px] text-ink3 font-mono">
                    v{activeVer + 1}
                  </span>
                  <button
                    onClick={handleNextVersion}
                    disabled={activeVer === versions.length - 1}
                    className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-35 disabled:cursor-not-allowed text-ink3"
                    title="Next version"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>

            {/* Standard actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-ink2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                title="Copy response"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              
              <button
                onClick={() => {
                  // Open inline branch-name input modal instead of using prompt()
                  setBranchNameInput(true);
                  setBranchName((message.content || '').slice(0, 20) + ' branch');
                }}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-ink2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                title="Branch conversation"
              >
                <GitBranch className="w-3 h-3 text-branch" />
                <span>Branch</span>
              </button>

              <button
                onClick={() => togglePinMessage(message.id)}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-ink2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                title="Pin insight"
              >
                <Pin className={cn("w-3 h-3", message.isPinned ? "text-pin fill-current" : "")} />
                <span>{message.isPinned ? 'Pinned' : 'Pin'}</span>
              </button>

              <button
                onClick={() => {
                  if (isSaved) {
                    removeFromVault(message.id);
                  } else {
                    const customTitle = prompt("Enter a name for this saved response (or cancel for default):");
                    if (customTitle !== null) {
                      saveResponseToVault(message.id, customTitle.trim() || undefined);
                    }
                  }
                }}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-ink2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                title={isSaved ? "Remove from Vault" : "Save response to Vault"}
              >
                <Star className={cn("w-3.5 h-3.5", isSaved ? "text-yellow-500 fill-current" : "")} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                onClick={() => toggleMessageSelection(message.id)}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold text-ink2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                title={isSelected ? "Deselect message" : "Select message for bulk actions"}
              >
                {isSelected ? (
                  <CheckCircle className="w-3.5 h-3.5 text-accent fill-accent/10" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-ink3" />
                )}
                <span>{isSelected ? 'Selected' : 'Select'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FLOATING TEXT SELECTION BRANCH TOOLTIP */}
      {tooltipPosition && (
        <div
          style={{
            position: 'absolute',
            left: `${tooltipPosition.x}px`,
            top: `${tooltipPosition.y}px`,
            transform: 'translateX(-50%)',
            zIndex: 100
          }}
          className="bg-black text-white dark:bg-white dark:text-black shadow-xl rounded-xl p-2 select-none"
        >
          {!branchNameInput ? (
            <button
              onClick={triggerBranchFromSelection}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold hover:bg-white/10 dark:hover:bg-black/10 rounded-lg transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5 text-teal-500" />
              <span>Branch Selection</span>
            </button>
          ) : (
            <form onSubmit={submitBranchCreation} className="flex items-center gap-1.5 p-0.5">
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Branch name..."
                autoFocus
                className="px-2 py-1 text-xs bg-white/10 dark:bg-black/10 rounded text-white dark:text-black border border-white/20 dark:border-black/20 focus:outline-none w-32"
              />
              <button
                type="submit"
                className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold transition-all"
              >
                Create
              </button>
            </form>
          )}
        </div>
      )}

      {/* INLINE BRANCH NAME MODAL (fallback when no selection) */}
      {branchNameInput && !tooltipPosition && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="bg-background border border-border rounded-2xl p-4 shadow-xl w-full max-w-sm">
            <form onSubmit={submitBranchCreation} className="flex items-center gap-2">
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Branch name..."
                autoFocus
                className="flex-1 px-3 py-2 text-sm bg-transparent border border-border rounded text-ink placeholder-ink3 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-branch text-white rounded font-bold"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => { setBranchNameInput(false); setBranchName(''); }}
                className="px-3 py-2 bg-black/5 dark:bg-white/5 rounded"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
