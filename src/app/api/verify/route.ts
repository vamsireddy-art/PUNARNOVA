import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import { findDbUserById, submitDbVerification } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const user = await findDbUserById(session.userId);
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const { legalName, registeredName } = body;

    let matchScore = 96.0;
    if (legalName && registeredName && String(legalName).toLowerCase() !== String(registeredName).toLowerCase()) {
      matchScore = 76.0;
    }

    const result = await submitDbVerification({
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      institutionId: body.institutionId || user.institutionId || 'inst-aditya',
      institutionName: body.institutionName || user.institutionName || 'Campus Partner',
      documentType: body.documentType || 'student_id_card',
      documentUrl: body.documentUrl || '',
      verifiedLegalName: String(legalName || user.fullName),
      nameMatchScore: matchScore,
    });

    return NextResponse.json({
      success: true,
      verificationId: result.verification.id,
      status: result.userStatus,
      nameMatchScore: matchScore,
      message: 'Student ID card received and encrypted under DPDP Act safeguards.',
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
