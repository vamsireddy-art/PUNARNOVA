import { NextResponse } from 'next/server';
import { MOCK_PRODUCTS } from '@/lib/mock-data';

interface ValidateItemInput {
  productId: string;
  title?: string;
  quantity: number;
  unitPrice: number;
  status?: string;
  stock?: number;
}

const PLATFORM_FEE_INR = 20;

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

    let computedSubtotal = 0;

    for (const item of items) {
      const catalogMatch = MOCK_PRODUCTS.find((p) => p.id === item.productId);
      const effectiveStatus = catalogMatch?.status || item.status || 'available';
      const maxStock = catalogMatch
        ? Math.max(1, catalogMatch.stock ?? 1)
        : Math.max(1, item.stock ?? 1);
      const effectivePrice = catalogMatch ? catalogMatch.sellingPrice : Number(item.unitPrice);

      if (effectiveStatus !== 'available') {
        return NextResponse.json(
          {
            valid: false,
            error: `"${catalogMatch?.title || item.title || 'Item'}" is no longer available (${effectiveStatus}). Please remove it from your cart.`,
          },
          { status: 409 }
        );
      }

      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maxStock) {
        return NextResponse.json(
          {
            valid: false,
            error: `Requested quantity (${item.quantity}) exceeds available stock (${maxStock}) for "${catalogMatch?.title || item.title || 'item'}".`,
          },
          { status: 400 }
        );
      }

      if (!Number.isFinite(effectivePrice) || effectivePrice <= 0) {
        return NextResponse.json(
          { valid: false, error: 'Invalid item price detected.' },
          { status: 400 }
        );
      }

      computedSubtotal += effectivePrice * item.quantity;
    }

    return NextResponse.json({
      valid: true,
      subtotal: computedSubtotal,
      platformFee: PLATFORM_FEE_INR,
      totalAmount: computedSubtotal + PLATFORM_FEE_INR,
    });
  } catch (err: any) {
    return NextResponse.json(
      { valid: false, error: err?.message || 'Order validation failed.' },
      { status: 500 }
    );
  }
}
