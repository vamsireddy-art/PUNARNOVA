import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/session';
import {
  createDbProduct,
  findDbUserById,
  listDbProducts,
  updateDbProductStatus,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const institution = searchParams.get('institution');
  const query = searchParams.get('q');
  const includeSold = searchParams.get('includeSold') === '1';

  let results = await listDbProducts();

  if (!includeSold) {
    results = results.filter((p) => p.status === 'available');
  }

  if (category) {
    results = results.filter((p) => p.categoryName.toLowerCase() === category.toLowerCase());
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
}

export async function POST(request: Request) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
    }

    const user = await findDbUserById(session.userId);
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 401 });
    }
    if (user.verificationStatus !== 'verified' && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Student ID verification is required before publishing.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const product = await createDbProduct({
      sellerId: user.id,
      sellerName: user.fullName,
      sellerAvatar: user.avatarUrl,
      sellerVerificationStatus: user.verificationStatus,
      institutionId: body.institutionId || user.institutionId || 'inst-aditya',
      institutionName: body.institutionName || user.institutionName || 'Aditya University (Surampalem)',
      categoryId: body.categoryId || 'cat-12',
      categoryName: body.categoryName || 'Other Educational Products',
      title: String(body.title || '').trim(),
      description: String(body.description || '').trim(),
      brand: body.brand,
      modelNumber: body.modelNumber,
      edition: body.edition,
      author: body.author,
      isbn: body.isbn,
      subject: body.subject,
      semester: body.semester,
      condition: body.condition || 'Good',
      originalPrice: Number(body.originalPrice),
      sellingPrice: Number(body.sellingPrice),
      aiEstimatedPrice: body.aiEstimatedPrice,
      suggestedMinPrice: body.suggestedMinPrice,
      suggestedMaxPrice: body.suggestedMaxPrice,
      aiConfidenceScore: body.aiConfidenceScore,
      dealScore: body.dealScore,
      images: Array.isArray(body.images) ? body.images : [],
      isNegotiable: body.isNegotiable ?? true,
      isExchangeAvailable: Boolean(body.isExchangeAvailable),
      exchangeWantedNotes: body.exchangeWantedNotes,
      pickupSpotId: body.pickupSpotId,
      pickupLocationNotes: body.pickupLocationNotes,
      deliveryAvailable: Boolean(body.deliveryAvailable),
      status: 'available',
      stock: Math.max(1, Number(body.stock) || 1),
      distanceKm: body.distanceKm ?? 0.5,
    });

    return NextResponse.json({
      success: true,
      message: 'Product listed successfully with verified seller status',
      product,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = getServerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const productId = typeof body.productId === 'string' ? body.productId : '';
    const status = body.status;

    if (!productId || !status) {
      return NextResponse.json({ success: false, error: 'productId and status required' }, { status: 400 });
    }

    const products = await listDbProducts();
    const target = products.find((p) => p.id === productId);
    if (!target) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    if (session.role !== 'admin' && session.role !== 'moderator' && target.sellerId !== session.userId) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const updated = await updateDbProductStatus(productId, status);
    return NextResponse.json({ success: true, product: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
