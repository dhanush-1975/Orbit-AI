import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

// ─────────────────────────────────────────────────────────────────────────────
// FREE MODEL MAPPING — all $0.00 on OpenRouter
// ─────────────────────────────────────────────────────────────────────────────
type AgentId = 'llama33' | 'deepseekr1' | 'qwen25coder' | 'gemini25flash' | 'gemma2';

const MODEL_MAPPING: Record<AgentId, string> = {
  llama33: 'meta-llama/llama-3.3-70b-instruct:free',
  deepseekr1: 'deepseek/deepseek-r1:free',
  qwen25coder: 'qwen/qwen-2.5-coder-32b-instruct:free',
  gemini25flash: 'google/gemini-2.5-flash:free',
  gemma2: 'google/gemma-2-9b-it:free',
};

// Fallback chain for synthesis — tries each until one works
const SYNTHESIS_FALLBACK_MODELS = [
  'google/gemini-2.5-flash:free',
  'qwen/qwen-2.5-coder-32b-instruct:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-2-9b-it:free',
  'openrouter/free',
];

const AGENT_NAMES: Record<AgentId, string> = {
  llama33: 'Llama 3.3 70B',
  deepseekr1: 'DeepSeek R1 Reasoning',
  qwen25coder: 'Qwen 2.5 Coder',
  gemini25flash: 'Gemini 2.5 Flash',
  gemma2: 'Gemma 2 9B',
};

// ─────────────────────────────────────────────────────────────────────────────
// LEGACY AGENT NAME MAPPER
// ─────────────────────────────────────────────────────────────────────────────
const mapLegacyAgent = (agent: string): AgentId => {
  const map: Record<string, AgentId> = {
    gpt4o: 'llama33',
    claude: 'llama33',
    gemini: 'gemini25flash',
    deepseek: 'deepseekr1',
  };
  return (map[agent] ?? agent) as AgentId;
};

const isPlaceholder = (key?: string) => {
  if (!key) return true;
  const k = key.trim().toLowerCase();
  return k === '' || k === 'your_key_here' || k.includes('dummy') || k === 'undefined' || k === 'null';
};

