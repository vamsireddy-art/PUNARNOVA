import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { mapDbUserToAppUser } from '@/lib/db';

export async function PATCH(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const updates: Record<string, any> = { updated_at: new Date().toISOString() };

    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      updates.full_name = body.fullName.trim();
    }
    if (typeof body.mobileNumber === 'string' && body.mobileNumber.trim()) {
      updates.mobile_number = body.mobileNumber.trim();
    }
    if (typeof body.bio === 'string') {
      updates.bio = body.bio.trim();
    }
    if (typeof body.avatarUrl === 'string') {
      updates.avatar_url = body.avatarUrl.trim() || null;
    }

    const sb = getSupabaseAdmin();
    const { data: updated, error } = await sb
      .from('users')
      .update(updates)
      .eq('id', session.userId)
      .select('*')
      .single();

    if (error || !updated) {
      return NextResponse.json(
        { success: false, error: error?.message || 'Failed to update profile.' },
        { status: 500 }
      );
    }

    let instRow: Record<string, any> | null = null;
    if (updated.institution_id) {
      const { data: inst } = await sb
        .from('institutions')
        .select('*')
        .eq('id', updated.institution_id)
        .maybeSingle();
      instRow = inst;
    }

    return NextResponse.json({
      success: true,
      user: mapDbUserToAppUser(updated, instRow),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Profile update failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
