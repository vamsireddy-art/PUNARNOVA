import { NextResponse } from 'next/server';
import { getDbHealthStatus } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await getDbHealthStatus();
    return NextResponse.json({ ok: true, ...status });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'DB health check failed' },
      { status: 500 }
    );
  }
}
