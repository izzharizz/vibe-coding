export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, { ...init, headers: { ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...init.headers } });
  if (response.status === 401 || response.redirected) { window.location.assign("/auth/sign-in"); throw new Error("Please sign in again."); }
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Request failed. Please try again.");
  return body as T;
}
