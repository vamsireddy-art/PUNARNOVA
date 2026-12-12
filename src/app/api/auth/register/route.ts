import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { setSessionCookie } from '@/lib/session';
import { mapDbUserToAppUser } from '@/lib/db';

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const mobileNumber = typeof body.mobileNumber === 'string' ? body.mobileNumber.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const institutionName = typeof body.institutionName === 'string' ? body.institutionName.trim() : '';
    const institutionType = typeof body.institutionType === 'string' ? body.institutionType.trim() : 'University';
    const isCustomInstitution = Boolean(body.isCustomInstitution);
    const acceptTerms = Boolean(body.acceptTerms);
    const policyAcceptedVersion = typeof body.policyAcceptedVersion === 'string' ? body.policyAcceptedVersion : '2026-12-v1';

    if (!acceptTerms) {
      return NextResponse.json(
        { success: false, error: 'You must accept the Terms of Service and Privacy Policy.' },
        { status: 400 }
      );
    }

    if (!fullName || !email || !EMAIL_REGEX.test(email) || !mobileNumber || password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Valid full name, email, mobile number, and 8+ character password are required.' },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();

    // 1. Check if email or mobile already exists in public.users
    const { data: existingProfile } = await sb
      .from('users')
      .select('id, email')
      .eq('email', email)
      .maybeSingle();

    if (existingProfile) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    // 2. Resolve or create institution in public.institutions
    let institutionRow: Record<string, any> | null = null;
    if (institutionName) {
      const { data: foundInst } = await sb
        .from('institutions')
        .select('*')
        .ilike('name', institutionName)
        .maybeSingle();

      if (foundInst) {
        institutionRow = foundInst;
      } else if (isCustomInstitution || institutionName) {
        const { data: createdInst, error: instErr } = await sb
          .from('institutions')
          .insert({
            name: institutionName,
            type: ['School', 'College', 'University'].includes(institutionType) ? institutionType : 'University',
            city: 'Campus City',
            state: 'India',
            is_verified: false,
          })
          .select('*')
          .single();

        if (instErr) {
          return NextResponse.json(
            { success: false, error: `Failed to register institution: ${instErr.message}` },
            { status: 500 }
          );
        }
        institutionRow = createdInst;
      }
    }

    // 3. Create user in Supabase Auth (authoritative Auth UUID)
    const { data: authData, error: authErr } = await sb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        mobile_number: mobileNumber,
        institution_name: institutionRow?.name || institutionName,
      },
    });

    if (authErr || !authData.user) {
      return NextResponse.json(
        { success: false, error: authErr?.message || 'Failed to create authentication account.' },
        { status: 400 }
      );
    }

    const authUserId = authData.user.id;

    // 4. Insert persistent profile row in public.users tied to Supabase Auth UUID
    const { data: insertedUser, error: userErr } = await sb
      .from('users')
      .insert({
        id: authUserId,
        email,
        mobile_number: mobileNumber,
        full_name: fullName,
        institution_id: institutionRow?.id || null,
        role: 'student',
        is_mobile_verified: true,
        is_email_verified: true,
        seller_verification_status: 'not_verified',
      })
      .select('*')
      .single();

    if (userErr || !insertedUser) {
      // Roll back auth user to prevent orphaned auth record
      await sb.auth.admin.deleteUser(authUserId).catch(() => {});
      return NextResponse.json(
        { success: false, error: `Failed to create user profile: ${userErr?.message || 'Unknown error'}` },
        { status: 500 }
      );
    }

    const appUser = mapDbUserToAppUser(
      {
        ...insertedUser,
        policy_accepted_version: policyAcceptedVersion,
        policy_accepted_at: new Date().toISOString(),
      },
      institutionRow
    );

    const response = NextResponse.json({ success: true, user: appUser }, { status: 201 });
    setSessionCookie(response, {
      userId: appUser.id,
      email: appUser.email,
      role: appUser.role,
    });
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Registration failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
