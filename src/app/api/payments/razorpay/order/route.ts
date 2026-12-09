import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const amountInr = Number(body.amountInr);
    const receipt = typeof body.receipt === 'string' ? body.receipt : `rcpt_${Date.now()}`;

    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      return NextResponse.json(
        { success: false, error: 'A valid positive amountInr is required.' },
        { status: 400 }
      );
    }

    const amountPaise = Math.round(amountInr * 100);
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt,
          payment_capture: 1,
        }),
      });

      const rzpData = await rzpRes.json().catch(() => ({}));
      if (!rzpRes.ok) {
        return NextResponse.json(
          { success: false, error: rzpData?.error?.description || 'Razorpay order creation failed.' },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        testMode: keyId.startsWith('rzp_test_'),
        provider: 'razorpay_api',
        keyId,
        orderId: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency || 'INR',
      });
    }

    // Transparent sandbox test mode when Razorpay credentials are not configured
    return NextResponse.json({
      success: true,
      testMode: true,
      provider: 'razorpay_sandbox_demo',
      orderId: `order_demo_${Date.now()}`,
      amount: amountPaise,
      currency: 'INR',
      notice: 'RAZORPAY_KEY_ID/SECRET not configured; running in local test-mode simulation.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create payment order.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
