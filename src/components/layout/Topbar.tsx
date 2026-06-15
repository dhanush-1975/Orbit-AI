'use client';

import React from 'react';
import { useOrbitStore } from '../../lib/store';
import { AgentTag } from '../logo/OrbitLogo';
import { GitBranch, Shield, Zap, Sliders } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AGENTS } from '../../lib/agents';

export default function Topbar() {
  const {
    sessions,
    activeSessionId,
    flowMode,
    selectedIndependentAgents,
    setFlowMode,
    projects,
    activeProjectId,
  } = useOrbitStore();

  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const activeProject = projects?.find((p) => p.id === activeProjectId);

  return (
    <header className="h-14 border-b border-border bg-background flex items-center justify-between px-6 shrink-0 z-20">
      {/* LEFT: Workspace Title */}
      <div className="flex items-center gap-2 overflow-hidden text-sm shrink-0">
        <span className="text-ink3 font-medium select-none">Orbit</span>
        <span className="text-ink3 select-none">/</span>
        {activeProject && (
          <>
            <span className="text-ink2 font-medium truncate max-w-[100px] sm:max-w-[150px]" title={activeProject.name}>
              {activeProject.name}
            </span>
            {activeSession && <span className="text-ink3 select-none">/</span>}
          </>
        )}
        {activeSession ? (
          <>
            <h2 className="font-semibold text-ink truncate max-w-[150px] sm:max-w-[250px]" title={activeSession.title}>
              {activeSession.title}
            </h2>
            {activeSession.isPinned && (
              <span className="bg-pin/10 border border-pin/25 text-pin text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0 hidden sm:inline-block">
                Pinned
              </span>
            )}
          </>
        ) : (
          <h2 className="font-semibold text-ink3">No Active Workspace</h2>
        )}
      </div>

      {/* RIGHT: Flow Mode Toggle + Active Agents */}
      <div className="flex items-center gap-4">
        {/* Flow mode selector pill */}
        <div className="bg-surface p-1 rounded-xl flex items-center border border-border">
          <button
            onClick={() => setFlowMode('free-flow')}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              flowMode === 'free-flow'
                ? "bg-background text-accent shadow-sm border border-border"
                : "text-ink3 hover:text-ink2 border border-transparent"
            )}
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Free Flow</span>
          </button>
          
          <button
            onClick={() => setFlowMode('independent-flow')}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
              flowMode === 'independent-flow'
                ? "bg-background text-accent shadow-sm border border-border"
                : "text-ink3 hover:text-ink2 border border-transparent"
            )}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Independent</span>
          </button>
        </div>

        {/* Display Active Completed Agent Badges */}
        <div className="hidden lg:flex items-center gap-1.5 border-l border-border pl-4">
          <span className="text-[10px] font-bold text-ink3 uppercase tracking-wider mr-1">
            {flowMode === 'free-flow' ? 'Auto-Routing' : 'Active Agents'}
          </span>
          {flowMode === 'free-flow' ? (
            <span className="text-xs bg-accent/5 border border-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">
              Classifier Active
            </span>
          ) : (
            <div className="flex gap-1">
              {selectedIndependentAgents.map((id) => (
                <AgentTag key={id} agentId={id} size="sm" />
              ))}
              {selectedIndependentAgents.length === 0 && (
                <span className="text-xs text-flame bg-flame/10 px-2 py-0.5 rounded-full font-medium">
                  None selected
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
