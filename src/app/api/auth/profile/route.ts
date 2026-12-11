import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import { updateDbUserProfile } from '@/lib/db';

export async function PATCH(request: Request) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const updated = await updateDbUserProfile(session.userId, {
    ...(typeof body.fullName === 'string' ? { fullName: body.fullName.trim() } : {}),
    ...(typeof body.mobileNumber === 'string' ? { mobileNumber: body.mobileNumber.trim() } : {}),
    ...(typeof body.institutionId === 'string' ? { institutionId: body.institutionId } : {}),
    ...(typeof body.institutionName === 'string' ? { institutionName: body.institutionName } : {}),
    ...(body.institutionType ? { institutionType: body.institutionType } : {}),
    ...(typeof body.bio === 'string' ? { bio: body.bio.trim() } : {}),
    ...(Array.isArray(body.blockedUserIds) ? { blockedUserIds: body.blockedUserIds } : {}),
  });

  if (!updated) {
    return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, user: updated });
}
