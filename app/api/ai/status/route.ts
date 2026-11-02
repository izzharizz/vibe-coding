import { connection } from "next/server";
import { configured } from "../shared";
import { auth } from "@/lib/auth/server";
export async function GET() {
  await connection();
  const { data: session } = await auth.getSession();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ configured: configured() }, { headers: { "Cache-Control": "no-store" } });
}
