export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };
const DEFAULT_MODEL = "gemini-3.8-flash";

function apiKey() { return process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim(); }
export function configured() { return Boolean(apiKey()); }
export function modelName() { return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL; }

export class AiError extends Error {
  status: number;
  constructor(message: string, status = 502) { super(message); this.name = "AiError"; this.status = status; }
}

export async function structuredResponse(parts: GeminiPart[], instructions: string, name: string, schema: object) {
  const key = apiKey();
  if (!key) throw new AiError("AI is not configured. Add GEMINI_API_KEY to .env.local and restart the server.", 503);
  const model = modelName();
  if (!/^gemini-[a-zA-Z0-9.-]+$/.test(model)) throw new AiError("Invalid GEMINI_MODEL setting.", 503);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [{ role: "user", parts }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: { ...schema, title: name }, maxOutputTokens: 8192 },
      }),
      signal: AbortSignal.timeout(60000),
      cache: "no-store",
    });
    if (!response.ok) {
      // Never relay raw provider messages, files or keys to the client.
      const body = await response.json().catch(() => ({})) as { error?: { details?: { reason?: string }[] } };
      const invalidKey = body.error?.details?.some(detail => ["API_KEY_INVALID", "API_KEY_EXPIRED"].includes(detail.reason || ""));
      if (invalidKey || response.status === 401 || response.status === 403) throw new AiError("Gemini rejected the API key. Check GEMINI_API_KEY and its API restrictions.", 503);
      if (response.status === 429) throw new AiError("Gemini's quota or rate limit was reached. Check your Gemini billing/quota or try again later.", 429);
      if (response.status === 404) throw new AiError("The configured Gemini model is unavailable. Check GEMINI_MODEL.", 503);
      if (response.status === 400) throw new AiError("Gemini could not read this request. Check the file format and model support.", 400);
      throw new AiError(`Gemini request failed (${response.status}). Try again later.`);
    }
    const body = await response.json() as { promptFeedback?: { blockReason?: string }; candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const candidate = body.candidates?.[0];
    if (body.promptFeedback?.blockReason || ["SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII"].includes(candidate?.finishReason || "")) throw new AiError("Gemini could not process this request. Try another file or description.", 422);
    if (!candidate || candidate.finishReason !== "STOP") throw new AiError("Gemini returned an incomplete response. Try a smaller file or fewer transactions.");
    const text = candidate.content?.parts?.filter(part => !part.thought).map(part => part.text || "").join("");
    if (!text) throw new AiError("Gemini returned no usable response. Try again.");
    try { return JSON.parse(text) as unknown; }
    catch { throw new AiError("Gemini returned invalid structured data. Please try again."); }
  } catch (error) {
    if (error instanceof AiError) throw error;
    if (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name)) throw new AiError("Gemini took too long to respond. Try again with a smaller file.", 504);
    throw new AiError("Cannot reach Gemini. Please try again.");
  }
}

export function errorResponse(error: unknown) {
  return Response.json({ error: error instanceof AiError ? error.message : "AI returned invalid data. Please try again." }, { status: error instanceof AiError ? error.status : 502, headers: { "Cache-Control": "no-store" } });
}
