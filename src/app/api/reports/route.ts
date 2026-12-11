import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import {
  createDbReport,
  findDbUserById,
  listDbReportsForUser,
  reviewDbReport,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const user = await findDbUserById(session.userId);
  const reports = await listDbReportsForUser(user);
  return NextResponse.json({ success: true, reports });
}

export async function POST(request: Request) {
  try {
    const session = getServerSession();
    const user = session ? await findDbUserById(session.userId) : null;
    const body = await request.json().catch(() => ({}));

    if (!body.productId || !body.reason) {
      return NextResponse.json({ success: false, error: 'productId and reason required.' }, { status: 400 });
    }

    const report = await createDbReport({
      productId: String(body.productId),
      productTitle: String(body.productTitle || 'Listed Item'),
      reporterId: user?.id || 'anonymous_student',
      reporterName: user?.fullName || String(body.reporterName || 'Campus Peer'),
      reason: body.reason,
      description: String(body.description || ''),
    });

    return NextResponse.json({ success: true, report });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Report submission failed.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = getServerSession();
    if (!session || (session.role !== 'admin' && session.role !== 'moderator')) {
      return NextResponse.json({ success: false, error: 'Admin clearance required.' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const reportId = typeof body.reportId === 'string' ? body.reportId : '';
    const action = body.action === 'delist' ? 'delist' : 'dismiss';

    if (!reportId) {
      return NextResponse.json({ success: false, error: 'reportId required.' }, { status: 400 });
    }

    const updated = await reviewDbReport(reportId, action);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'Report not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, report: updated });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Moderation failed.' },
      { status: 500 }
    );
  }
}
