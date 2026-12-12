import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { mapDbUserToAppUser } from '@/lib/db';

export async function GET() {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: true, user: null });
    }

    const sb = getSupabaseAdmin();
    const { data: profile, error } = await sb
      .from('users')
      .select('*')
      .eq('id', session.userId)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { success: false, error: `Database sync error: ${error.message}` },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json({ success: true, user: null });
    }

    let institutionRow: Record<string, any> | null = null;
    if (profile.institution_id) {
      const { data: inst } = await sb
        .from('institutions')
        .select('*')
        .eq('id', profile.institution_id)
        .maybeSingle();
      institutionRow = inst;
    }

    return NextResponse.json({
      success: true,
      user: mapDbUserToAppUser(profile, institutionRow),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Session lookup failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
