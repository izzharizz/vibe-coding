const ENDPOINT = "https://api.openai.com/v1/responses";

export function configured() {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export async function structuredResponse(input: unknown, instructions: string, name: string, schema: object) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new Error("AI is not configured. Add OPENAI_API_KEY to .env.local and restart the server.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1",
        store: false,
        instructions,
        input,
        text: { format: { type: "json_schema", name, strict: true, schema } },
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new Error("The AI key was rejected. Check OPENAI_API_KEY.");
      if (response.status === 429) throw new Error("The AI service is busy or its usage limit was reached. Try again later.");
      throw new Error(`AI request failed (${response.status}). Try again later.`);
    }
    const body = await response.json() as { status?: string; output?: { type?: string; content?: { type?: string; text?: string; refusal?: string }[] }[] };
    if (body.status && body.status !== "completed") throw new Error("The AI response was incomplete. Try again.");
    const content = body.output?.flatMap(item => item.content || []) || [];
    if (content.some(item => item.type === "refusal" || item.refusal)) throw new Error("The AI could not process this request.");
    const text = content.filter(item => item.type === "output_text").map(item => item.text || "").join("");
    if (!text) throw new Error("The AI returned no usable response. Try again.");
    return JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("The AI request timed out. Try again with a smaller file.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "AI request failed.";
  const status = message.startsWith("AI is not configured") ? 503 : message.includes("too large") ? 413 : 502;
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}
