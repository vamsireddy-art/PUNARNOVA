import {
  Institution,
  NotificationItem,
  Order,
  OrderStatus,
  Product,
  ProductCondition,
  ProductExchange,
  ProductReport,
  User,
  VerificationRequest,
  CartItem,
} from '@/types';
import { getSupabaseAdmin } from './supabase-admin';

export function mapDbUserToAppUser(
  row: Record<string, any>,
  institution?: Record<string, any> | null
): User {
  return {
    id: row.id,
    email: row.email,
    mobileNumber: row.mobile_number || '',
    fullName: row.full_name || 'Student',
    avatarUrl: row.avatar_url || undefined,
    role: (row.role as User['role']) || 'student',
    isMobileVerified: Boolean(row.is_mobile_verified),
    isEmailVerified: Boolean(row.is_email_verified),
    verificationStatus: (row.seller_verification_status as User['verificationStatus']) || 'not_verified',
    verifiedLegalName: row.verified_legal_name || undefined,
    institutionId: row.institution_id || undefined,
    institutionName: institution?.name || row.institution_name || 'Campus Community',
    institutionType: (institution?.type as User['institutionType']) || 'University',
    bio: row.bio || undefined,
    salesCount: Number(row.total_sales_count || 0),
    purchasesCount: Number(row.total_purchases_count || 0),
    carbonSavedKg: Number(row.carbon_saved_kg || 0),
    moneySavedInr: Number(row.money_saved_inr || 0),
    policyAcceptedVersion: row.policy_accepted_version || undefined,
    policyAcceptedAt: row.policy_accepted_at || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function mapDbInstitution(row: Record<string, any>): Institution {
  return {
    id: row.id,
    name: row.name,
    type: row.type || 'University',
    code: row.code || row.name?.slice(0, 6).toUpperCase() || 'CAMPUS',
    emailDomain: row.email_domain || undefined,
    city: row.city || 'India',
    state: row.state || 'India',
    country: row.country || 'India',
    isVerified: Boolean(row.is_verified ?? true),
    safeHandoverSpots: [
      {
        id: `spot-${row.id}-lib`,
        name: 'Central Library Foyer',
        landmark: 'Main Academic Block',
        timing: '9:00 AM - 6:00 PM',
        isOfficialCampusPoint: true,
      },
      {
        id: `spot-${row.id}-sac`,
        name: 'Student Activity Center (SAC)',
        landmark: 'Student Union',
        timing: '10:00 AM - 7:00 PM',
        isOfficialCampusPoint: true,
      },
    ],
  };
}

export function mapDbProductToAppProduct(
  row: Record<string, any>,
  images: Record<string, any>[],
  seller?: Record<string, any> | null,
  institution?: Record<string, any> | null,
  category?: Record<string, any> | null
): Product {
  const sortedImages = [...images]
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    .map((img) => img.image_url);

  const orig = Number(row.original_price || 0);
  const sell = Number(row.selling_price || 0);

  return {
    id: row.id,
    sellerId: row.seller_id,
    sellerName: seller?.full_name || 'Verified Student',
    sellerAvatar: seller?.avatar_url || undefined,
    sellerVerificationStatus: (seller?.seller_verification_status as Product['sellerVerificationStatus']) || 'not_verified',
    institutionId: row.institution_id || seller?.institution_id || '',
    institutionName: institution?.name || 'Campus Community',
    categoryId: row.category_id,
    categoryName: category?.name || 'Other Educational Products',
    title: row.title,
    description: row.description || '',
    brand: row.brand || undefined,
    modelNumber: row.model_number || undefined,
    edition: row.edition || undefined,
    author: row.author || undefined,
    isbn: row.isbn || undefined,
    subject: row.subject || undefined,
    semester: row.semester || undefined,
    condition: (row.condition as ProductCondition) || 'Good',
    originalPrice: orig,
    sellingPrice: sell,
    aiEstimatedPrice: row.ai_estimated_price ? Number(row.ai_estimated_price) : undefined,
    suggestedMinPrice: row.min_suggested_price ? Number(row.min_suggested_price) : undefined,
    suggestedMaxPrice: row.max_suggested_price ? Number(row.max_suggested_price) : undefined,
    aiConfidenceScore: row.ai_confidence_score ? Number(row.ai_confidence_score) : undefined,
    isNegotiable: Boolean(row.is_negotiable),
    isExchangeAvailable: Boolean(row.is_exchange_available),
    exchangeWantedNotes: row.exchange_wanted_notes || undefined,
    pickupLocationNotes: row.pickup_location_notes || 'Campus Handover Point',
    deliveryAvailable: Boolean(row.delivery_available),
    status: (row.status as Product['status']) || 'available',
    stock: row.stock !== undefined && row.stock !== null ? Number(row.stock) : 1,
    images: sortedImages,
    viewCount: Number(row.view_count || 0),
    wishlistCount: Number(row.wishlist_count || 0),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export async function fetchAllProductsFromSupabase(includeNonAvailable = false): Promise<Product[]> {
  const sb = getSupabaseAdmin();

  let query = sb
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (!includeNonAvailable) {
    query = query.in('status', ['available', 'reserved', 'sold']);
  }

  const { data: productRows, error: prodErr } = await query;
  if (prodErr) {
    throw new Error(`Failed to load products from Supabase: ${prodErr.message}`);
  }

  if (!productRows || productRows.length === 0) {
    return [];
  }

  const productIds = productRows.map((p) => p.id);
  const [
    { data: imagesRows, error: imgErr },
    { data: usersRows, error: userErr },
    { data: instRows, error: instErr },
    { data: catRows, error: catErr },
  ] = await Promise.all([
    sb.from('product_images').select('*').in('product_id', productIds),
    sb.from('users').select('id, full_name, avatar_url, seller_verification_status, institution_id'),
    sb.from('institutions').select('id, name, type'),
    sb.from('product_categories').select('id, name, slug'),
  ]);

  if (imgErr) throw new Error(`Failed to load product images: ${imgErr.message}`);
  if (userErr) throw new Error(`Failed to load sellers: ${userErr.message}`);
  if (instErr) throw new Error(`Failed to load institutions: ${instErr.message}`);
  if (catErr) throw new Error(`Failed to load categories: ${catErr.message}`);

  const imagesByProd = new Map<string, Record<string, any>[]>();
  for (const img of imagesRows || []) {
    const arr = imagesByProd.get(img.product_id) || [];
    arr.push(img);
    imagesByProd.set(img.product_id, arr);
  }

  const usersById = new Map((usersRows || []).map((u) => [u.id, u]));
  const instById = new Map((instRows || []).map((i) => [i.id, i]));
  const catById = new Map((catRows || []).map((c) => [c.id, c]));

  return productRows.map((p) =>
    mapDbProductToAppProduct(
      p,
      imagesByProd.get(p.id) || [],
      usersById.get(p.seller_id),
      instById.get(p.institution_id),
      catById.get(p.category_id)
    )
  );
}

export async function fetchUserCartFromSupabase(userId: string, productsById: Map<string, Product>): Promise<CartItem[]> {
  const sb = getSupabaseAdmin();
  const { data: cartRow, error: cartErr } = await sb
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (cartErr) throw new Error(`Failed to load cart: ${cartErr.message}`);
  if (!cartRow) return [];

  const { data: items, error: itemsErr } = await sb
    .from('cart_items')
    .select('product_id, quantity')
    .eq('cart_id', cartRow.id);

  if (itemsErr) throw new Error(`Failed to load cart items: ${itemsErr.message}`);

  const result: CartItem[] = [];
  for (const item of items || []) {
    const prod = productsById.get(item.product_id);
    if (prod) {
      result.push({ product: prod, quantity: Number(item.quantity || 1) });
    }
  }
  return result;
}

export async function fetchUserWishlistFromSupabase(userId: string): Promise<string[]> {
  const sb = getSupabaseAdmin();
  const { data: wlRow, error: wlErr } = await sb
    .from('wishlists')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (wlErr) throw new Error(`Failed to load wishlist: ${wlErr.message}`);
  if (!wlRow) return [];

  const { data: items, error: itemsErr } = await sb
    .from('wishlist_items')
    .select('product_id')
    .eq('wishlist_id', wlRow.id);

  if (itemsErr) throw new Error(`Failed to load wishlist items: ${itemsErr.message}`);
  return (items || []).map((i) => i.product_id);
}

export async function fetchOrdersFromSupabase(
  userId: string,
  isAdmin: boolean,
  productsById: Map<string, Product>
): Promise<Order[]> {
  const sb = getSupabaseAdmin();
  let query = sb.from('orders').select('*').order('created_at', { ascending: false });
  if (!isAdmin) {
    query = query.or(`buyer_id.eq.${userId},seller_id.eq.${userId}`);
  }

  const { data: orderRows, error: ordErr } = await query;
  if (ordErr) throw new Error(`Failed to load orders: ${ordErr.message}`);
  if (!orderRows || orderRows.length === 0) return [];

  const orderIds = orderRows.map((o) => o.id);
  const addressIds = orderRows.map((o) => o.address_id).filter(Boolean);

  const [
    { data: itemRows, error: itemErr },
    { data: userRows },
    { data: addrRows },
  ] = await Promise.all([
    sb.from('order_items').select('*').in('order_id', orderIds),
    sb.from('users').select('id, full_name, email'),
    addressIds.length > 0
      ? sb.from('addresses').select('*').in('id', addressIds)
      : Promise.resolve({ data: [] as Record<string, any>[] }),
  ]);

  if (itemErr) throw new Error(`Failed to load order items: ${itemErr.message}`);

  const usersById = new Map((userRows || []).map((u) => [u.id, u]));
  const addrById = new Map((addrRows || []).map((a) => [a.id, a]));
  const itemsByOrder = new Map<string, Record<string, any>[]>();
  for (const it of itemRows || []) {
    const arr = itemsByOrder.get(it.order_id) || [];
    arr.push(it);
    itemsByOrder.set(it.order_id, arr);
  }

  return orderRows.map((o) => {
    const buyer = usersById.get(o.buyer_id);
    const seller = usersById.get(o.seller_id);
    const addr = addrById.get(o.address_id);
    const formattedAddr =
      o.delivery_address ||
      (addr
        ? `${addr.hostel_or_building}, ${addr.room_or_flat}${addr.campus_landmark ? ', ' + addr.campus_landmark : ''}, ${addr.city} (Contact: ${addr.phone_number})`
        : 'Campus Peer Handover Point');

    const rawItems = itemsByOrder.get(o.id) || [];
    const mappedItems = rawItems
      .map((it) => {
        const prod = productsById.get(it.product_id);
        if (!prod) return null;
        return {
          product: prod,
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unit_price || prod.sellingPrice),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return {
      id: o.id,
      orderNumber: o.order_number,
      buyerId: o.buyer_id,
      buyerName: buyer?.full_name || 'Student Buyer',
      buyerEmail: buyer?.email || undefined,
      sellerId: o.seller_id,
      sellerName: seller?.full_name || 'Campus Seller',
      sellerEmail: seller?.email || undefined,
      items: mappedItems,
      subtotal: Number(o.subtotal || 0),
      platformFee: Number(o.platform_fee || 20),
      deliveryFee: Number(o.delivery_fee || 0),
      studentDiscount: Number(o.student_discount || 0),
      totalAmount: Number(o.total_amount || 0),
      paymentMethod: o.payment_method,
      paymentStatus: o.payment_status,
      fulfillmentType: o.fulfillment_type,
      orderStatus: o.order_status as OrderStatus,
      deliveryAddress: formattedAddr,
      handoverSpot: o.handover_spot || 'Campus Peer Handover Point',
      createdAt: o.created_at,
      pickupCode: o.pickup_code || o.order_number?.slice(-6),
    };
  });
}

export async function fetchNotificationsFromSupabase(userId: string): Promise<NotificationItem[]> {
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw new Error(`Failed to load notifications: ${error.message}`);
  return (data || []).map((n) => ({
    id: n.id,
    userId: n.user_id,
    title: n.title,
    message: n.message,
    type: n.type,
    linkUrl: n.link_url || undefined,
    isRead: Boolean(n.is_read),
    createdAt: n.created_at,
  }));
}

export async function fetchExchangesFromSupabase(
  userId: string | null,
  productsById: Map<string, Product>
): Promise<ProductExchange[]> {
  if (!userId) return [];
  const sb = getSupabaseAdmin();
  const { data: rows, error } = await sb
    .from('product_exchanges')
    .select('*')
    .or(`requester_id.eq.${userId},owner_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to load exchanges: ${error.message}`);
  if (!rows || rows.length === 0) return [];

  const { data: userRows } = await sb.from('users').select('id, full_name, institution_id');
  const { data: instRows } = await sb.from('institutions').select('id, name');
  const usersById = new Map((userRows || []).map((u) => [u.id, u]));
  const instById = new Map((instRows || []).map((i) => [i.id, i]));

  return rows
    .map((ex) => {
      const target = productsById.get(ex.target_product_id);
      if (!target) return null;
      const rawNotes = typeof ex.proposal_notes === 'string' ? ex.proposal_notes : '';
      const offeredMatch = rawNotes.match(/^\[Offered:\s*([^\]]+)\]\s*(.*)$/);
      const customOfferedTitle = offeredMatch ? offeredMatch[1].trim() : null;
      const offered =
        ex.offered_product_id && ex.offered_product_id !== ex.target_product_id
          ? productsById.get(ex.offered_product_id)
          : undefined;
      const reqUser = usersById.get(ex.requester_id);
      const ownerUser = usersById.get(ex.owner_id);
      return {
        id: ex.id,
        requesterId: ex.requester_id,
        requesterName: reqUser?.full_name || 'Student',
        requesterCampus: instById.get(reqUser?.institution_id)?.name || target.institutionName,
        offeredProduct: offered || (customOfferedTitle ? { ...target, title: customOfferedTitle } : target),
        targetProduct: target,
        ownerId: ex.owner_id,
        ownerName: ownerUser?.full_name || target.sellerName,
        ownerCampus: instById.get(ownerUser?.institution_id)?.name || target.institutionName,
        status: ex.status,
        notes: ex.proposal_notes || '',
        handoverSpot: ex.exchange_location || undefined,
        createdAt: ex.created_at,
        completedAt: ex.status === 'completed' ? ex.updated_at : undefined,
      } as ProductExchange;
    })
    .filter((x): x is ProductExchange => Boolean(x));
}

export async function fetchVerificationsFromSupabase(
  userId: string,
  isAdmin: boolean
): Promise<VerificationRequest[]> {
  const sb = getSupabaseAdmin();
  let query = sb.from('user_verifications').select('*').order('created_at', { ascending: false });
  if (!isAdmin) {
    query = query.eq('user_id', userId);
  }
  const { data, error } = await query;
  if (error) throw new Error(`Failed to load verifications: ${error.message}`);
  if (!data || data.length === 0) return [];

  const { data: userRows } = await sb.from('users').select('id, full_name, email, institution_id');
  const { data: instRows } = await sb.from('institutions').select('id, name');
  const usersById = new Map((userRows || []).map((u) => [u.id, u]));
  const instById = new Map((instRows || []).map((i) => [i.id, i]));

  return data.map((v) => {
    const u = usersById.get(v.user_id);
    return {
      id: v.id,
      userId: v.user_id,
      userName: u?.full_name || 'Student',
      userEmail: u?.email || '',
      institutionId: u?.institution_id || '',
      institutionName: instById.get(u?.institution_id)?.name || 'Campus Community',
      documentType: v.document_type,
      documentUrl: v.document_url_encrypted || '',
      verifiedLegalName: v.verified_legal_name || u?.full_name || '',
      nameMatchScore: Number(v.name_match_score || 0),
      status: v.status,
      rejectionReason: v.rejection_reason || undefined,
      submittedAt: v.created_at,
      reviewedAt: v.reviewed_at || undefined,
    };
  });
}

export async function fetchReportsFromSupabase(isAdmin: boolean): Promise<ProductReport[]> {
  if (!isAdmin) return [];
  const sb = getSupabaseAdmin();
  const { data, error } = await sb
    .from('product_reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to load reports: ${error.message}`);
  if (!data || data.length === 0) return [];

  const { data: prodRows } = await sb.from('products').select('id, title');
  const { data: userRows } = await sb.from('users').select('id, full_name');
  const prodById = new Map((prodRows || []).map((p) => [p.id, p.title]));
  const userById = new Map((userRows || []).map((u) => [u.id, u.full_name]));

  return data.map((r) => ({
    id: r.id,
    productId: r.product_id,
    productTitle: prodById.get(r.product_id) || 'Listing',
    reporterId: r.reporter_id,
    reporterName: userById.get(r.reporter_id) || 'Student',
    reason: r.reason as ProductReport['reason'],
    description: r.details || '',
    status: (r.status === 'action_taken' ? 'resolved' : r.status) as ProductReport['status'],
    createdAt: r.created_at,
  }));
}
