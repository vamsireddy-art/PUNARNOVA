import { NextResponse } from 'next/server';
import { authenticateDbUser, updateDbPassword } from '@/lib/db';
import { attachSessionCookie } from '@/lib/session';
import { verifyResetPassword } from '@/lib/passwordResetStore';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Email/username and password are required.' },
        { status: 400 }
      );
    }

    let user = await authenticateDbUser(identifier, password);

    // Sync cross-device password resets stored in passwordResetStore
    if (!user && identifier.includes('@')) {
      const resetValid = await verifyResetPassword(identifier, password);
      if (resetValid) {
        await updateDbPassword(identifier, password);
        user = await authenticateDbUser(identifier, password);
      }
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Invalid username/email or password.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ success: true, user });
    attachSessionCookie(response, {
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Sign-in failed.' },
      { status: 500 }
    );
  }
}
