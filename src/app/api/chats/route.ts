import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import {
  findDbUserById,
  getDbChatThread,
  listDbConversationsForUser,
  sendDbChatMessage,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get('productId');
  const buyerId = searchParams.get('buyerId') || session.userId;
  const sellerId = searchParams.get('sellerId');

  if (productId && sellerId) {
    const thread = await getDbChatThread(productId, buyerId, sellerId);
    return NextResponse.json({ success: true, ...thread });
  }

  const conversations = await listDbConversationsForUser(session.userId);
  return NextResponse.json({ success: true, conversations });
}

export async function POST(request: Request) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Sign in required to send messages.' }, { status: 401 });
  }

  const user = await findDbUserById(session.userId);
  if (!user) {
    return NextResponse.json({ success: false, error: 'User not found.' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const productId = typeof body.productId === 'string' ? body.productId : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';

  if (!productId || !content) {
    return NextResponse.json({ success: false, error: 'productId and content required.' }, { status: 400 });
  }

  const result = await sendDbChatMessage({
    productId,
    senderId: user.id,
    senderName: user.fullName,
    buyerId: typeof body.buyerId === 'string' && body.buyerId ? body.buyerId : user.id,
    buyerName: typeof body.buyerName === 'string' && body.buyerName ? body.buyerName : user.fullName,
    messageType: body.messageType || 'text',
    content,
    offerAmount: body.offerAmount !== undefined ? Number(body.offerAmount) : undefined,
    offerStatus: body.offerStatus,
  });

  if (!result) {
    return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, ...result });
}
