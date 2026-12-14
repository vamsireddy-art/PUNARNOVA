import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { mapDbUserToAppUser } from '@/lib/db';

export async function GET() {
  try {
    const sessionUser = getSessionFromCookies();
    if (!sessionUser || sessionUser.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Admin access required' }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const [{ data, error }, { data: instRows }] = await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: false }),
      supabase.from('institutions').select('id, name, type'),
    ]);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const instById = new Map((instRows || []).map((i) => [i.id, i]));
    const users = (data || []).map((row) =>
      mapDbUserToAppUser(row, instById.get(row.institution_id) || null)
    );
    return NextResponse.json({ success: true, users });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load users' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const sessionUser = getSessionFromCookies();
    if (!sessionUser || sessionUser.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const { userId, role, verificationStatus } = body || {};
    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (role) updates.role = role;
    if (verificationStatus) updates.seller_verification_status = verificationStatus;

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    let instRow: Record<string, any> | null = null;
    if (data?.institution_id) {
      const { data: inst } = await supabase
        .from('institutions')
        .select('id, name, type')
        .eq('id', data.institution_id)
        .maybeSingle();
      instRow = inst;
    }

    return NextResponse.json({ success: true, user: mapDbUserToAppUser(data, instRow) });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update user' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const sessionUser = getSessionFromCookies();
    if (!sessionUser || sessionUser.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    let userId = searchParams.get('userId');
    if (!userId) {
      const body = await req.json().catch(() => ({}));
      if (typeof body?.userId === 'string') {
        userId = body.userId;
      }
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
    }

    if (userId === sessionUser.userId) {
      return NextResponse.json(
        { success: false, error: 'You cannot delete your own active administrator account.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { error: dbErr } = await supabase.from('users').delete().eq('id', userId);
    if (dbErr) {
      return NextResponse.json({ success: false, error: dbErr.message }, { status: 500 });
    }

    await supabase.auth.admin.deleteUser(userId).catch(() => {});
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete user' },
      { status: 500 }
    );
  }
}
