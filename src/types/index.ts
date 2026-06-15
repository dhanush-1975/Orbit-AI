export interface AgentConfig {
  id: 'llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2';
  name: string;
  badgeBg: string;
  badgeText: string;
  icon: string;
  description: string;
  provider: string;
  defaultModel: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  agent?: 'llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2' | 'synth';
  
  // Response versioning
  versions?: string[]; // Array of response versions (contents)
  activeVersion?: number; // Index in the versions array (0-indexed)
  
  // Independent flow multiple agent responses
  agentResponses?: Record<string, { content: string; isComplete: boolean }>; 
  selectedView?: 'synthesized' | 'comparison'; 
  
  // Pinning and branching
  isPinned?: boolean;
  branchIds?: string[]; // IDs of child branches created from this message
  parentBranchId?: string; // ID of the branch this message belongs to (if not main)
  
  // Selected text that was branched from (if applicable)
  branchedFromText?: string;
}

export interface Branch {
  id: string;
  name: string;
  parentMessageId: string;
  parentBranchId?: string; // nested branches
  messages: Message[];
  depth: number; // Max 3
  breadcrumbs: string[]; // e.g. ["Main", "Branch", "Sub-branch"]
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  branches: Record<string, Branch>; // key is branchId
  isPinned?: boolean;
  activeBranchId: string | null; // null represents main conversation
  createdAt: number;
  projectId: string; // ID of the project this session belongs to
}

export interface VaultItem {
  id: string;
  type: 'response' | 'chat' | 'pdf';
  title: string;
  timestamp: number;
  
  // For saved response (single or multiple)
  role?: 'user' | 'assistant';
  content?: string;
  agent?: string;
  chatSessionId?: string;
  chatSessionTitle?: string;
  
  // For saved chat or multi-response collections
  messages?: Message[];
}

