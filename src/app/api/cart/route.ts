import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

async function getOrCreateCartId(userId: string): Promise<string> {
  const sb = getSupabaseAdmin();
  const { data: existing, error: selErr } = await sb
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (selErr) throw new Error(selErr.message);
  if (existing) return existing.id;

  const { data: created, error: insErr } = await sb
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single();

  if (insErr || !created) throw new Error(insErr?.message || 'Failed to create cart');
  return created.id;
}

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const quantity = Math.max(1, Number(body.quantity || 1));

    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required.' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const cartId = await getOrCreateCartId(session.userId);

    const { data: existingItem } = await sb
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cartId)
      .eq('product_id', productId)
      .maybeSingle();

    if (existingItem) {
      const nextQty = Math.min(existingItem.quantity + quantity, 10);
      const { error } = await sb
        .from('cart_items')
        .update({ quantity: nextQty })
        .eq('id', existingItem.id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    } else {
      const { error } = await sb
        .from('cart_items')
        .insert({ cart_id: cartId, product_id: productId, quantity });
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Cart update failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const quantity = Number(body.quantity || 0);

    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required.' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const cartId = await getOrCreateCartId(session.userId);

    if (quantity <= 0) {
      const { error } = await sb
        .from('cart_items')
        .delete()
        .eq('cart_id', cartId)
        .eq('product_id', productId);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    } else {
      const { error } = await sb
        .from('cart_items')
        .update({ quantity })
        .eq('cart_id', cartId)
        .eq('product_id', productId);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Cart update failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    const sb = getSupabaseAdmin();
    const { data: cartRow } = await sb
      .from('carts')
      .select('id')
      .eq('user_id', session.userId)
      .maybeSingle();

    if (!cartRow) return NextResponse.json({ success: true });

    let query = sb.from('cart_items').delete().eq('cart_id', cartRow.id);
    if (productId) {
      query = query.eq('product_id', productId);
    }
    const { error } = await query;
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Cart delete failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
