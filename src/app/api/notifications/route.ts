import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import { listDbNotificationsForUser, markDbNotificationsRead } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: true, notifications: [] });
  }
  const notifications = await listDbNotificationsForUser(session.userId);
  return NextResponse.json({ success: true, notifications });
}

export async function PATCH() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const notifications = await markDbNotificationsRead(session.userId);
  return NextResponse.json({ success: true, notifications });
}
