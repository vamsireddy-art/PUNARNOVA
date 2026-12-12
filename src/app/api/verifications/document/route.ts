import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Admin privileges required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawPath = searchParams.get('path')?.trim() || '';
    if (!rawPath) {
      return NextResponse.json(
        { success: false, error: 'Document path is required.' },
        { status: 400 }
      );
    }

    const prefix = 'private://verification-documents/';
    const objectPath = rawPath.startsWith(prefix) ? rawPath.slice(prefix.length) : rawPath;

    const sb = getSupabaseAdmin();
    const { data, error } = await sb.storage
      .from('verification-documents')
      .createSignedUrl(objectPath, 120);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { success: false, error: error?.message || 'Unable to generate signed preview URL.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, url: data.signedUrl });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load document preview.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
