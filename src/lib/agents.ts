import { AgentConfig } from '../types';

export const AGENTS: Record<'llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2', AgentConfig> = {
  llama33: {
    id: 'llama33',
    name: 'Llama 3.3 70B',
    badgeBg: 'bg-[#EDE7F6]',
    badgeText: 'text-[#4527A0]',
    icon: 'Brain',
    description: 'Deep analysis, long-form writing, and nuanced logic.',
    provider: 'Meta',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free'
  },
  deepseekr1: {
    id: 'deepseekr1',
    name: 'DeepSeek R1 Reasoning',
    badgeBg: 'bg-[#FBE9E7]',
    badgeText: 'text-[#BF360C]',
    icon: 'Sparkles',
    description: 'Advanced reasoning, complex logic, and step-by-step thinking.',
    provider: 'DeepSeek',
    defaultModel: 'deepseek/deepseek-r1:free'
  },
  qwen25coder: {
    id: 'qwen25coder',
    name: 'Qwen 2.5 Coder',
    badgeBg: 'bg-[#DCFCE7]',
    badgeText: 'text-[#166534]',
    icon: 'Terminal',
    description: 'Advanced programming, technical designs, and syntax resolution.',
    provider: 'Qwen',
    defaultModel: 'qwen/qwen-2.5-coder-32b-instruct:free'
  },
  gemini25flash: {
    id: 'gemini25flash',
    name: 'Gemini 2.5 Flash',
    badgeBg: 'bg-[#DBEAFE]',
    badgeText: 'text-[#1E40AF]',
    icon: 'Compass',
    description: 'General queries, fast creative iterations, and summary tasks.',
    provider: 'Google',
    defaultModel: 'google/gemini-2.5-flash:free'
  },
  gemma2: {
    id: 'gemma2',
    name: 'Gemma 2 9B',
    badgeBg: 'bg-[#FFF9C4]',
    badgeText: 'text-[#F57F17]',
    icon: 'Activity',
    description: 'Lightweight synthesis, quick conversational help, and prompt ideas.',
    provider: 'Google',
    defaultModel: 'google/gemma-2-9b-it:free'
  }
};

export const SYNTH_AGENT = {
  id: 'synth' as const,
  name: 'Synthesizer',
  badgeBg: 'bg-[#EEEDF8]',
  badgeText: 'text-[#4338CA]',
  icon: 'GitMerge',
  description: 'Synthesizes all response insights into one unified, clean result.'
};

export type TaskType = 'coding' | 'research' | 'writing' | 'design' | 'general';

/**
 * Classifies a prompt to determine the optimal set of agents to route to.
 */
export function classifyTask(prompt: string): { type: TaskType; agents: ('llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2')[] } {
  const lowercase = prompt.toLowerCase();
  
  // 1. Coding/Tech Tasks
  const codingKeywords = [
    'code', 'function', 'bug', 'api', 'program', 'run', 'script', 'compile', 
    'error', 'exception', 'rust', 'python', 'javascript', 'typescript', 'java', 
    'c++', 'c#', 'html', 'css', 'sql', 'database', 'json', 'yaml', 'git', 'docker'
  ];
  if (codingKeywords.some(keyword => lowercase.includes(keyword))) {
    return {
      type: 'coding',
      agents: ['qwen25coder', 'deepseekr1']
    };
  }

  // 2. Research/Information Tasks
  const researchKeywords = [
    'research', 'find', 'latest', 'compare', 'news', 'recent', 'who is', 
    'current', 'search', 'verify', 'source', 'trend', 'statistics', 'data', 
    'fact', 'weather', 'stock', 'price', 'history'
  ];
  if (researchKeywords.some(keyword => lowercase.includes(keyword))) {
    return {
      type: 'research',
      agents: ['gemini25flash', 'llama33']
    };
  }

  // 3. Design/Startup/Planning Tasks
  const designKeywords = [
    'design', 'startup', 'idea', 'plan', 'wireframe', 'logo', 'marketing', 
    'pitch', 'business', 'product', 'strategy', 'ux', 'ui', 'creative'
  ];
  if (designKeywords.some(keyword => lowercase.includes(keyword))) {
    return {
      type: 'design',
      agents: ['gemini25flash', 'gemma2']
    };
  }

  // 4. Writing/Synthesis Tasks
  const writingKeywords = [
    'write', 'essay', 'explain', 'analyse', 'analyze', 'summarize', 'summary', 
    'draft', 'email', 'letter', 'translate', 'grammar', 'proofread', 'article'
  ];
  if (writingKeywords.some(keyword => lowercase.includes(keyword))) {
    return {
      type: 'writing',
      agents: ['llama33', 'gemma2']
    };
  }

  // 5. Default/General Tasks
  return {
    type: 'general',
    agents: ['llama33', 'gemini25flash']
  };
}
