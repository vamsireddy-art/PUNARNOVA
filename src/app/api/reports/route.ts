import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const productId = typeof body.productId === 'string' ? body.productId : '';
    const reason = typeof body.reason === 'string' ? body.reason : 'other';
    const description = typeof body.description === 'string' ? body.description : '';

    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required.' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: created, error } = await sb
      .from('product_reports')
      .insert({
        product_id: productId,
        reporter_id: session.userId,
        reason,
        details: description,
        status: 'pending',
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, report: created }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Report submission failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
