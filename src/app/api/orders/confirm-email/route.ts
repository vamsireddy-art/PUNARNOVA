import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/email';
import { generateOrderConfirmationEmailHtml } from '@/lib/emailTemplate';

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const toEmail = typeof body.toEmail === 'string' ? body.toEmail.trim().toLowerCase() : '';
    const buyerName = typeof body.buyerName === 'string' ? body.buyerName.trim() : 'Student';
    const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim() : '';
    const totalAmount = Number(body.totalAmount ?? 0);
    const pickupCode = typeof body.pickupCode === 'string' ? body.pickupCode.trim() : undefined;
    const deliveryAddress =
      typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : undefined;
    const fulfillmentType =
      typeof body.fulfillmentType === 'string' ? body.fulfillmentType.trim() : undefined;
    const items = Array.isArray(body.items)
      ? body.items.map((item: { title?: unknown; quantity?: unknown; unitPrice?: unknown }) => ({
          title: typeof item?.title === 'string' ? item.title : 'Campus Item',
          quantity: Math.max(1, Number(item?.quantity ?? 1)),
          unitPrice: Math.max(0, Number(item?.unitPrice ?? 0)),
        }))
      : [];

    if (!toEmail || !EMAIL_REGEX.test(toEmail)) {
      return NextResponse.json(
        { success: false, error: 'A valid recipient email address is required.' },
        { status: 400 }
      );
    }

    if (!orderNumber) {
      return NextResponse.json(
        { success: false, error: 'Order number is required.' },
        { status: 400 }
      );
    }

    const originHeader = request.headers.get('origin');
    const baseUrl =
      originHeader ||
      process.env.NEXT_PUBLIC_APP_URL ||
      request.nextUrl.origin ||
      'http://localhost:3000';
    const ordersUrl = `${baseUrl.replace(/\/+$/, '')}/orders`;

    const html = generateOrderConfirmationEmailHtml({
      buyerName,
      orderNumber,
      totalAmount,
      pickupCode,
      deliveryAddress,
      fulfillmentType,
      ordersUrl,
      items,
    });

    const emailResult = await sendEmail(
      toEmail,
      `Order Confirmed! #${orderNumber} — PunarNova`,
      html
    );

    console.log(
      `[API /api/orders/confirm-email] Order #${orderNumber} confirmation sent to ${toEmail} via ${emailResult.provider}`
    );

    return NextResponse.json({
      success: true,
      provider: emailResult.provider,
      devMode: Boolean(emailResult.devMode),
      message: `Order confirmation email sent to ${toEmail}.`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to send order confirmation email.';
    console.error('[API /api/orders/confirm-email Error]', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
