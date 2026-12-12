import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import {
  adminDeleteDbUser,
  adminUpdateDbUser,
  listDbAllUsersForAdmin,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Admin clearance required.' }, { status: 403 });
  }

  const users = await listDbAllUsersForAdmin();
  return NextResponse.json({ success: true, users });
}

export async function PATCH(request: Request) {
  const session = getServerSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Admin clearance required.' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const userId = typeof body.userId === 'string' ? body.userId : '';
  if (!userId) {
    return NextResponse.json({ success: false, error: 'userId is required.' }, { status: 400 });
  }

  const updated = await adminUpdateDbUser(userId, {
    ...(typeof body.fullName === 'string' ? { fullName: body.fullName.trim() } : {}),
    ...(typeof body.mobileNumber === 'string' ? { mobileNumber: body.mobileNumber.trim() } : {}),
    ...(body.role ? { role: body.role } : {}),
    ...(body.verificationStatus ? { verificationStatus: body.verificationStatus } : {}),
  });

  if (!updated) {
    return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, user: updated });
}

export async function DELETE(request: Request) {
  const session = getServerSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'Admin clearance required.' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const userId = typeof body.userId === 'string' ? body.userId : '';
  if (!userId) {
    return NextResponse.json({ success: false, error: 'userId is required.' }, { status: 400 });
  }
  if (userId === session.userId) {
    return NextResponse.json(
      { success: false, error: 'You cannot delete your own active admin account.' },
      { status: 400 }
    );
  }

  const deleted = await adminDeleteDbUser(userId);
  if (!deleted) {
    return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