// ─────────────────────────────────────────────────────────────────────────────
// OPENROUTER STREAMING HELPER
// ─────────────────────────────────────────────────────────────────────────────
async function streamFromOpenRouter(
  model: string,
  prompt: string,
  apiKey: string,
  onChunk: (chunk: string) => void,
  timeoutMs: number = 6000
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://github.com/orbit-workspace',
        'X-Title': 'Orbit Multi-Agent Workspace',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        stream: true,
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const text = await response.text();
      if (response.status === 401 || response.status === 403) {
        throw new Error('Unauthorized or Invalid OpenRouter API Key. Please verify the key in settings or your .env.local file.');
      }
      if (response.status === 429) {
        throw new Error(`RATE_LIMIT: Model ${model} is busy. Trying next...`);
      }
      throw new Error(`API Error ${response.status}: ${text.slice(0, 120)}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('Response body not readable');

    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const clean = line.trim();
        if (!clean || !clean.startsWith('data: ')) continue;
        const dataStr = clean.slice(6);
        if (dataStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(dataStr);
          const chunk = parsed.choices?.[0]?.delta?.content || '';
          if (chunk) { fullText += chunk; onChunk(chunk); }
        } catch { /* skip malformed */ }
      }
    }
    return fullText;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Connection timed out. OpenRouter free model queue is congested.');
    }
    throw err;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// SYNTHESIS WITH FALLBACK CHAIN
// ─────────────────────────────────────────────────────────────────────────────
async function synthesizeWithFallback(
  synthPrompt: string,
  apiKey: string,
  onChunk: (chunk: string) => void
): Promise<void> {
  let lastError = '';
  for (const model of SYNTHESIS_FALLBACK_MODELS) {
    try {
      await streamFromOpenRouter(model, synthPrompt, apiKey, onChunk, 6000); // 6s connection budget for synthesis fallback
      return;
    } catch (err: any) {
      lastError = err.message || String(err);
      if (lastError.includes('Unauthorized') || lastError.includes('Invalid')) throw err;
      continue; // try next model
    }
  }
  onChunk(`\n[Synthesis Error: All free models are busy right now. Please try again in a moment.]\n`);
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN POST HANDLER
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages, agents, flowMode, apiKeys: clientKeys } = body as {
      messages: { role: string; content: string }[];
      agents: string[];
      flowMode: 'free-flow' | 'independent-flow';
      apiKeys: Record<string, string>;
    };

    if (!agents || agents.length === 0) {
      return NextResponse.json({ error: 'No agents specified' }, { status: 400 });
    }

    const sanitizedAgents = agents.map(mapLegacyAgent);
    const openrouterKey = process.env.OPENROUTER_API_KEY || clientKeys?.OPENROUTER_API_KEY;
    const hasKey = !isPlaceholder(openrouterKey);
    const encoder = new TextEncoder();

    // ── NO KEY: demo mode ──────────────────────────────────────────────────
    if (!hasKey) {
      const stream = new ReadableStream({
        async start(controller) {
          const send = (event: string, data: any) =>
            controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
          const userPrompt = messages[messages.length - 1]?.content || 'Hello';
          const mockSnippets = getMockSnippets(userPrompt);
          const agentOutputs: Record<string, string> = {};

          for (const agent of sanitizedAgents) { send('agent_start', { agent }); await new Promise(r => setTimeout(r, 200)); }

          const maxSteps = 15;
          for (let step = 0; step < maxSteps; step++) {
            for (const agent of sanitizedAgents) {
              const fullText = mockSnippets[agent] ?? '';
              const chunkLen = Math.ceil(fullText.length / maxSteps);
              const chunk = fullText.slice(step * chunkLen, (step + 1) * chunkLen);
              agentOutputs[agent] = fullText.slice(0, (step + 1) * chunkLen);
              send('agent_chunk', { agent, chunk });
            }
            await new Promise(r => setTimeout(r, 150));
          }

          for (const agent of sanitizedAgents) send('agent_end', { agent });
          send('synth_start', {});
          await new Promise(r => setTimeout(r, 400));

          const demoText = `## Demo Mode — Add your OpenRouter API key to go live\n\nOpen \`.env.local\` and add:\n\`\`\`\nOPENROUTER_API_KEY=sk-or-...\n\`\`\`\nThen restart: \`npm run dev\`\n\nOr click the ⚙️ gear icon (bottom-left) to enter your key directly.\n\n---\n\n${generateSynthesizedMock(userPrompt, sanitizedAgents, agentOutputs)}`;
          const synthSteps = 20;
          for (let step = 0; step < synthSteps; step++) {
            const chunkLen = Math.ceil(demoText.length / synthSteps);
            send('synth_chunk', { chunk: demoText.slice(step * chunkLen, (step + 1) * chunkLen) });
            await new Promise(r => setTimeout(r, 80));
          }
          send('synth_end', {});
          controller.close();
        },
      });
      return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' } });
    }

    // ── LIVE MODE: real calls ──────────────────────────────────────────────
    const stream = new ReadableStream({
      async start(controller) {
        const send = (event: string, data: any) =>
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));

        const userPrompt = messages[messages.length - 1]?.content || 'Hello';
        const agentOutputs: Record<string, string> = {};

        await Promise.all(
          sanitizedAgents.map(async (agent) => {
            send('agent_start', { agent });
            agentOutputs[agent] = '';
            try {
              const text = await streamFromOpenRouter(
                MODEL_MAPPING[agent],
                userPrompt,
                openrouterKey!,
                (chunk) => { agentOutputs[agent] += chunk; send('agent_chunk', { agent, chunk }); },
                5000 // 5 seconds connection budget for parallel agents
              );
              agentOutputs[agent] = text;
            } catch (err: any) {
              const msg = `\n[${AGENT_NAMES[agent]} error: ${err.message}]\n`;
              agentOutputs[agent] = msg;
              send('agent_chunk', { agent, chunk: msg });
            }
            send('agent_end', { agent });
          })
        );

        send('synth_start', {});

        const synthPrompt = `You are the Orbit Synthesizer. Multiple AI agents answered this user prompt:
"${userPrompt}"

Agent responses:
${sanitizedAgents.map(a => `=== ${AGENT_NAMES[a].toUpperCase()} ===\n${agentOutputs[a]}\n`).join('\n')}

Write ONE unified, clear, well-structured answer. Rules:
- Do NOT say "Agent X said..." — speak in one voice
- Remove duplicate content
- Resolve contradictions clearly  
- Use markdown: headings, bullets, code blocks where helpful
- End with: "*Synthesized from: ${sanitizedAgents.map(a => AGENT_NAMES[a]).join(', ')}*"`;

        await synthesizeWithFallback(synthPrompt, openrouterKey!, (chunk) => send('synth_chunk', { chunk }));

        send('synth_end', {});
        controller.close();
      },
    });

    return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' } });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server Error' }, { status: 500 });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MOCK SNIPPETS FOR DEMO MODE
