/** Tried in order: the next model is used when one is too slow, overloaded or over its limit. */
export const PLAN_MODELS = (process.env.GEMINI_PLAN_MODEL || 'gemini-4-hydrogen,gemini-3.8-flash,gemini-3.6-flash')
  .split(',').map((m) => m.trim()).filter(Boolean);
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
  let body: string;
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
    body = await res.text(); // inside the try: the timeout can also fire while the body is arriving
  } catch (err) {
    throw new GeminiError(`request failed: ${(err as Error).message}`, true);
  }
  if (!res.ok) {
    throw new GeminiError(`HTTP ${res.status}: ${body.slice(0, 300)}`, res.status === 429 || res.status >= 500);
  }
  let candidate: NonNullable<GeminiResponse['candidates']>[number] | undefined;
  try {
    candidate = (JSON.parse(body) as GeminiResponse).candidates?.[0];
    return JSON.parse(candidate?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? '');
  } catch {
    throw new GeminiError(`invalid JSON (finishReason ${candidate?.finishReason})`, true);
  }
}

/** Like generateJson, but falls over to the next plan model on a timeout, 429, 5xx or unusable answer. */
export async function generatePlanJson(prompt: string, schema: object, timeoutMs = 180_000): Promise<unknown> {
  let last: unknown = new GeminiError('no plan model configured', false);
  for (const model of PLAN_MODELS) {
    try {
      const reply = await generateJson(model, prompt, schema, { timeoutMs });
      console.info(`plan answered by ${model}`);
      return reply;
    } catch (err) {
      if (!(err instanceof GeminiError) || !err.retryable) throw err;
      console.warn(`${model} unavailable: ${err.message}`);
      last = err;
    }
  }
  throw last;
}
