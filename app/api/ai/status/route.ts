import { configured } from "../shared";
export async function GET() {
  return Response.json({ configured: configured() }, { headers: { "Cache-Control": "no-store" } });
}
