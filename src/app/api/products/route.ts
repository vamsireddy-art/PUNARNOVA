import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { fetchAllProductsFromSupabase, mapDbProductToAppProduct } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const institution = searchParams.get('institution');
    const query = searchParams.get('q');

    let results = await fetchAllProductsFromSupabase(false);

    if (category) {
      results = results.filter(
        (p) => p.categoryName.toLowerCase() === category.toLowerCase()
      );
    }

    if (institution) {
      results = results.filter(
        (p) =>
          p.institutionId === institution ||
          p.institutionName.toLowerCase().includes(institution.toLowerCase())
      );
    }

    if (query) {
      const q = query.toLowerCase();
      results = results.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.author?.toLowerCase().includes(q) ||
          p.isbn?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({
      success: true,
      count: results.length,
      products: results,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch products.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to create a listing.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const categoryName = typeof body.categoryName === 'string' ? body.categoryName.trim() : '';
    const condition = typeof body.condition === 'string' ? body.condition.trim() : 'Good';
    const originalPrice = Number(body.originalPrice || 0);
    const sellingPrice = Number(body.sellingPrice || 0);
    const images: string[] = Array.isArray(body.images)
      ? body.images.filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
      : [];

    if (!title || !description || sellingPrice <= 0) {
      return NextResponse.json(
        { success: false, error: 'Title, description, and a positive selling price are required.' },
        { status: 400 }
      );
    }

    const sb = getSupabaseAdmin();

    // Verify seller profile
    const { data: sellerRow, error: sellerErr } = await sb
      .from('users')
      .select('*')
      .eq('id', session.userId)
      .single();

    if (sellerErr || !sellerRow) {
      return NextResponse.json(
        { success: false, error: 'Authenticated seller profile not found.' },
        { status: 404 }
      );
    }

    // Resolve category_id
    let categoryRow: Record<string, any> | null = null;
    if (categoryName) {
      const { data: cat } = await sb
        .from('product_categories')
        .select('*')
        .ilike('name', categoryName)
        .maybeSingle();
      categoryRow = cat;
    }
    if (!categoryRow) {
      const { data: fallbackCat } = await sb
        .from('product_categories')
        .select('*')
        .limit(1)
        .single();
      categoryRow = fallbackCat;
    }

    if (!categoryRow) {
      return NextResponse.json(
        { success: false, error: 'No product category found in database.' },
        { status: 400 }
      );
    }

    // Resolve institution_id
    let institutionId = body.institutionId || sellerRow.institution_id || null;
    if (!institutionId && body.institutionName) {
      const { data: inst } = await sb
        .from('institutions')
        .select('id')
        .ilike('name', body.institutionName)
        .maybeSingle();
      institutionId = inst?.id || null;
    }

    const insertPayload = {
      seller_id: sellerRow.id,
      institution_id: institutionId,
      category_id: categoryRow.id,
      title,
      description,
      brand: body.brand || null,
      model_number: body.modelNumber || null,
      edition: body.edition || null,
      author: body.author || null,
      isbn: body.isbn || null,
      subject: body.subject || null,
      department: body.department || null,
      semester: body.semester || null,
      publisher: body.publisher || null,
      condition,
      original_price: originalPrice > 0 ? originalPrice : sellingPrice,
      selling_price: sellingPrice,
      ai_estimated_price: body.aiEstimatedPrice ? Number(body.aiEstimatedPrice) : null,
      min_suggested_price: body.minSuggestedPrice ? Number(body.minSuggestedPrice) : null,
      max_suggested_price: body.maxSuggestedPrice ? Number(body.maxSuggestedPrice) : null,
      ai_confidence_score: body.aiConfidenceScore ? Number(body.aiConfidenceScore) : null,
      is_negotiable: Boolean(body.isNegotiable),
      is_exchange_available: Boolean(body.isExchangeAvailable),
      pickup_location_notes: body.pickupLocationNotes || 'Campus Peer Handover Point',
      delivery_available: Boolean(body.deliveryAvailable),
      stock: Math.max(1, Math.min(20, Math.floor(Number(body.stock) || 1))),
      status: 'available',
    };

    const { data: createdProduct, error: prodErr } = await sb
      .from('products')
      .insert(insertPayload)
      .select('*')
      .single();

    if (prodErr || !createdProduct) {
      return NextResponse.json(
        { success: false, error: `Failed to insert product: ${prodErr?.message || 'Unknown error'}` },
        { status: 500 }
      );
    }

    const insertedImages: Record<string, any>[] = [];
    if (images.length > 0) {
      const imageRows = images.map((url, idx) => ({
        product_id: createdProduct.id,
        image_url: url,
        image_type: idx === 0 ? 'front_view' : 'general',
        is_primary: idx === 0,
        display_order: idx,
      }));
      const { data: savedImgs, error: imgErr } = await sb
        .from('product_images')
        .insert(imageRows)
        .select('*');

      if (imgErr) {
        // Clean up product if image persistence failed to prevent partial state
        await sb.from('products').delete().eq('id', createdProduct.id);
        return NextResponse.json(
          { success: false, error: `Failed to save product images: ${imgErr.message}` },
          { status: 500 }
        );
      }
      insertedImages.push(...(savedImgs || []));
    }

    let instRow: Record<string, any> | null = null;
    if (institutionId) {
      const { data: inst } = await sb
        .from('institutions')
        .select('id, name, type')
        .eq('id', institutionId)
        .maybeSingle();
      instRow = inst;
    }

    const appProduct = mapDbProductToAppProduct(
      createdProduct,
      insertedImages,
      sellerRow,
      instRow,
      categoryRow
    );

    return NextResponse.json(
      { success: true, product: appProduct },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create product.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
