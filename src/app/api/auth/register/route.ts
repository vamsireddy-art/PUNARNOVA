import { NextResponse } from 'next/server';
import { registerDbUser } from '@/lib/db';
import { attachSessionCookie } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password.trim() : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber.trim() : '';

    if (!email || !fullName || password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Valid name, email, and 8+ character password are required.' },
        { status: 400 }
      );
    }

    const result = await registerDbUser({
      email,
      password,
      fullName,
      mobileNumber,
      institutionId: typeof body.institutionId === 'string' ? body.institutionId : undefined,
      institutionName: typeof body.institutionName === 'string' ? body.institutionName : undefined,
      institutionType: body.institutionType,
      policyAcceptedVersion: typeof body.policyAcceptedVersion === 'string' ? body.policyAcceptedVersion : undefined,
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { success: false, error: result.error || 'Registration failed.' },
        { status: 409 }
      );
    }

    const response = NextResponse.json({ success: true, user: result.user });
    attachSessionCookie(response, {
      userId: result.user.id,
      email: result.user.email,
      role: result.user.role,
    });
    return response;
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Registration error.' },
      { status: 500 }
    );
  }
}
