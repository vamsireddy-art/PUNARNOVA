import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import { toggleDbWishlist } from '@/lib/db';

export async function POST(request: Request) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const productId = typeof body.productId === 'string' ? body.productId : '';
  if (!productId) {
    return NextResponse.json({ success: false, error: 'productId required.' }, { status: 400 });
  }

  const result = await toggleDbWishlist(session.userId, productId);
  return NextResponse.json({ success: true, ...result });
}
