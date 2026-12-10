import "server-only";

/**
 * Free AI providers for Panda, all called over plain HTTPS:
 * - chat: Google Gemini (free tier, best at Tamil) first, Groq (free tier) when Gemini fails or hits its limit.
 *   Both speak the OpenAI chat-completions format, so one client covers them.
 * - embeddings: Gemini `gemini-embedding-001` (768 dimensions, the same settings as scripts/build-panda-index.mjs).
 * - web search: Tavily (1,000 free searches a month).
 * - speech to text: Groq Whisper.
 * Model names can be changed with environment variables, without code changes.
 */

const GEMINI_KEY = () => process.env.GEMINI_API_KEY ?? "";
const GROQ_KEY = () => process.env.GROQ_API_KEY ?? "";
const TAVILY_KEY = () => process.env.TAVILY_API_KEY ?? "";

export const EMBED_MODEL = process.env.PANDA_EMBED_MODEL || "gemini-embedding-001";
export const EMBED_DIMS = 768;

type Provider = "gemini" | "groq";
export type ModelRef = { provider: Provider; model: string };

const ENDPOINTS: Record<Provider, { url: string; key: () => string }> = {
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: GEMINI_KEY },
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", key: GROQ_KEY },
};

function parseChain(value: string | undefined, fallback: string): ModelRef[] {
  return (value || fallback)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf(":");
      return { provider: s.slice(0, i) as Provider, model: s.slice(i + 1) };
    })
    .filter((m) => m.provider in ENDPOINTS && m.model && ENDPOINTS[m.provider].key());
}

/** Writes the answers. */
export const answerModels = () => parseChain(process.env.PANDA_ANSWER_MODELS, "gemini:gemini-flash-latest,groq:openai/gpt-oss-120b");
/** Small, quick jobs: understanding and rewriting the question. A different model from the answer one, so each
 *  keeps its own free daily quota. */
export const fastModels = () => parseChain(process.env.PANDA_FAST_MODELS, "gemini:gemini-flash-lite-latest,groq:openai/gpt-oss-20b");

export const providerStatus = () => ({
  gemini: Boolean(GEMINI_KEY()),
  groq: Boolean(GROQ_KEY()),
  tavily: Boolean(TAVILY_KEY()),
});

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function send(ref: ModelRef, body: object, signal?: AbortSignal) {
  const ep = ENDPOINTS[ref.provider];
  return fetch(ep.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${ep.key()}` },
    body: JSON.stringify({ model: ref.model, ...body }),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(60_000)]) : AbortSignal.timeout(60_000),
  });
}

/**
 * Calls one model. Optional extras (short reasoning, JSON mode) are sent first; a model that refuses them
 * with a 400 is asked again without them, so a provider changing what it supports doesn't break Panda.
 */
async function post(ref: ModelRef, body: Record<string, unknown>, extras: Record<string, unknown>, signal?: AbortSignal) {
  let res = await send(ref, { ...body, ...extras }, signal);
  if (res.status === 400 && Object.keys(extras).length) res = await send(ref, body, signal);
  if (!res.ok) throw new ProviderError(`${ref.provider} ${ref.model}: ${res.status} ${(await res.text()).slice(0, 300)}`, res.status);
  return res;
}

/** One JSON answer from the first model in the chain that works. */
export async function chatJson<T>(chain: ModelRef[], messages: ChatMessage[]): Promise<{ data: T; ref: ModelRef } | null> {
  for (const ref of chain) {
    try {
      const res = await post(ref, { messages, temperature: 0 }, { reasoning_effort: "low", response_format: { type: "json_object" } });
      const json = await res.json();
      const text: string = json.choices?.[0]?.message?.content ?? "";
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) continue;
      return { data: JSON.parse(match[0]) as T, ref };
    } catch (e) {
      console.warn("panda chatJson:", (e as Error).message);
    }
  }
  return null;
}

/**
 * Streams an answer as text deltas from the first model in the chain that starts. A model that fails before
 * sending any text is skipped (rate limit, outage); one that fails half-way ends the stream.
 */
export async function* chatStream(chain: ModelRef[], messages: ChatMessage[], signal?: AbortSignal): AsyncGenerator<{ ref: ModelRef } | { text: string }> {
  const errors: string[] = [];
  for (const ref of chain) {
    let res: Response;
    try {
      res = await post(ref, { messages, stream: true, temperature: 0.3 }, { reasoning_effort: "low" }, signal);
    } catch (e) {
      errors.push((e as Error).message);
      continue;
    }
    yield { ref };
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return;
        try {
          const delta = JSON.parse(data).choices?.[0]?.delta?.content;
          if (delta) yield { text: delta };
        } catch {}
      }
    }
    return;
  }
  throw new ProviderError(errors.join(" | ") || "No AI provider is set up (GEMINI_API_KEY or GROQ_API_KEY).", 503);
}

function normalize(v: number[]) {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}

/** Query embeddings (one per text). Returns null when Gemini can't be reached, so search falls back to keywords. */
export async function embedQueries(texts: string[]): Promise<number[][] | null> {
  if (!GEMINI_KEY() || !texts.length) return null;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:batchEmbedContents`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY() },
      body: JSON.stringify({
        requests: texts.map((t) => ({ model: `models/${EMBED_MODEL}`, content: { parts: [{ text: t }] }, taskType: "RETRIEVAL_QUERY", outputDimensionality: EMBED_DIMS })),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn("panda embed:", res.status, (await res.text()).slice(0, 200));
      return null;
    }
    const json = (await res.json()) as { embeddings: { values: number[] }[] };
    return json.embeddings.map((e) => normalize(e.values));
  } catch (e) {
    console.warn("panda embed:", (e as Error).message);
    return null;
  }
}

export type WebResult = { title: string; url: string; content: string };

/** Tavily web search. Errors (no key, monthly free searches used up) come back as `error`, never thrown. */
export async function webSearch(query: string): Promise<{ results: WebResult[]; error?: string }> {
  if (!TAVILY_KEY()) return { results: [], error: "Web search isn't set up (TAVILY_API_KEY)." };
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${TAVILY_KEY()}` },
      body: JSON.stringify({ query, search_depth: "basic", max_results: 5, include_answer: false }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      const text = (await res.text()).slice(0, 200);
      const used = res.status === 429 || res.status === 432 || res.status === 433;
      return { results: [], error: used ? "The free web searches for this month are used up." : `Web search failed (${res.status}): ${text}` };
    }
    const json = (await res.json()) as { results?: { title: string; url: string; content: string }[] };
    return { results: (json.results ?? []).map((r) => ({ title: r.title, url: r.url, content: (r.content ?? "").slice(0, 1500) })) };
  } catch (e) {
    return { results: [], error: `Web search failed: ${(e as Error).message}` };
  }
}

/** Speech to text with Groq Whisper. `prompt` lists syllabus words so they're spelled right. */
export async function transcribe(audio: Blob, filename: string, prompt: string, language?: string): Promise<string> {
  if (!GROQ_KEY()) throw new ProviderError("Voice isn't set up (GROQ_API_KEY).", 503);
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", process.env.PANDA_STT_MODEL || "whisper-large-v3");
  form.append("response_format", "json");
  form.append("temperature", "0");
  if (prompt) form.append("prompt", prompt.slice(0, 800));
  if (language) form.append("language", language);
  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${GROQ_KEY()}` },
    body: form,
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new ProviderError(`Whisper ${res.status}: ${(await res.text()).slice(0, 200)}`, res.status);
  const json = (await res.json()) as { text?: string };
  return (json.text ?? "").trim();
}
