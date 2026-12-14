import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to place an order.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Order must contain at least one item.' },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();
    const orderNumber = `PN-${Math.floor(100000 + Math.random() * 900000)}`;
    const pickupCode = orderNumber.slice(-6);

    // Resolve authoritative seller_id & prices from Supabase products
    const firstProductId = items[0]?.product?.id || items[0]?.productId;
    let authoritativeSellerId = body.sellerId;
    if (firstProductId) {
      const { data: prodRow } = await sb
        .from('products')
        .select('seller_id')
        .eq('id', firstProductId)
        .maybeSingle();
      if (prodRow?.seller_id) {
        authoritativeSellerId = prodRow.seller_id;
      }
    }

    // Optional address persistence
    let addressId: string | null = null;
    if (body.address && typeof body.address === 'object') {
      const { data: addrRow } = await sb
        .from('addresses')
        .insert({
          user_id: session.userId,
          hostel_or_building: body.address.hostelOrBuilding || 'Campus Hostel',
          room_or_flat: body.address.roomOrFlat || 'N/A',
          campus_landmark: body.address.campusLandmark || null,
          city: body.address.city || 'Campus',
          state: body.address.state || 'India',
          pincode: body.address.pincode || '000000',
          phone_number: body.address.phoneNumber || '0000000000',
        })
        .select('id')
        .single();
      addressId = addrRow?.id || null;
    }

    const { data: orderRow, error: orderErr } = await sb
      .from('orders')
      .insert({
        order_number: orderNumber,
        buyer_id: session.userId,
        seller_id: authoritativeSellerId || session.userId,
        address_id: addressId,
        subtotal: Number(body.subtotal || 0),
        platform_fee: Number(body.platformFee ?? 20),
        delivery_fee: Number(body.deliveryFee || 0),
        student_discount: Number(body.studentDiscount || 0),
        total_amount: Number(body.totalAmount || 0),
        payment_method: body.paymentMethod || 'razorpay',
        payment_status: body.paymentStatus || 'pending',
        fulfillment_type: body.fulfillmentType || 'campus_handover',
        order_status: 'created',
      })
      .select('*')
      .single();

    if (orderErr || !orderRow) {
      return NextResponse.json(
        { success: false, error: `Failed to create order: ${orderErr?.message || 'Unknown error'}` },
        { status: 500 }
      );
    }

    const orderItemsPayload = items.map((i: any) => ({
      order_id: orderRow.id,
      product_id: i.product?.id || i.productId,
      unit_price: Number(i.unitPrice ?? i.product?.sellingPrice ?? 0),
      quantity: Math.max(1, Number(i.quantity || 1)),
    }));

    const { error: itemsErr } = await sb.from('order_items').insert(orderItemsPayload);
    if (itemsErr) {
      await sb.from('orders').delete().eq('id', orderRow.id);
      return NextResponse.json(
        { success: false, error: `Failed to save order items: ${itemsErr.message}` },
        { status: 500 }
      );
    }

    // Decrement product stock and mark as sold only when remaining stock reaches 0
    const productIds = orderItemsPayload.map((it: any) => it.product_id).filter(Boolean);
    if (productIds.length > 0) {
      const { data: prodRows } = await sb
        .from('products')
        .select('id, stock')
        .in('id', productIds);

      const stockById = new Map(
        (prodRows || []).map((p: { id: string; stock?: number | null }) => [
          p.id,
          Math.max(1, Number(p.stock ?? 1)),
        ])
      );

      for (const item of orderItemsPayload) {
        if (!item.product_id) continue;
        const currentStock = stockById.get(item.product_id) ?? 1;
        const orderedQty = Math.max(1, Number(item.quantity || 1));
        const remainingStock = Math.max(0, currentStock - orderedQty);
        stockById.set(item.product_id, remainingStock);

        await sb
          .from('products')
          .update({
            stock: remainingStock,
            status: remainingStock > 0 ? 'available' : 'sold',
          })
          .eq('id', item.product_id);
      }
    }

    const { data: cartRow } = await sb
      .from('carts')
      .select('id')
      .eq('user_id', session.userId)
      .maybeSingle();
    if (cartRow) {
      await sb.from('cart_items').delete().eq('cart_id', cartRow.id);
    }

    await sb.from('notifications').insert({
      user_id: session.userId,
      title: 'Order Placed!',
      message: `Order #${orderNumber} placed. Campus Handover Code: ${pickupCode}.`,
      type: 'order_update',
      link_url: '/orders',
    });

    return NextResponse.json(
      {
        success: true,
        order: {
          id: orderRow.id,
          orderNumber,
          pickupCode,
          createdAt: orderRow.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Order creation failed.';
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
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    const status = typeof body.status === 'string' ? body.status.trim() : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim() : undefined;

    if (!orderId || !status) {
      return NextResponse.json(
        { success: false, error: 'orderId and status are required.' },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();
    const { data: existingOrder, error: fetchErr } = await sb
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (fetchErr || !existingOrder) {
      return NextResponse.json(
        { success: false, error: fetchErr?.message || 'Order not found.' },
        { status: fetchErr ? 500 : 404 }
      );
    }

    const isParticipant =
      existingOrder.buyer_id === session.userId || existingOrder.seller_id === session.userId;
    if (!isParticipant && session.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden.' }, { status: 403 });
    }

    const { error: updErr } = await sb
      .from('orders')
      .update({ order_status: status, updated_at: new Date().toISOString() })
      .eq('id', orderId);

    if (updErr) {
      return NextResponse.json({ success: false, error: updErr.message }, { status: 500 });
    }

    await sb.from('notifications').insert({
      user_id: existingOrder.buyer_id,
      title: `Order #${existingOrder.order_number} Status: ${status.replace(/_/g, ' ').toUpperCase()}`,
      message: notes || `Your order status is now ${status.replace(/_/g, ' ')}.`,
      type: 'order_update',
      link_url: '/orders',
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update order status.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
