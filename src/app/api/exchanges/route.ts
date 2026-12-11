import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import {
  createDbExchange,
  findDbUserById,
  listDbExchangesForUser,
  updateDbExchange,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const user = await findDbUserById(session.userId);
  const exchanges = await listDbExchangesForUser(user);
  return NextResponse.json({ success: true, exchanges });
}

export async function POST(request: Request) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Sign in required to propose a swap.' }, { status: 401 });
    }
    const requester = await findDbUserById(session.userId);
    if (!requester) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    if (!body.offeredProduct || !body.targetProduct || !body.ownerId) {
      return NextResponse.json({ success: false, error: 'Invalid swap proposal payload.' }, { status: 400 });
    }

    const exchange = await createDbExchange({
      requesterId: requester.id,
      requesterName: requester.fullName,
      requesterCampus: requester.institutionName || body.requesterCampus || 'Campus Partner',
      offeredProduct: body.offeredProduct,
      targetProduct: body.targetProduct,
      ownerId: body.ownerId,
      ownerName: body.ownerName || 'Peer Seller',
      ownerCampus: body.ownerCampus || 'Campus Partner',
      notes: String(body.notes || 'Direct book exchange proposed'),
      handoverSpot: body.handoverSpot,
    });

    return NextResponse.json({ success: true, exchange });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to create exchange.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const exchangeId = typeof body.exchangeId === 'string' ? body.exchangeId : '';
    if (!exchangeId) {
      return NextResponse.json({ success: false, error: 'exchangeId required.' }, { status: 400 });
    }

    const user = await findDbUserById(session.userId);
    const accessible = await listDbExchangesForUser(user);
    if (!accessible.some((e) => e.id === exchangeId)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const exchange = await updateDbExchange(exchangeId, {
      status: body.status,
      rating: body.rating,
      ratingComment: body.ratingComment,
    });

    if (!exchange) {
      return NextResponse.json({ success: false, error: 'Exchange not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, exchange });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to update exchange.' },
      { status: 500 }
    );
  }
}
