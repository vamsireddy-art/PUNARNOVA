/**
 * Generate branded HTML email for PunarNova OTP verification
 */
export function generateOtpEmailHtml(otp: string, expiryMinutes: number = 5): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Verify Your PunarNova Account</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FFFBEB; margin: 0; padding: 24px; color: #1F2937; }
    .container { max-width: 520px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E5E7EB; overflow: hidden; box-shadow: 0 4px 12px rgba(22,101,52,0.08); }
    .header { background: #166534; padding: 32px 24px; text-align: center; color: #FFFFFF; }
    .header h1 { margin: 0; font-size: 24px; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 13px; color: #DCFCE7; }
    .content { padding: 32px 24px; }
    .otp-box { text-align: center; margin: 28px 0; background: #F5F5EB; padding: 20px; border-radius: 12px; border: 1px dashed #A7C4A0; }
    .otp-code { font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #166534; font-family: monospace; }
    .warning { font-size: 12px; color: #6B7280; line-height: 1.5; margin-top: 20px; border-top: 1px solid #E5E7EB; padding-top: 16px; }
    .footer { text-align: center; font-size: 11px; color: #6B7280; padding: 16px 24px; background: #F5F5EB; border-top: 1px solid #E5E7EB; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>PunarNova</h1>
      <p>Discover &bull; Reuse &bull; Grow &mdash; Campus Peer-to-Peer Educational Exchange</p>
    </div>
    <div class="content">
      <h2 style="font-size: 18px; margin-top: 0; color: #0f172a;">Verify Your Email Address</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.6;">
        Welcome to PunarNova! Use the verification code below to confirm your educational email and complete your account registration:
      </p>
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <p style="margin: 8px 0 0; font-size: 12px; color: #64748b;">Valid for ${expiryMinutes} minutes</p>
      </div>
      <div class="warning">
        <p><strong>Security Note:</strong> Never share this code with anyone. PunarNova staff will never ask for your verification code.</p>
        <p>If you did not initiate this request, you can safely ignore this email.</p>
      </div>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} PunarNova. Circular Economy for Universities.
    </div>
  </div>
</body>
</html>
`;
}

/**
 * Generate branded HTML email for PunarNova Password Reset
 */
export function generatePasswordResetEmailHtml(resetUrl: string, expiryMinutes: number = 15): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Reset Your PunarNova Password</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 24px; color: #0F172A; }
    .container { max-width: 520px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E2E8F0; overflow: hidden; box-shadow: 0 4px 12px rgba(11,31,51,0.06); }
    .header { background: #0B1F33; padding: 32px 24px; text-align: center; color: #FFFFFF; }
    .header h1 { margin: 0; font-size: 24px; letter-spacing: -0.5px; }
    .header h1 span { color: #10B981; }
    .header p { margin: 6px 0 0; font-size: 13px; color: #D1FAE5; }
    .content { padding: 32px 24px; }
    .cta-box { text-align: center; margin: 28px 0; background: #ECFDF5; padding: 24px; border-radius: 12px; border: 1px solid #A7F3D0; }
    .btn { display: inline-block; background-color: #10B981; color: #0B1F33 !important; text-decoration: none; font-weight: 800; font-size: 14px; padding: 14px 28px; border-radius: 10px; }
    .link-fallback { margin-top: 16px; font-size: 11px; color: #64748B; word-break: break-all; }
    .warning { font-size: 12px; color: #64748B; line-height: 1.5; margin-top: 20px; border-top: 1px solid #E2E8F0; padding-top: 16px; }
    .footer { text-align: center; font-size: 11px; color: #64748B; padding: 16px 24px; background: #F8FAFC; border-top: 1px solid #E2E8F0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Punar<span>Nova</span></h1>
      <p>Discover &bull; Reuse &bull; Grow &mdash; Campus Peer-to-Peer Educational Exchange</p>
    </div>
    <div class="content">
      <h2 style="font-size: 18px; margin-top: 0; color: #0B1F33;">Reset Your Account Password</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.6;">
        We received a request to reset the password for your PunarNova account. Click the button below to choose a new password:
      </p>
      <div class="cta-box">
        <a href="${resetUrl}" class="btn">Reset Password</a>
        <p style="margin: 12px 0 0; font-size: 12px; color: #065F46; font-weight: 600;">Valid for ${expiryMinutes} minutes</p>
      </div>
      <div class="link-fallback">
        If the button above doesn't work, copy and paste this link into your browser:<br />
        <a href="${resetUrl}" style="color: #059669;">${resetUrl}</a>
      </div>
      <div class="warning">
        <p><strong>Security Note:</strong> Never share this reset link with anyone. If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.</p>
      </div>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} PunarNova. Circular Economy for Universities.
    </div>
  </div>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface OrderConfirmationEmailParams {
  buyerName: string;
  orderNumber: string;
  totalAmount: number;
  pickupCode?: string;
  deliveryAddress?: string;
  fulfillmentType?: string;
  ordersUrl?: string;
  items: {
    title: string;
    quantity: number;
    unitPrice: number;
  }[];
}

/**
 * Generate branded HTML email for PunarNova Order Confirmation
 */
export function generateOrderConfirmationEmailHtml(params: OrderConfirmationEmailParams): string {
  const buyerName = escapeHtml(params.buyerName || 'Student');
  const orderNumber = escapeHtml(params.orderNumber);
  const pickupCode = params.pickupCode ? escapeHtml(params.pickupCode) : '';
  const deliveryAddress = params.deliveryAddress ? escapeHtml(params.deliveryAddress) : 'Campus Peer Handover Point';
  const fulfillmentLabel =
    params.fulfillmentType === 'campus_handover' || params.fulfillmentType === 'campus_pickup'
      ? 'Campus Peer Handover'
      : 'Campus Scooter Delivery';
  const ordersUrl = params.ordersUrl ? escapeHtml(params.ordersUrl) : 'https://punarnova.vercel.app/orders';

  const itemsRows = params.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; font-size: 13px; color: #1F2937;">
          <strong>${escapeHtml(item.title)}</strong>
          <div style="font-size: 11px; color: #6B7280;">Qty: ${item.quantity}</div>
        </td>
        <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; text-align: right; font-size: 13px; font-weight: 700; color: #166534;">
          ₹${(item.unitPrice * item.quantity).toLocaleString('en-IN')}
        </td>
      </tr>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order Confirmed #${orderNumber} — PunarNova</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FFFBEB; margin: 0; padding: 24px; color: #1F2937; }
    .container { max-width: 560px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E5E7EB; overflow: hidden; box-shadow: 0 4px 12px rgba(22,101,52,0.08); }
    .header { background: #166534; padding: 28px 24px; text-align: center; color: #FFFFFF; }
    .header h1 { margin: 0; font-size: 24px; letter-spacing: -0.5px; }
    .header p { margin: 6px 0 0; font-size: 13px; color: #DCFCE7; }
    .content { padding: 28px 24px; }
    .badge { display: inline-block; background: #DCFCE7; color: #166534; font-size: 11px; font-weight: 800; letter-spacing: 0.5px; padding: 6px 12px; border-radius: 999px; border: 1px solid #A7C4A0; text-transform: uppercase; }
    .otp-box { text-align: center; margin: 20px 0; background: #F5F5EB; padding: 16px; border-radius: 12px; border: 1px dashed #A7C4A0; }
    .otp-code { font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #166534; font-family: monospace; }
    .btn { display: inline-block; background-color: #166534; color: #FFFFFF !important; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 10px; }
    .footer { text-align: center; font-size: 11px; color: #6B7280; padding: 16px 24px; background: #F5F5EB; border-top: 1px solid #E5E7EB; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>PunarNova</h1>
      <p>Reuse More. Waste Less. &mdash; Student Circular Economy</p>
    </div>
    <div class="content">
      <div style="text-align: center; margin-bottom: 16px;">
        <span class="badge">Order Confirmed &bull; Rider Assigned</span>
      </div>
      <h2 style="font-size: 18px; margin: 0 0 8px; color: #1F2937;">Hi ${buyerName}, your order is confirmed!</h2>
      <p style="font-size: 14px; color: #4B5563; line-height: 1.6; margin: 0 0 18px;">
        Great news! Order <strong>#${orderNumber}</strong> has been confirmed and our campus delivery rider is preparing for handover.
      </p>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        ${itemsRows}
        <tr>
          <td style="padding: 12px 0 0; font-size: 14px; font-weight: 800; color: #1F2937;">Total Amount</td>
          <td style="padding: 12px 0 0; text-align: right; font-size: 16px; font-weight: 800; color: #166534;">
            ₹${Number(params.totalAmount || 0).toLocaleString('en-IN')}
          </td>
        </tr>
      </table>

      <div style="background: #F5F5EB; border: 1px solid #E5E7EB; border-radius: 12px; padding: 14px; font-size: 12px; color: #4B5563; line-height: 1.5;">
        <div><strong>Fulfillment:</strong> ${fulfillmentLabel}</div>
        <div style="margin-top: 4px;"><strong>Delivery / Handover Location:</strong> ${deliveryAddress}</div>
      </div>

      ${
        pickupCode
          ? `<div class="otp-box">
              <div style="font-size: 11px; color: #6B7280; text-transform: uppercase; font-weight: 700; margin-bottom: 4px;">Handover OTP Code</div>
              <div class="otp-code">#${pickupCode}</div>
            </div>`
          : ''
      }

      <div style="text-align: center; margin-top: 22px;">
        <a href="${ordersUrl}" class="btn">Track Order Progress</a>
      </div>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} PunarNova. Circular Economy for Universities.
    </div>
  </div>
</body>
</html>
`;
}
