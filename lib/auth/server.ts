import { createNeonAuth } from "@neon/auth/next/server";

let instance: ReturnType<typeof createNeonAuth> | undefined;

/** Initialize only inside a request, never while Next collects route metadata. */
export function getAuth() {
  if (instance) return instance;
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl) throw new Error("Missing NEON_AUTH_BASE_URL. Set it in your deployment environment.");
  if (!secret || secret.length < 32) throw new Error("NEON_AUTH_COOKIE_SECRET must contain at least 32 characters. Set it in your deployment environment.");
  instance = createNeonAuth({ baseUrl, cookies: { secret } });
  return instance;
}
