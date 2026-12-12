import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { setSessionCookie } from '@/lib/session';
import { mapDbUserToAppUser } from '@/lib/db';
import { verifyResetPassword } from '@/lib/passwordResetStore';

function getAnonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anon) {
    throw new Error('Supabase URL and Anon Key are required.');
  }
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Email/name and password are required.' },
        { status: 400 }
      );
    }

    const sbAdmin = getSupabaseAdmin();
    const sbAnon = getAnonClient();

    // Resolve email from identifier (supports email or full_name lookup in public.users)
    let targetEmail = identifier.toLowerCase();
    let existingProfile: Record<string, any> | null = null;

    if (identifier.includes('@')) {
      const { data } = await sbAdmin
        .from('users')
        .select('*')
        .eq('email', targetEmail)
        .maybeSingle();
      existingProfile = data;
    } else {
      const { data } = await sbAdmin
        .from('users')
        .select('*')
        .ilike('full_name', identifier)
        .maybeSingle();
      if (data) {
        existingProfile = data;
        targetEmail = data.email.toLowerCase();
      }
    }

    // 1. Try standard Supabase Auth signInWithPassword (single source of truth across all devices)
    const { data: signInData, error: signInErr } = await sbAnon.auth.signInWithPassword({
      email: targetEmail,
      password,
    });

    let authenticatedUserId: string | null = signInData?.user?.id || null;

    // 2. One-time migration ONLY if user exists in public.users but has NO Supabase Auth record yet
    if ((signInErr || !authenticatedUserId) && existingProfile) {
      const { data: authCheck } = await sbAdmin.auth.admin.getUserById(existingProfile.id);

      if (!authCheck?.user) {
        const isInitialAdminSeed =
          targetEmail === 'admin@punarnova.in' && password === 'Admin@PunarNova2026';
        const isServerResetPassword =
          !isInitialAdminSeed && (await verifyResetPassword(targetEmail, password));

        if (isInitialAdminSeed || isServerResetPassword) {
          const { data: createdAuth, error: createErr } = await sbAdmin.auth.admin.createUser({
            id: existingProfile.id,
            email: targetEmail,
            password,
            email_confirm: true,
            user_metadata: { full_name: existingProfile.full_name },
          });
          if (!createErr && createdAuth.user) {
            authenticatedUserId = createdAuth.user.id;
          }
        } else {
          return NextResponse.json(
            {
              success: false,
              error:
                'This account needs a one-time cloud password setup. Please click "Forgot Password?" below to set your password for all devices.',
            },
            { status: 401 }
          );
        }
      }
    }

    if (!authenticatedUserId) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    // 3. Load authoritative profile from public.users
    let profile = existingProfile;
    if (!profile) {
      const { data, error: profErr } = await sbAdmin
        .from('users')
        .select('*')
        .eq('id', authenticatedUserId)
        .maybeSingle();

      if (profErr) {
        return NextResponse.json(
          { success: false, error: `Failed to fetch user profile: ${profErr.message}` },
          { status: 500 }
        );
      }
      profile = data;
    }

    if (!profile) {
      return NextResponse.json(
        { success: false, error: 'User profile not found in database.' },
        { status: 404 }
      );
    }

    let institutionRow: Record<string, any> | null = null;
    if (profile.institution_id) {
      const { data: inst } = await sbAdmin
        .from('institutions')
        .select('*')
        .eq('id', profile.institution_id)
        .maybeSingle();
      institutionRow = inst;
    }

    const appUser = mapDbUserToAppUser(profile, institutionRow);
    const response = NextResponse.json({ success: true, user: appUser });
    setSessionCookie(response, {
      userId: appUser.id,
      email: appUser.email,
      role: appUser.role,
    });
    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Login failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
