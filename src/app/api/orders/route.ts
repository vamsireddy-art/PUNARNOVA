import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import {
  createDbOrdersFromCart,
  findDbUserById,
  listDbOrdersForUser,
  updateDbOrderStatus,
} from '@/lib/db';
import { sendEmail } from '@/lib/email';
import { generateOrderConfirmationEmailHtml } from '@/lib/emailTemplate';
import { OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const user = await findDbUserById(session.userId);
  const orders = await listDbOrdersForUser(user);
  return NextResponse.json({ success: true, orders });
}

export async function POST(request: NextRequest) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Sign in required to place an order.' }, { status: 401 });
    }

    const buyer = await findDbUserById(session.userId);
    if (!buyer) {
      return NextResponse.json({ success: false, error: 'Buyer account not found.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const items = Array.isArray(body.items) ? body.items : [];

    const result = await createDbOrdersFromCart({
      buyer,
      buyerNameOverride: typeof body.buyerName === 'string' ? body.buyerName : undefined,
      items: items.map((i: any) => ({
        productId: String(i.productId || ''),
        quantity: Number(i.quantity || 1),
      })),
      paymentMethod: body.paymentMethod || 'razorpay',
      paymentStatus: body.paymentStatus || 'pending',
      fulfillmentType: body.fulfillmentType || 'campus_handover',
      deliveryAddress: String(body.deliveryAddress || 'Campus Peer Handover Point'),
      handoverSpot: typeof body.handoverSpot === 'string' ? body.handoverSpot : undefined,
    });

    if (result.error || !result.orders) {
      return NextResponse.json(
        { success: false, error: result.error || 'Could not create order.' },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json({
      success: true,
      orders: result.orders,
      primaryOrder: result.orders[0],
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Order creation failed.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const orderId = typeof body.orderId === 'string' ? body.orderId : '';
    const status = body.status as OrderStatus;
    const notes = typeof body.notes === 'string' ? body.notes : undefined;

    if (!orderId || !status) {
      return NextResponse.json({ success: false, error: 'orderId and status are required.' }, { status: 400 });
    }

    const user = await findDbUserById(session.userId);
    const accessible = await listDbOrdersForUser(user);
    const target = accessible.find((o) => o.id === orderId);

    if (!target) {
      return NextResponse.json({ success: false, error: 'Order not found.' }, { status: 404 });
    }

    const canManage =
      session.role === 'admin' ||
      session.role === 'moderator' ||
      target.sellerId === session.userId;

    if (!canManage) {
      return NextResponse.json(
        { success: false, error: 'Only admins or the seller can update order status.' },
        { status: 403 }
      );
    }

    const updatedResult = await updateDbOrderStatus(orderId, status, notes);
    if (updatedResult.error || !updatedResult.order) {
      return NextResponse.json({ success: false, error: updatedResult.error }, { status: 400 });
    }

    const order = updatedResult.order;
    if (status === 'confirmed' && updatedResult.previousStatus !== 'confirmed' && order.buyerEmail) {
      try {
        const originHeader = request.headers.get('origin');
        const baseUrl =
          originHeader ||
          process.env.NEXT_PUBLIC_APP_URL ||
          request.nextUrl.origin ||
          'http://localhost:3000';
        const html = generateOrderConfirmationEmailHtml({
          buyerName: order.buyerName,
          orderNumber: order.orderNumber,
          totalAmount: order.totalAmount,
          pickupCode: order.pickupCode,
          deliveryAddress: order.deliveryAddress,
          fulfillmentType: order.fulfillmentType,
          ordersUrl: `${baseUrl.replace(/\/+$/, '')}/orders`,
          items: order.items.map((item) => ({
            title: item.product.title,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        });
        await sendEmail(order.buyerEmail, `Order Confirmed! #${order.orderNumber} — PunarNova`, html);
      } catch (emailErr) {
        console.warn('[Order Confirm Email Warning]', emailErr);
      }
    }

    return NextResponse.json({ success: true, order });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed updating order.' },
      { status: 500 }
    );
  }
}
