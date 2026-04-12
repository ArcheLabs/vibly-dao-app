import { getClientContracts } from "@/lib/vibdao/contracts";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(getClientContracts());
}
