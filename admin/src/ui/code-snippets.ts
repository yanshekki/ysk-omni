/**
 * Developer Quick-Connect & AI Studio "View Code" snippet generator.
 */

export interface CodeSnippetInput {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  systemPrompt?: string;
  userPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface SnippetTab {
  id: string;
  label: string;
  lang: string;
  code: string;
}

export function resolveGatewayBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://127.0.0.1:3850';
}

export function buildDeveloperSnippets(input: CodeSnippetInput): SnippetTab[] {
  const base = (input.baseUrl || resolveGatewayBaseUrl()).replace(/\/+$/, '');
  const key = input.apiKey || 'omni_live_YOUR_API_KEY';
  const model = input.model || 'echo';
  const sys = (input.systemPrompt || '').trim();
  const usr = (input.userPrompt || 'Hello from YSK Omni!').trim();

  const messages: Array<{ role: string; content: string }> = [];
  if (sys) messages.push({ role: 'system', content: sys });
  messages.push({ role: 'user', content: usr });

  const bodyObj: Record<string, unknown> = {
    model,
    messages,
    stream: true,
  };
  if (input.temperature !== undefined && Number.isFinite(input.temperature)) {
    bodyObj.temperature = input.temperature;
  }
  if (input.maxTokens !== undefined && Number.isFinite(input.maxTokens) && input.maxTokens > 0) {
    bodyObj.max_tokens = input.maxTokens;
  }

  const curlJson = JSON.stringify(bodyObj, null, 2).replace(/'/g, "'\\''");
  const curl = `curl -sS ${base}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${key}" \\
  -d '${curlJson}'`;

  const tsCode = `import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: '${base}/v1',
  apiKey: '${key}',
});

const stream = await client.chat.completions.create(${JSON.stringify(bodyObj, null, 2)});
for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content || '');
}`;

  const pyMsgs = JSON.stringify(messages, null, 4);
  const pyCode = `from openai import OpenAI

client = OpenAI(
    base_url="${base}/v1",
    api_key="${key}",
)

stream = client.chat.completions.create(
    model="${model}",
    messages=${pyMsgs},
    stream=True,
)
for chunk in stream:
    print(chunk.choices[0].delta.content or "", end="", flush=True)`;

  const anthropicCode = `curl -sS ${base}/v1/messages \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${key}" \\
  -H "anthropic-version: 2023-06-01" \\
  -d '${JSON.stringify(
    {
      model,
      max_tokens: input.maxTokens || 1024,
      ...(sys ? { system: sys } : {}),
      messages: [{ role: 'user', content: usr }],
    },
    null,
    2,
  ).replace(/'/g, "'\\''")}'`;

  const ideTools = `# 1) Open WebUI / Cursor / Continue / Dify (OpenAI Compatible)
OPENAI_API_BASE_URL=${base}/v1
OPENAI_API_KEY=${key}
DEFAULT_MODEL=${model}

# 2) Claude Code / Anthropic SDK Compatible
ANTHROPIC_BASE_URL=${base}
ANTHROPIC_API_KEY=${key}

# 3) Local RAG Embeddings Endpoint
POST ${base}/v1/embeddings  (model: "${model}")`;

  return [
    { id: 'curl', label: 'cURL', lang: 'bash', code: curl },
    { id: 'ts', label: 'TypeScript SDK', lang: 'ts', code: tsCode },
    { id: 'py', label: 'Python SDK', lang: 'python', code: pyCode },
    { id: 'anthropic', label: 'Anthropic API', lang: 'bash', code: anthropicCode },
    { id: 'ide', label: 'Cursor / Open WebUI', lang: 'ini', code: ideTools },
  ];
}
