import { backendRequest } from "@/lib/backend";
import { getAuth } from "@/lib/auth/server";

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { data: session } = await getAuth().getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!["GET","HEAD"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return Response.json({ error: "Invalid origin." }, { status: 403 });
  }
  const { path } = await context.params;
  if (path.length > 2 || !["expenses","loans","uploads"].includes(path[0]) || path.some(part => !/^[a-zA-Z0-9-]+$/.test(part))) return Response.json({ error: "Not found." }, { status: 404 });
  const max = path[0] === "uploads" ? 11*1024*1024 : 100000;
  if (Number(request.headers.get("content-length")) > max) return Response.json({ error: "Request too large." }, { status: 413 });
  const body = ["POST","PUT","PATCH"].includes(request.method) ? await request.arrayBuffer() : undefined;
  if (body && body.byteLength > max) return Response.json({ error: "Request too large." }, { status: 413 });
  return backendRequest(path.join("/"), { method: request.method, body, headers: { "Content-Type": request.headers.get("content-type") || "application/json" } });
}
export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