// ─────────────────────────────────────────────────────────────────────────────
function getMockSnippets(prompt: string): Record<AgentId, string> {
  const p = prompt.toLowerCase();
  if (p.includes('code') || p.includes('function') || p.includes('bug') || p.includes('api')) {
    return {
      llama33: `High-level plan:\n1. Modular endpoints\n2. Zod validation\n3. Central error middleware\n\`\`\`typescript\ninterface ApiResponse<T> { success: boolean; data?: T; error?: string; }\n\`\`\``,
      deepseekr1: `<thought>Design type-safe fetch with generics.</thought>\n\`\`\`typescript\nexport async function fetchData<T>(url: string): Promise<ApiResponse<T>> {\n  try {\n    const res = await fetch(url);\n    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n    return { success: true, data: await res.json() };\n  } catch (e: any) { return { success: false, error: e.message }; }\n}\n\`\`\``,
      qwen25coder: `\`\`\`typescript\nexport function useFetchData<T>(url: string) {\n  const [data, setData] = useState<T | null>(null);\n  useEffect(() => { fetchData<T>(url).then(r => { if (r.success) setData(r.data!); }); }, [url]);\n  return { data };\n}\n\`\`\``,
      gemini25flash: `API pitfalls to avoid:\n- Unhandled Promise rejections\n- Memory leaks from unclosed loops\n- No rate limiting / exponential backoff`,
      gemma2: `Type-safe generics enforce compiler warnings at design time, preventing runtime bugs. Add Jest tests for error boundary conditions.`,
    };
  }
  return {
    llama33: `Design standpoint: prioritise high-fidelity interactivity with micro-animations and warm gradients.`,
    deepseekr1: `<thought>Structure around state management and caching.</thought>\n1. Define clean store structures\n2. Decouple side-effects\n3. Memoize heavy compute`,
    qwen25coder: `\`\`\`typescript\nimport { create } from 'zustand';\nexport const useStore = create<{ active: boolean; toggle: () => void }>((set) => ({ active: false, toggle: () => set(s => ({ active: !s.active })) }));\n\`\`\``,
    gemini25flash: `Best practices:\n- Edge routing for low latency\n- Local-first indexing (Zustand persist)\n- Remote API sync for cross-device`,
    gemma2: `Core focus: rich aesthetic (visual hierarchy, micro-interactions) + reliable technical execution (isolated states, branching history).`,
  };
}

function generateSynthesizedMock(prompt: string, agents: AgentId[], outputs: Record<string, string>): string {
  const p = prompt.toLowerCase();
  if (p.includes('code') || p.includes('function') || p.includes('bug') || p.includes('api')) {
    return `### Implementation Plan\nModular TypeScript API with clean interfaces and central error handling.\n\n\`\`\`typescript\nexport async function fetchData<T>(url: string): Promise<{ success: boolean; data?: T; error?: string }> {\n  try {\n    const res = await fetch(url);\n    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n    return { success: true, data: await res.json() };\n  } catch (e: any) { return { success: false, error: e.message }; }\n}\n\`\`\`\n\n*Synthesized from: ${agents.map(a => AGENT_NAMES[a]).join(', ')}*`;
  }
  return `### Assessment\n- **Technical:** Clean state, memoization, modular architecture\n- **Design:** Fluid transitions, curated typography, contrast ratios\n- **Research:** Edge-ready, local-first indexing, remote sync\n\n*Synthesized from: ${agents.map(a => AGENT_NAMES[a]).join(', ')}*`;
}