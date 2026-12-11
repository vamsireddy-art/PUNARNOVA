import { NextResponse } from 'next/server';
import { validateDbCartItems } from '@/lib/db';

interface ValidateItemInput {
  productId: string;
  quantity: number;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const items: ValidateItemInput[] = Array.isArray(body.items) ? body.items : [];

    const result = await validateDbCartItems(
      items.map((i) => ({
        productId: String(i?.productId || ''),
        quantity: Number(i?.quantity ?? 1),
      }))
    );

    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      subtotal: result.subtotal,
      platformFee: result.platformFee,
      totalAmount: result.totalAmount,
    });
  } catch (err: any) {
    return NextResponse.json(
      { valid: false, error: err?.message || 'Order validation failed.' },
      { status: 500 }
    );
  }
}
