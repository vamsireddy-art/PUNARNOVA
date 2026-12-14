import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractStoragePath(imageUrl: string, bucketName: string): string | null {
  const marker = `/storage/v1/object/public/${bucketName}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(imageUrl.slice(idx + marker.length).split('?')[0]);
}

export async function DELETE(
  _request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    // 1. Verify authenticated user
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to delete a listing.' },
        { status: 401 }
      );
    }

    // 2. Validate product ID
    const productId = context.params.id?.trim();
    if (!productId || !UUID_REGEX.test(productId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid product ID.' },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();

    // 3. Fetch product & verify ownership
    const { data: product, error: fetchErr } = await sb
      .from('products')
      .select('id, seller_id, title, status')
      .eq('id', productId)
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json(
        { success: false, error: `Database lookup failed: ${fetchErr.message}` },
        { status: 500 }
      );
    }

    if (!product) {
      return NextResponse.json(
        { success: false, error: 'Product not found.' },
        { status: 404 }
      );
    }

    if (product.seller_id !== session.userId && session.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: you can only delete your own listings.' },
        { status: 403 }
      );
    }

    // 4. Preserve financial/order history if product is part of any order
    const { count: orderCount, error: ordCheckErr } = await sb
      .from('order_items')
      .select('id', { count: 'exact', head: true })
      .eq('product_id', productId);

    if (ordCheckErr) {
      return NextResponse.json(
        { success: false, error: `Failed to verify order references: ${ordCheckErr.message}` },
        { status: 500 }
      );
    }

    if ((orderCount || 0) > 0) {
      if (session.role === 'admin') {
        const { error: archiveErr } = await sb
          .from('products')
          .update({ status: 'archived' })
          .eq('id', productId);

        if (archiveErr) {
          return NextResponse.json(
            { success: false, error: `Failed to archive listing: ${archiveErr.message}` },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          archived: true,
          deletedId: productId,
          message: 'Listing archived (linked order history preserved).',
        });
      }

      return NextResponse.json(
        {
          success: false,
          error:
            'This listing is linked to an existing order and cannot be permanently deleted for financial audit integrity.',
        },
        { status: 409 }
      );
    }

    // 5. Fetch & remove associated Supabase Storage images
    const { data: imageRows } = await sb
      .from('product_images')
      .select('id, image_url')
      .eq('product_id', productId);

    const storagePaths = (imageRows || [])
      .map((img) => extractStoragePath(img.image_url, 'product-images'))
      .filter((p): p is string => Boolean(p));

    if (storagePaths.length > 0) {
      await sb.storage.from('product-images').remove(storagePaths).catch((err) => {
        console.warn('[Storage Cleanup Warning]', err);
      });
    }

    // 6. Delete image rows
    const { error: imgDelErr } = await sb
      .from('product_images')
      .delete()
      .eq('product_id', productId);

    if (imgDelErr) {
      return NextResponse.json(
        { success: false, error: `Failed to delete product images: ${imgDelErr.message}` },
        { status: 500 }
      );
    }

    // 7. Execute actual database DELETE on products
    const { data: deletedRows, error: delErr } = await sb
      .from('products')
      .delete()
      .eq('id', productId)
      .select('id');

    if (delErr) {
      return NextResponse.json(
        { success: false, error: `Failed to delete product: ${delErr.message}` },
        { status: 500 }
      );
    }

    if (!deletedRows || deletedRows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Product delete did not remove any database row.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      deletedId: productId,
      message: 'Product permanently deleted from database.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete product.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }

    const productId = context.params.id?.trim();
    if (!productId || !UUID_REGEX.test(productId)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    const { data: product } = await sb
      .from('products')
      .select('id, seller_id')
      .eq('id', productId)
      .maybeSingle();

    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found.' }, { status: 404 });
    }

    if (product.seller_id !== session.userId && session.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden.' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const allowedUpdates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (typeof body.title === 'string' && body.title.trim()) allowedUpdates.title = body.title.trim();
    if (typeof body.description === 'string' && body.description.trim()) allowedUpdates.description = body.description.trim();
    if (body.sellingPrice !== undefined && Number(body.sellingPrice) > 0) allowedUpdates.selling_price = Number(body.sellingPrice);
    if (typeof body.status === 'string' && ['available', 'reserved', 'sold', 'archived'].includes(body.status)) {
      allowedUpdates.status = body.status;
    }

    const { data: updated, error } = await sb
      .from('products')
      .update(allowedUpdates)
      .eq('id', productId)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, product: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update product.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
