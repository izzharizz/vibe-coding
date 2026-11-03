import { getAuth } from "./auth/server";

export async function backendRequest(path: string, init: RequestInit = {}) {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  // @neon/auth 0.8.2 exposes /token at runtime but its generated type is unknown.
  const getToken = getAuth().token as () => Promise<{ data: { token: string } | null; error?: unknown }>;
  const { data, error } = await getToken();
  if (error || !data?.token) return Response.json({ error: "Session expired. Sign in again." }, { status: 401 });
  const base = process.env.NEON_FUNCTION_HELLO_BASE_URL;
  if (!base || !process.env.ORIGIN_SECRET) return Response.json({ error: "Backend is not configured." }, { status: 503 });
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${data.token}`);
  headers.set("X-Secret", process.env.ORIGIN_SECRET);
  try {
    const response = await fetch(new URL(path.replace(/^\//,""), base.endsWith("/") ? base : `${base}/`), { ...init, headers, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(60000) });
    return new Response(response.body, { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Cannot reach the backend. Please try again." }, { status: 502 });
  }
}
