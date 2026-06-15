'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import { AGENTS, SYNTH_AGENT } from '../../lib/agents';
import * as Icons from 'lucide-react';

interface OrbitLogoProps {
  size?: 20 | 28 | 32 | 56;
  thinking?: boolean;
  className?: string;
}

export function OrbitLogo({ size = 32, thinking = false, className }: OrbitLogoProps) {
  // Animation duration helpers
  const outerDuration = thinking ? '4s' : '8s';
  const innerDuration = thinking ? '2.5s' : '5s';
  const pulseDuration = thinking ? '1s' : '2.5s';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("overflow-visible select-none group/logo cursor-pointer", className)}
    >
      <style>{`
        .group\\/logo:hover .outer-planet {
          animation-duration: 2s !important;
        }
        .group\\/logo:hover .inner-planet {
          animation-duration: 1.2s !important;
        }
        .group\\/logo:hover .core-dot {
          animation-duration: 0.6s !important;
        }
      `}</style>
      
      {/* OUTER RING */}
      <circle
        cx="50"
        cy="50"
        r="38"
        stroke="var(--logo-ring-outer, #DDD9F8)"
        strokeWidth="1.5"
        fill="none"
      />

      {/* INNER RING */}
      <circle
        cx="50"
        cy="50"
        r="22"
        stroke="var(--logo-ring-inner, #E8E0D4)"
        strokeWidth="1"
        strokeDasharray="5 3"
        fill="none"
      />

      {/* OUTER PLANET: Indigo, Clockwise */}
      <g
        className="outer-planet"
        style={{
          transformOrigin: '50px 50px',
          animation: `rotate ${outerDuration} linear infinite`,
        }}
      >
        <circle cx="88" cy="50" r="7" fill="var(--accent, #4338CA)" />
      </g>

      {/* INNER PLANET: Orange, Counter-Clockwise */}
      <g
        className="inner-planet"
        style={{
          transformOrigin: '50px 50px',
          animation: `rotate ${innerDuration} linear infinite reverse`,
        }}
      >
        <circle cx="72" cy="50" r="5" fill="var(--flame, #C8490A)" />
      </g>

      {/* CORE GLOW */}
      <circle
        cx="50"
        cy="50"
        r="11"
        fill="var(--accent, #4338CA)"
        fillOpacity="0.12"
        stroke="var(--accent, #4338CA)"
        strokeWidth="1.5"
      />

      {/* CORE DOT */}
      <circle
        cx="50"
        cy="50"
        r="5"
        fill="var(--accent, #4338CA)"
        className="core-dot"
        style={{
          transformOrigin: '50px 50px',
          animation: `pulse ${pulseDuration} ease-in-out infinite`,
        }}
      />
    </svg>
  );
}

export function OrbitWordmark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center text-xl font-bold tracking-tight select-none", className)}>
      <span className="text-[var(--ink)]">Orb</span>
      <span className="text-[var(--accent)]">it</span>
    </div>
  );
}

interface AgentTagProps {
  agentId: 'llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2' | 'synth';
  className?: string;
  size?: 'sm' | 'md';
}

export function AgentTag({ agentId, className, size = 'md' }: AgentTagProps) {
  const agent = agentId === 'synth' ? SYNTH_AGENT : AGENTS[agentId];
  if (!agent) return null;

  // Resolve icon component dynamically
  const IconComponent = (Icons as any)[agent.icon] || Icons.HelpCircle;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium rounded-full select-none transition-colors border border-black/5 dark:border-white/5",
        agent.badgeBg,
        agent.badgeText,
        size === 'sm' ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      <IconComponent className={cn("shrink-0", size === 'sm' ? "w-3 h-3" : "w-3.5 h-3.5")} />
      <span>{agent.name}</span>
    </span>
  );
}

export function OrbitThinking({ className }: { className?: string }) {
  const agentIds: ('llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2')[] = ['llama33', 'deepseekr1', 'qwen25coder', 'gemini25flash', 'gemma2'];
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % agentIds.length);
    }, 800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={cn("flex items-center gap-3 py-2 px-4 bg-surface/40 border border-border rounded-xl backdrop-blur-sm", className)}>
      <OrbitLogo size={28} thinking={true} />
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-ink3 uppercase tracking-wider">Routing to</span>
        <div className="transition-all duration-300 transform scale-100">
          <AgentTag agentId={agentIds[activeIdx]} size="sm" />
        </div>
      </div>
    </div>
  );
}
