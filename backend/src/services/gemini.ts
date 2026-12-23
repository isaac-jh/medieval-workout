export const PLAN_MODEL = process.env.GEMINI_PLAN_MODEL ?? 'gemini-4-hydrogen';
export const NICKNAME_MODEL = process.env.GEMINI_NICKNAME_MODEL ?? 'gemini-3.5-flash-lite';

export class GeminiError extends Error {
  readonly retryable: boolean;
  constructor(message: string, retryable: boolean) {
    super(message);
    this.retryable = retryable;
  }
}

interface GeminiResponse {
  candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
}

/** Calls Gemini and returns its JSON output. The caller validates the shape. */
export async function generateJson(
  model: string, prompt: string, schema: object, options: { timeoutMs: number; temperature?: number },
): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError('GEMINI_API_KEY is not set', false);
  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(options.timeoutMs),
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: schema,
          ...(options.temperature !== undefined && { temperature: options.temperature }),
        },
      }),
    });
  } catch (err) {
    throw new GeminiError(`request failed: ${(err as Error).message}`, true);
  }
  if (!res.ok) {
    throw new GeminiError(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`, res.status === 429 || res.status >= 500);
  }
  const candidate = ((await res.json()) as GeminiResponse).candidates?.[0];
  const text = candidate?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? '';
  try {
    return JSON.parse(text);
  } catch {
    throw new GeminiError(`invalid JSON (finishReason ${candidate?.finishReason})`, true);
  }
}
