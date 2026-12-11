import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import { getDbBootstrapSnapshot } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = getServerSession();
    const snapshot = await getDbBootstrapSnapshot(session?.userId);
    return NextResponse.json({ success: true, ...snapshot });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to load data.' },
      { status: 500 }
    );
  }
}
