import { NextResponse } from 'next/server';
import { verifyResetToken, markResetTokenUsed } from '@/lib/resetToken';
import { saveResetPassword } from '@/lib/passwordResetStore';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    const action = body.action === 'verify' ? 'verify' : 'reset';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword.trim() : '';

    const verification = verifyResetToken(token);
    if (!verification.valid || !verification.email) {
      return NextResponse.json(
        { success: false, error: verification.error || 'Invalid or expired password reset link.' },
        { status: 400 }
      );
    }

    // Token check only (used when the reset-password page loads)
    if (action === 'verify') {
      return NextResponse.json({
        success: true,
        email: verification.email,
      });
    }

    // Actual password reset validation
    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: 'New password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    if (verification.jti) {
      markResetTokenUsed(verification.jti);
    }

    await saveResetPassword(verification.email, newPassword);

    // Sync new password directly to Supabase Auth (single source of truth across all devices)
    const { getSupabaseAdmin } = await import('@/lib/supabase-admin');
    const sb = getSupabaseAdmin();
    const normalizedEmail = verification.email.trim().toLowerCase();

    const { data: dbUser, error: dbErr } = await sb
      .from('users')
      .select('id, full_name')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (dbErr) {
      return NextResponse.json(
        { success: false, error: `Failed to look up user profile: ${dbErr.message}` },
        { status: 500 }
      );
    }

    if (!dbUser) {
      return NextResponse.json(
        { success: false, error: 'No registered account found for this email address.' },
        { status: 404 }
      );
    }

    const { data: authLookup } = await sb.auth.admin.getUserById(dbUser.id);
    if (authLookup?.user) {
      const { error: updErr } = await sb.auth.admin.updateUserById(dbUser.id, {
        password: newPassword,
      });
      if (updErr) {
        return NextResponse.json(
          { success: false, error: `Failed to update cloud password: ${updErr.message}` },
          { status: 500 }
        );
      }
    } else {
      const { error: createErr } = await sb.auth.admin.createUser({
        id: dbUser.id,
        email: normalizedEmail,
        password: newPassword,
        email_confirm: true,
        user_metadata: { full_name: dbUser.full_name },
      });
      if (createErr) {
        return NextResponse.json(
          { success: false, error: `Failed to initialize cloud password: ${createErr.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      email: verification.email,
      message: 'Password verified and updated successfully.',
    });
  } catch (error: any) {
    console.error('[API /api/auth/reset-password Error]', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error while resetting password.' },
      { status: 500 }
    );
  }
}
