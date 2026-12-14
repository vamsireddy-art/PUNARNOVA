import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sb = getSupabaseAdmin();
    const { count, error } = await sb
      .from('institutions')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      tablesReachable: true,
      institutionsCount: count ?? 0,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Supabase connection failed.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
