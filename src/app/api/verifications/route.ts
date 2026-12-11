import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import {
  findDbUserById,
  listDbVerificationsForUser,
  reviewDbVerification,
  submitDbVerification,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const user = await findDbUserById(session.userId);
  const verifications = await listDbVerificationsForUser(user);
  return NextResponse.json({ success: true, verifications });
}

export async function POST(request: Request) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
    }

    const user = await findDbUserById(session.userId);
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const result = await submitDbVerification({
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      institutionId: body.institutionId || user.institutionId || 'inst-aditya',
      institutionName: body.institutionName || user.institutionName || 'Campus Partner',
      documentType: body.documentType || 'student_id_card',
      documentUrl: body.documentUrl || '',
      verifiedLegalName: String(body.verifiedLegalName || user.fullName),
      nameMatchScore: Number(body.nameMatchScore ?? 75),
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Verification submission failed.' },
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
    const verifId = typeof body.verifId === 'string' ? body.verifId : '';
    const approve = Boolean(body.approve);
    const reason = typeof body.reason === 'string' ? body.reason : undefined;

    if (!verifId) {
      return NextResponse.json({ success: false, error: 'verifId required.' }, { status: 400 });
    }

    const updated = await reviewDbVerification(verifId, approve, reason);
    if (!updated) {
      return NextResponse.json({ success: false, error: 'Verification request not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, verification: updated });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Review failed.' },
      { status: 500 }
    );
  }
}
