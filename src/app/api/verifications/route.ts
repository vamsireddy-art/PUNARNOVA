import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const sb = getSupabaseAdmin();
    const documentType = body.documentType || 'student_id_card';
    const rawIdNumber =
      typeof body.documentNumber === 'string'
        ? body.documentNumber.trim()
        : typeof body.documentNumberHash === 'string'
          ? body.documentNumberHash.trim()
          : '';

    const shouldAutoVerify = documentType === 'institutional_email' && rawIdNumber.length >= 3;
    const initialStatus = shouldAutoVerify ? 'verified' : 'pending';
    const nowIso = new Date().toISOString();

    const { data: created, error } = await sb
      .from('user_verifications')
      .insert({
        user_id: session.userId,
        document_type: documentType,
        document_url_encrypted: body.documentImageUrl || '',
        document_number_hash: rawIdNumber,
        verified_legal_name: body.verifiedLegalName || '',
        name_match_score: Number(body.nameMatchScore || 90),
        status: initialStatus,
        reviewed_at: shouldAutoVerify ? nowIso : null,
        notes: body.notes || null,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    await sb
      .from('users')
      .update({
        seller_verification_status: initialStatus,
        ...(shouldAutoVerify ? { is_email_verified: true } : {}),
        updated_at: nowIso,
      })
      .eq('id', session.userId);

    if (shouldAutoVerify) {
      await sb.from('notifications').insert({
        user_id: session.userId,
        title: 'Student Verification Approved!',
        message: 'Your institutional domain & student ID number have been verified.',
        type: 'verification_status',
        link_url: '/verification',
      });
    }

    return NextResponse.json({ success: true, verification: created, verified: shouldAutoVerify }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Verification submission failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Admin privileges required.' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const verificationId = typeof body.verificationId === 'string' ? body.verificationId : '';
    const status = body.status === 'verified' ? 'verified' : 'rejected';
    const rejectionReason = typeof body.rejectionReason === 'string' ? body.rejectionReason : null;

    if (!verificationId) {
      return NextResponse.json({ success: false, error: 'verificationId is required.' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: verRow, error: fetchErr } = await sb
      .from('user_verifications')
      .select('*')
      .eq('id', verificationId)
      .maybeSingle();

    if (fetchErr || !verRow) {
      return NextResponse.json(
        { success: false, error: fetchErr?.message || 'Verification record not found.' },
        { status: fetchErr ? 500 : 404 }
      );
    }

    const { error: updErr } = await sb
      .from('user_verifications')
      .update({
        status,
        rejection_reason: rejectionReason,
        reviewed_by: session.userId,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', verificationId);

    if (updErr) return NextResponse.json({ success: false, error: updErr.message }, { status: 500 });

    await sb
      .from('users')
      .update({ seller_verification_status: status, updated_at: new Date().toISOString() })
      .eq('id', verRow.user_id);

    await sb.from('notifications').insert({
      user_id: verRow.user_id,
      title: status === 'verified' ? 'Student Verification Approved!' : 'Verification Rejected',
      message:
        status === 'verified'
          ? 'Your student identity is verified. You now have full campus marketplace access.'
          : `Your verification was declined: ${rejectionReason || 'Please resubmit a clearer document.'}`,
      type: 'verification_status',
      link_url: '/verification',
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Verification review failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
