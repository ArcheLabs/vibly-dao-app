import { getFellows } from "@/lib/vibdao/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getFellows());
}
