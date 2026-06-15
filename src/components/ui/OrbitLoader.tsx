'use client';

import React, { useState, useEffect } from 'react';
import { AgentTag } from '../logo/OrbitLogo';

export default function OrbitLoader() {
  const agentIds: ('llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2')[] = [
    'llama33',
    'deepseekr1',
    'qwen25coder',
    'gemini25flash',
    'gemma2'
  ];
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % agentIds.length);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center py-10 space-y-5 select-none">
      <div className="relative w-16 h-16">
        {/* Core center pulse */}
        <div className="absolute inset-5 rounded-full bg-accent animate-pulse shadow-[0_0_15px_rgba(67,56,192,0.5)] dark:shadow-[0_0_15px_rgba(98,84,232,0.5)]" />

        {/* Orbit Ring 1 - Clockwise */}
        <div className="absolute inset-0 border border-accent/20 rounded-full animate-spin">
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-accent rounded-full shadow-[0_0_8px_rgba(67,56,192,0.8)]" />
        </div>

        {/* Orbit Ring 2 - Reverse */}
        <div
          className="absolute inset-2 border border-flame/30 rounded-full"
          style={{
            animation: "spinReverse 4s linear infinite",
          }}
        >
          <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 bg-flame rounded-full shadow-[0_0_8px_rgba(200,73,10,0.8)]" />
        </div>

        {/* Orbit Ring 3 - Counter */}
        <div className="absolute inset-4 border border-branch/20 rounded-full animate-spin" style={{ animationDuration: '6s' }}>
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-branch rounded-full" />
        </div>
      </div>
      <div className="flex items-center gap-2 px-3 py-1.5 bg-surface border border-border rounded-full shadow-sm animate-pulse">
        <span className="text-[10px] font-extrabold text-ink3 uppercase tracking-widest">
          Routing to
        </span>
        <AgentTag agentId={agentIds[activeIdx]} size="sm" className="scale-95" />
      </div>
    </div>
  );
}

export function SynthesisLoader() {
  return (
    <div className="flex flex-col items-center justify-center py-6 space-y-4 select-none animate-in fade-in duration-300">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Core synthesis glow */}
        <div className="absolute w-8 h-8 rounded-full bg-accent/20 animate-ping" />
        <div className="absolute w-8 h-8 rounded-full bg-accent animate-pulse shadow-[0_0_12px_rgba(67,56,192,0.4)]" />

        {/* Node 1: Flame / Red */}
        <div className="absolute left-0 top-10 w-4 h-4 rounded-full bg-flame animate-bounce" />

        {/* Node 2: Branch / Teal */}
        <div
          className="absolute right-0 top-10 w-4 h-4 rounded-full bg-branch animate-bounce"
          style={{ animationDelay: "0.2s" }}
        />

        {/* Node 3: Pinned / Yellow */}
        <div
          className="absolute left-10 top-0 w-4 h-4 rounded-full bg-pin animate-bounce"
          style={{ animationDelay: "0.4s" }}
        />

        {/* Orbit Ring */}
        <div className="absolute inset-0 border border-dashed border-ink3/20 rounded-full animate-spin" style={{ animationDuration: '8s' }} />
      </div>

      <p className="text-[11px] font-bold tracking-wider text-ink3 uppercase animate-pulse">
        Synthesizing agent responses...
      </p>
    </div>
  );
}

export function NeuralOrbitLoader() {
  return (
    <div className="flex flex-col items-center justify-center space-y-6 select-none animate-in fade-in zoom-in-95 duration-500">
      <div className="relative w-32 h-32 flex items-center justify-center">
        {/* Ring 1 */}
        <div className="absolute inset-0 border border-accent/20 rounded-full animate-spin" style={{ animationDuration: '10s' }} />

        {/* Ring 2 */}
        <div
          className="absolute inset-4 border border-flame/20 rounded-full"
          style={{
            animation: "spinReverse 6s linear infinite",
          }}
        />

        {/* Ring 3 */}
        <div className="absolute inset-8 border border-branch/20 rounded-full animate-spin" style={{ animationDuration: '4s' }} />

        {/* Inner Core */}
        <div className="absolute inset-[38%] rounded-full bg-accent/15 border border-accent/30 animate-pulse flex items-center justify-center">
          <div className="w-3.5 h-3.5 bg-accent rounded-full shadow-[0_0_10px_rgba(67,56,192,0.8)]" />
        </div>

        {/* Floating electron particles */}
        <div className="absolute inset-0 animate-spin" style={{ animationDuration: '5s' }}>
          <div className="absolute top-2 left-2 w-2 h-2 bg-accent rounded-full" />
        </div>
        <div className="absolute inset-0" style={{ animation: 'spinReverse 8s linear infinite' }}>
          <div className="absolute bottom-2 right-2 w-1.5 h-1.5 bg-flame rounded-full" />
        </div>
      </div>
      
      <div className="text-center space-y-1.5">
        <h3 className="text-sm font-bold text-ink tracking-wide">Initializing Orbit Engine</h3>
        <p className="text-[10px] text-ink3 uppercase font-extrabold tracking-widest animate-pulse">Establishing Neural Link</p>
      </div>
    </div>
  );
}
