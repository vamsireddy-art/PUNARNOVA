import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
    const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
    const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';
    const isDemoMode = Boolean(body.demoMode);

    if (!orderId) {
      return NextResponse.json(
        { verified: false, error: 'Missing razorpay_order_id.' },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (keySecret && !isDemoMode) {
      if (!paymentId || !signature) {
        return NextResponse.json(
          { verified: false, error: 'Missing razorpay_payment_id or razorpay_signature.' },
          { status: 400 }
        );
      }

      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const sigBuf = Buffer.from(signature, 'utf8');
      const expBuf = Buffer.from(expectedSignature, 'utf8');
      const isValid =
        sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

      if (!isValid) {
        return NextResponse.json(
          { verified: false, error: 'Invalid Razorpay payment signature.' },
          { status: 400 }
        );
      }

      return NextResponse.json({
        verified: true,
        paymentStatus: 'completed',
        provider: 'razorpay_hmac_verified',
        orderId,
        paymentId,
      });
    }

    // Demo/test mode verification when Razorpay secret is not configured
    if (!orderId.startsWith('order_demo_')) {
      return NextResponse.json(
        { verified: false, error: 'Razorpay secret not configured for non-demo order.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      verified: true,
      testMode: true,
      paymentStatus: 'completed',
      provider: 'razorpay_sandbox_demo',
      orderId,
      paymentId: paymentId || `pay_demo_${Date.now()}`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Payment verification failed.';
    return NextResponse.json({ verified: false, error: message }, { status: 500 });
  }
}
