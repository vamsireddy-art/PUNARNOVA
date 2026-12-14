import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const targetProductId = typeof body.targetProductId === 'string' ? body.targetProductId.trim() : '';
    const rawOfferedProductId = typeof body.offeredProductId === 'string' ? body.offeredProductId.trim() : '';
    const offeredProductTitle =
      typeof body.offeredProductTitle === 'string' ? body.offeredProductTitle.trim() : '';
    const ownerId = typeof body.ownerId === 'string' ? body.ownerId.trim() : '';
    const rawNotes = typeof body.notes === 'string' ? body.notes.trim() : '';
    const handoverSpot = typeof body.handoverSpot === 'string' ? body.handoverSpot : 'Central Library Foyer';

    if (!targetProductId || !UUID_REGEX.test(targetProductId) || !ownerId || !UUID_REGEX.test(ownerId)) {
      return NextResponse.json({ success: false, error: 'Valid targetProductId and ownerId are required.' }, { status: 400 });
    }

    const hasValidOfferedUuid = UUID_REGEX.test(rawOfferedProductId);
    const offeredProductId = hasValidOfferedUuid ? rawOfferedProductId : targetProductId;
    const notes =
      !hasValidOfferedUuid && offeredProductTitle
        ? `[Offered: ${offeredProductTitle}]${rawNotes ? ` ${rawNotes}` : ''}`
        : rawNotes;

    const sb = getSupabaseAdmin();
    const { data: created, error } = await sb
      .from('product_exchanges')
      .insert({
        requester_id: session.userId,
        offered_product_id: offeredProductId,
        target_product_id: targetProductId,
        owner_id: ownerId,
        status: 'proposed',
        proposal_notes: notes,
        exchange_location: handoverSpot,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    await sb.from('notifications').insert({
      user_id: ownerId,
      title: 'New Book Swap Proposal!',
      message: notes || 'A student proposed a peer-to-peer item swap with you.',
      type: 'exchange_request',
      link_url: '/exchange',
    });

    return NextResponse.json({ success: true, exchange: created }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to propose exchange.';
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
    const exchangeId = typeof body.exchangeId === 'string' ? body.exchangeId : '';
    const status = typeof body.status === 'string' ? body.status : '';

    if (!exchangeId || !status) {
      return NextResponse.json({ success: false, error: 'exchangeId and status are required.' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: ex } = await sb
      .from('product_exchanges')
      .select('id, requester_id, owner_id')
      .eq('id', exchangeId)
      .maybeSingle();

    if (!ex) return NextResponse.json({ success: false, error: 'Exchange not found.' }, { status: 404 });
    if (ex.requester_id !== session.userId && ex.owner_id !== session.userId && session.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden.' }, { status: 403 });
    }

    const { error } = await sb
      .from('product_exchanges')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', exchangeId);

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    if (status === 'accepted' || status === 'declined' || status === 'completed') {
      const notifyUserId = ex.requester_id === session.userId ? ex.owner_id : ex.requester_id;
      await sb.from('notifications').insert({
        user_id: notifyUserId,
        title:
          status === 'accepted'
            ? 'Swap Request Accepted!'
            : status === 'completed'
              ? 'Swap Handover Completed!'
              : 'Swap Request Declined',
        message:
          status === 'accepted'
            ? 'The seller accepted your swap request. Open Smart Swap to contact them and arrange handover.'
            : status === 'completed'
              ? 'Your peer swap handover has been marked as completed.'
              : 'Your swap proposal was declined by the seller.',
        type: 'exchange_status',
        link_url: '/exchange',
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update exchange.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
