import { getDashboardSummary } from '@/lib/vibdao/data';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(await getDashboardSummary());
}
