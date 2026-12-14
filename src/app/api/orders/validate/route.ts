import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

interface ValidateItemInput {
  productId: string;
  title?: string;
  quantity: number;
  unitPrice?: number;
}

const PLATFORM_FEE_INR = 20;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const items: ValidateItemInput[] = Array.isArray(body.items) ? body.items : [];

    if (items.length === 0) {
      return NextResponse.json(
        { valid: false, error: 'Your cart is empty.' },
        { status: 400 }
      );
    }

    const productIds = items.map((i) => i.productId).filter((id) => UUID_REGEX.test(id));
    if (productIds.length !== items.length) {
      return NextResponse.json(
        { valid: false, error: 'Cart contains an invalid or legacy product ID. Please remove it and add a live listing.' },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();
    const { data: dbProducts, error: dbErr } = await sb
      .from('products')
      .select('id, title, selling_price, status')
      .in('id', productIds);

    if (dbErr) {
      return NextResponse.json(
        { valid: false, error: `Failed to verify product availability: ${dbErr.message}` },
        { status: 500 }
      );
    }

    const prodMap = new Map((dbProducts || []).map((p) => [p.id, p]));
    let computedSubtotal = 0;

    for (const item of items) {
      const dbProd = prodMap.get(item.productId);
      if (!dbProd) {
        return NextResponse.json(
          {
            valid: false,
            error: `"${item.title || 'Item'}" no longer exists in the marketplace. Please remove it from your cart.`,
          },
          { status: 404 }
        );
      }

      if (dbProd.status !== 'available') {
        return NextResponse.json(
          {
            valid: false,
            error: `"${dbProd.title}" is no longer available (${dbProd.status}). Please remove it from your cart.`,
          },
          { status: 409 }
        );
      }

      const maxStock = 1;
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maxStock) {
        return NextResponse.json(
          {
            valid: false,
            error: `Requested quantity (${item.quantity}) exceeds available stock (${maxStock}) for "${dbProd.title}".`,
          },
          { status: 400 }
        );
      }

      const authoritativePrice = Number(dbProd.selling_price);
      if (!Number.isFinite(authoritativePrice) || authoritativePrice <= 0) {
        return NextResponse.json(
          { valid: false, error: 'Invalid item price detected in database.' },
          { status: 400 }
        );
      }

      computedSubtotal += authoritativePrice * item.quantity;
    }

    return NextResponse.json({
      valid: true,
      subtotal: computedSubtotal,
      platformFee: PLATFORM_FEE_INR,
      totalAmount: computedSubtotal + PLATFORM_FEE_INR,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Order validation failed.';
    return NextResponse.json(
      { valid: false, error: message },
      { status: 500 }
    );
  }
}
