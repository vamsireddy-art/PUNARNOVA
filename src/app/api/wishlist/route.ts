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
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required.' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    let { data: wlRow } = await sb
      .from('wishlists')
      .select('id')
      .eq('user_id', session.userId)
      .maybeSingle();

    if (!wlRow) {
      const { data: created, error: createErr } = await sb
        .from('wishlists')
        .insert({ user_id: session.userId })
        .select('id')
        .single();
      if (createErr || !created) {
        return NextResponse.json(
          { success: false, error: createErr?.message || 'Failed to initialize wishlist.' },
          { status: 500 }
        );
      }
      wlRow = created;
    }

    const { data: existing } = await sb
      .from('wishlist_items')
      .select('id')
      .eq('wishlist_id', wlRow.id)
      .eq('product_id', productId)
      .maybeSingle();

    if (existing) {
      const { error: delErr } = await sb
        .from('wishlist_items')
        .delete()
        .eq('id', existing.id);
      if (delErr) return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
      return NextResponse.json({ success: true, wishlisted: false });
    }

    const { error: insErr } = await sb
      .from('wishlist_items')
      .insert({ wishlist_id: wlRow.id, product_id: productId });
    if (insErr) return NextResponse.json({ success: false, error: insErr.message }, { status: 500 });

    return NextResponse.json({ success: true, wishlisted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Wishlist toggle failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
