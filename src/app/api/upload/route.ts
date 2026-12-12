import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to upload files.' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const bucketType = formData.get('bucket') === 'verification' ? 'verification-documents' : 'product-images';

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'No file provided.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { success: false, error: 'Only JPEG, PNG, and WebP images are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Image size must be 5 MB or less.' },
        { status: 400 }
      );
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const objectPath = `${session.userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const sb = getSupabaseAdmin();
    const { error: uploadErr } = await sb.storage
      .from(bucketType)
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { success: false, error: `Supabase Storage upload failed: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    if (bucketType === 'product-images') {
      const { data: pub } = sb.storage.from(bucketType).getPublicUrl(objectPath);
      return NextResponse.json({
        success: true,
        url: pub.publicUrl,
        path: objectPath,
        bucket: bucketType,
      });
    }

    // Verification documents remain private — return storage path only
    return NextResponse.json({
      success: true,
      url: `private://${bucketType}/${objectPath}`,
      path: objectPath,
      bucket: bucketType,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Upload failed.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
