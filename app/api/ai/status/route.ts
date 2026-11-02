import { connection } from "next/server";
import { configured } from "../shared";
export async function GET() {
  await connection();
  return Response.json({ configured: configured() }, { headers: { "Cache-Control": "no-store" } });
}
