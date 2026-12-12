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
<<<<<<< HEAD
import {
  MOCK_CATEGORIES,
  MOCK_EXCHANGES,
  MOCK_INSTITUTIONS,
  MOCK_NOTIFICATIONS,
  MOCK_ORDERS,
  MOCK_PRODUCT_REPORTS,
  MOCK_PRODUCTS,
  MOCK_USERS,
  MOCK_VERIFICATIONS,
} from './mock-data';
import { DEFAULT_ADMIN, SEED_TEST_ACCOUNTS } from './auth';
import { hashPasswordSalted, verifyPasswordHash } from './session';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from './supabase-admin';
import { saveResetPassword, verifyResetPassword } from './passwordResetStore';

export interface DbAccountRecord {
  user: User;
  passwordHash: string;
}

export interface LocalDatabaseState {
  accounts: DbAccountRecord[];
  institutions: Institution[];
  products: Product[];
  orders: Order[];
  verifications: VerificationRequest[];
  exchanges: ProductExchange[];
  productReports: ProductReport[];
  notifications: NotificationItem[];
  wishlists: Record<string, string[]>;
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  usedResetTokens: string[];
}

declare global {
  // eslint-disable-next-line no-var
  var __punarnovaDbState: LocalDatabaseState | undefined;
  // eslint-disable-next-line no-var
  var __punarnovaSupabaseSeedPromise: Promise<void> | undefined;
  // eslint-disable-next-line no-var
  var __punarnovaLastHydrateMs: number | undefined;
}

const KNOWN_UUID_MAP: Record<string, string> = {
  'inst-aditya': '11111111-1111-4111-8111-111111111101',
  'inst-1': '11111111-1111-4111-8111-111111111102',
  'inst-3': '11111111-1111-4111-8111-111111111103',
  'user-admin': '22222222-2222-4222-8222-222222222200',
  'user-1': '22222222-2222-4222-8222-222222222201',
  'user-2': '22222222-2222-4222-8222-222222222202',
  'user-3': '22222222-2222-4222-8222-222222222203',
  'user-4': '22222222-2222-4222-8222-222222222204',
  'cat-3': '44444444-4444-4444-8444-444444444403',
  'cat-6': '44444444-4444-4444-8444-444444444406',
  'cat-9': '44444444-4444-4444-8444-444444444409',
  'prod-1': '55555555-5555-4555-8555-555555555501',
  'prod-4': '55555555-5555-4555-8555-555555555504',
  'prod-7': '55555555-5555-4555-8555-555555555507',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function toUuid(rawId: string): string {
  if (!rawId) return randomUUID();
  if (UUID_REGEX.test(rawId)) return rawId.toLowerCase();
  if (KNOWN_UUID_MAP[rawId]) return KNOWN_UUID_MAP[rawId];
  const hex = createHash('sha256').update(rawId).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function sbCheck(res: { error: { message: string } | null }, label: string) {
  if (res.error) {
    throw new Error(`[Supabase ${label}] ${res.error.message}`);
  }
}

function getDbFilePath(): string {
  try {
    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
      return path.join(os.tmpdir(), 'punarnova-db.json');
    }
  } catch {
    // ignore
  }
  return path.join(process.cwd(), 'data', 'punarnova-db.json');
}

function createInitialDbState(): LocalDatabaseState {
  return {
    accounts: [],
    institutions: [...MOCK_INSTITUTIONS],
    products: [],
    orders: [],
    verifications: [],
    exchanges: [],
    productReports: [],
    notifications: [],
    wishlists: {},
    conversations: [],
    messages: {},
    usedResetTokens: [],
  };
}

function readLocalDb(): LocalDatabaseState {
  const filePath = getDbFilePath();
  if (globalThis.__punarnovaDbState) {
    return globalThis.__punarnovaDbState;
  }

  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      const base = createInitialDbState();

      const existingAccounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];

      const state: LocalDatabaseState = {
        accounts: existingAccounts,
        institutions:
          Array.isArray(parsed.institutions) && parsed.institutions.length > 0
            ? parsed.institutions
            : base.institutions,
        products: Array.isArray(parsed.products) ? parsed.products : base.products,
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        verifications: Array.isArray(parsed.verifications) ? parsed.verifications : base.verifications,
        exchanges: Array.isArray(parsed.exchanges) ? parsed.exchanges : base.exchanges,
        productReports: Array.isArray(parsed.productReports) ? parsed.productReports : base.productReports,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
        wishlists: parsed.wishlists && typeof parsed.wishlists === 'object' ? parsed.wishlists : {},
        conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
        messages: parsed.messages && typeof parsed.messages === 'object' ? parsed.messages : {},
        usedResetTokens: Array.isArray(parsed.usedResetTokens) ? parsed.usedResetTokens : [],
      };
      globalThis.__punarnovaDbState = state;
      return state;
    }
  } catch (err) {
    console.warn('[DB] Failed reading local DB file, initializing fresh state:', err);
  }

  const initial = createInitialDbState();
  writeLocalDb(initial);
  return initial;
}

function writeLocalDb(state: LocalDatabaseState): void {
  globalThis.__punarnovaDbState = state;
  const filePath = getDbFilePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[DB] Could not persist local DB file:', err);
  }
}

async function ensureSupabaseSeeded(): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;

  if (!globalThis.__punarnovaSupabaseSeedPromise) {
    globalThis.__punarnovaSupabaseSeedPromise = (async () => {
      try {
        const db = readLocalDb();

        // 1. Seed Institutions
        const instRows = db.institutions.map((i) => ({
          id: toUuid(i.id),
          name: i.name,
          type: i.type,
          code: i.code || `INST-${toUuid(i.id).slice(0, 6)}`,
          email_domain: i.emailDomain || null,
          city: i.city || 'Campus City',
          state: i.state || 'India',
          country: i.country || 'India',
          is_verified: i.isVerified,
        }));
        sbCheck(await admin.from('institutions').upsert(instRows, { onConflict: 'id' }), 'institutions upsert');

        // 2. Seed Categories
        const catRows = MOCK_CATEGORIES.map((c, idx) => ({
          id: toUuid(c.id),
          name: c.name,
          slug: c.slug,
          description: c.description,
          icon: c.iconName,
          sort_order: idx + 1,
        }));
        sbCheck(await admin.from('product_categories').upsert(catRows, { onConflict: 'id' }), 'categories upsert');

        // 3. Seed Users
        const userRows = db.accounts.map((acc) => ({
          id: toUuid(acc.user.id),
          email: acc.user.email.toLowerCase(),
          mobile_number: acc.user.mobileNumber || `mob-${toUuid(acc.user.id).slice(0, 8)}`,
          full_name: acc.user.fullName,
          avatar_url: acc.user.avatarUrl || null,
          institution_id: acc.user.institutionId ? toUuid(acc.user.institutionId) : null,
          role: acc.user.role,
          is_mobile_verified: acc.user.isMobileVerified,
          is_email_verified: acc.user.isEmailVerified,
          seller_verification_status: acc.user.verificationStatus,
          bio: acc.user.bio || null,
          total_sales_count: acc.user.salesCount || 0,
          total_purchases_count: acc.user.purchasesCount || 0,
          carbon_saved_kg: acc.user.carbonSavedKg || 0,
          money_saved_inr: acc.user.moneySavedInr || 0,
        }));
        sbCheck(await admin.from('users').upsert(userRows, { onConflict: 'id' }), 'users upsert');
      } catch (err) {
        console.warn('[Supabase Seed Warning]', err instanceof Error ? err.message : err);
        globalThis.__punarnovaSupabaseSeedPromise = undefined;
      }
    })();
  }

  await globalThis.__punarnovaSupabaseSeedPromise;
}

async function syncToSupabase(
  task: (supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>) => Promise<void>
): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
  await task(admin);
}

async function upsertProductInSupabase(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  p: Product
): Promise<void> {
  const prodUuid = toUuid(p.id);
  const cat = MOCK_CATEGORIES.find((c) => c.name.toLowerCase() === p.categoryName.toLowerCase());
  const categoryUuid = toUuid(cat?.id || p.categoryId || 'cat-12');

  sbCheck(
    await admin.from('products').upsert(
      {
        id: prodUuid,
        seller_id: toUuid(p.sellerId),
        institution_id: p.institutionId ? toUuid(p.institutionId) : null,
        category_id: categoryUuid,
        title: p.title,
        description: p.description || p.title,
        brand: p.brand || null,
        model_number: p.modelNumber || null,
        edition: p.edition || null,
        author: p.author || null,
        isbn: p.isbn || null,
        subject: p.subject || null,
        condition: p.condition,
        original_price: p.originalPrice,
        selling_price: p.sellingPrice,
        ai_estimated_price: p.aiEstimatedPrice ?? null,
        min_suggested_price: p.suggestedMinPrice ?? null,
        max_suggested_price: p.suggestedMaxPrice ?? null,
        ai_confidence_score: p.aiConfidenceScore ?? null,
        is_negotiable: p.isNegotiable,
        is_exchange_available: p.isExchangeAvailable,
        pickup_location_notes: p.pickupLocationNotes || null,
        delivery_available: p.deliveryAvailable,
        status: p.status,
        view_count: p.viewCount || 0,
        wishlist_count: p.wishlistCount || 0,
      },
      { onConflict: 'id' }
    ),
    'products upsert'
  );

  if (p.images && p.images.length > 0) {
    sbCheck(
      await admin.from('product_images').upsert(
        p.images.map((url, idx) => ({
          id: toUuid(`${p.id}-img-${idx}`),
          product_id: prodUuid,
          image_url: url,
          image_type: idx === 0 ? 'front_view' : 'general',
          is_primary: idx === 0,
          display_order: idx,
        })),
        { onConflict: 'id' }
      ),
      'product_images upsert'
    );
  }
}

async function insertOrderInSupabase(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  ord: Order
): Promise<void> {
  const ordUuid = toUuid(ord.id);
  sbCheck(
    await admin.from('orders').upsert(
      {
        id: ordUuid,
        order_number: ord.orderNumber,
        buyer_id: toUuid(ord.buyerId),
        seller_id: toUuid(ord.sellerId),
        subtotal: ord.subtotal,
        delivery_fee: ord.deliveryFee,
        student_discount: ord.studentDiscount,
        total_amount: ord.totalAmount,
        payment_method: ord.paymentMethod,
        payment_status: ord.paymentStatus,
        fulfillment_type: ord.fulfillmentType,
        order_status: ord.orderStatus === 'ready_for_handover' ? 'ready_for_pickup' : ord.orderStatus,
      },
      { onConflict: 'id' }
    ),
    'orders upsert'
  );

  sbCheck(
    await admin.from('order_items').upsert(
      ord.items.map((it, idx) => ({
        id: toUuid(`${ord.id}-item-${idx}`),
        order_id: ordUuid,
        product_id: toUuid(it.product.id),
        unit_price: it.unitPrice,
        quantity: it.quantity,
      })),
      { onConflict: 'id' }
    ),
    'order_items upsert'
  );
}

async function insertExchangeInSupabase(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  ex: ProductExchange
): Promise<void> {
  // Ensure offeredProduct exists in products table so FK constraint is satisfied
  await upsertProductInSupabase(admin, {
    ...ex.offeredProduct,
    status: ex.offeredProduct.status || 'available',
    originalPrice: ex.offeredProduct.originalPrice || 500,
    sellingPrice: ex.offeredProduct.sellingPrice || 0,
  });

  sbCheck(
    await admin.from('product_exchanges').upsert(
      {
        id: toUuid(ex.id),
        requester_id: toUuid(ex.requesterId),
        offered_product_id: toUuid(ex.offeredProduct.id),
        target_product_id: toUuid(ex.targetProduct.id),
        owner_id: toUuid(ex.ownerId),
        status: ex.status === 'ready_for_swap' ? 'accepted' : ex.status,
        proposal_notes: ex.notes,
        exchange_location: ex.handoverSpot || null,
      },
      { onConflict: 'id' }
    ),
    'product_exchanges upsert'
  );
}

export async function getDbHealthStatus(): Promise<{
  mode: 'supabase_postgres' | 'local_server_db';
  supabaseConfigured: boolean;
  supabaseReachable: boolean;
  tableStatus?: string;
  counts: {
    users: number;
    products: number;
    orders: number;
    exchanges: number;
    verifications: number;
    reports: number;
  };
  supabaseCounts?: Record<string, number | null>;
}> {
  const db = readLocalDb();
  const configured = isSupabaseAdminConfigured();
  let reachable = false;
  let tableStatus: string | undefined;
  let supabaseCounts: Record<string, number | null> | undefined;

  if (configured) {
    const admin = getSupabaseAdmin();
    if (admin) {
      const { error } = await admin.from('products').select('id', { count: 'exact' }).limit(1);
      if (!error) {
        reachable = true;
        tableStatus = 'connected';
        const [u, p, o, e, v, r] = await Promise.all([
          admin.from('users').select('id', { count: 'exact' }).limit(1),
          admin.from('products').select('id', { count: 'exact' }).limit(1),
          admin.from('orders').select('id', { count: 'exact' }).limit(1),
          admin.from('product_exchanges').select('id', { count: 'exact' }).limit(1),
          admin.from('user_verifications').select('id', { count: 'exact' }).limit(1),
          admin.from('product_reports').select('id', { count: 'exact' }).limit(1),
        ]);
        supabaseCounts = {
          users: u.count,
          products: p.count,
          orders: o.count,
          exchanges: e.count,
          verifications: v.count,
          reports: r.count,
        };
      } else {
        tableStatus = error.message;
      }
    }
  }

  return {
    mode: reachable ? 'supabase_postgres' : 'local_server_db',
    supabaseConfigured: configured,
    supabaseReachable: reachable,
    tableStatus,
    counts: {
      users: db.accounts.length,
      products: db.products.length,
      orders: db.orders.length,
      exchanges: db.exchanges.length,
      verifications: db.verifications.length,
      reports: db.productReports.length,
    },
    ...(supabaseCounts ? { supabaseCounts } : {}),
  };
}

// ---------------------------------------------------------------------------
// AUTH & USERS
// ---------------------------------------------------------------------------

export async function findDbUserById(userId: string): Promise<User | null> {
  const db = readLocalDb();
  const targetUuid = toUuid(userId);
  return db.accounts.find((a) => a.user.id === userId || toUuid(a.user.id) === targetUuid)?.user || null;
}

export async function authenticateDbUser(identifier: string, password: string): Promise<User | null> {
  await loadLiveStateFromSupabase();
  const db = readLocalDb();
  const cleanId = identifier.trim().toLowerCase();
  const cleanDigits = cleanId.replace(/\D/g, '');

  const found = db.accounts.find((acc) => {
    const emailMatch = acc.user.email.toLowerCase() === cleanId;
    const mobileMatch =
      Boolean(cleanDigits) &&
      Boolean(acc.user.mobileNumber) &&
      acc.user.mobileNumber.replace(/\D/g, '') === cleanDigits;
    const nameMatch = acc.user.fullName.toLowerCase() === cleanId;
    return (emailMatch || mobileMatch || nameMatch) && verifyPasswordHash(password, acc.passwordHash);
  });

  if (found) return found.user;

  // Cross-instance auth fallback via Supabase Storage password store + Supabase users table
  if (cleanId.includes('@')) {
    const validReset = await verifyResetPassword(cleanId, password);
    if (validReset) {
      const admin = getSupabaseAdmin();
      if (admin) {
        const { data } = await admin.from('users').select('*').eq('email', cleanId).maybeSingle();
        if (data) {
          const user: User = {
            id: data.id,
            email: data.email,
            mobileNumber: data.mobile_number || '',
            fullName: data.full_name || 'Student',
            avatarUrl: data.avatar_url || undefined,
            institutionId: data.institution_id || undefined,
            role: data.role || 'student',
            isMobileVerified: Boolean(data.is_mobile_verified),
            isEmailVerified: Boolean(data.is_email_verified),
            verificationStatus: data.seller_verification_status || 'not_verified',
            bio: data.bio || undefined,
            salesCount: Number(data.total_sales_count || 0),
            purchasesCount: Number(data.total_purchases_count || 0),
            carbonSavedKg: Number(data.carbon_saved_kg || 0),
            moneySavedInr: Number(data.money_saved_inr || 0),
            createdAt: data.created_at || new Date().toISOString(),
          };
          db.accounts.push({ user, passwordHash: hashPasswordSalted(password) });
          writeLocalDb(db);
          return user;
        }
      }
    }
  }

  return null;
}

export async function registerDbUser(input: {
  email: string;
  password: string;
  fullName: string;
  mobileNumber: string;
  institutionId?: string;
  institutionName?: string;
  institutionType?: InstitutionType;
  policyAcceptedVersion?: string;
}): Promise<{ user?: User; error?: string }> {
  await loadLiveStateFromSupabase();
  const db = readLocalDb();
  const email = input.email.trim().toLowerCase();
  const mobile = input.mobileNumber.trim();

  if (db.accounts.some((a) => a.user.email.toLowerCase() === email)) {
    return { error: 'An account with this email already exists. Please sign in instead.' };
  }
  if (mobile && db.accounts.some((a) => a.user.mobileNumber && a.user.mobileNumber === mobile)) {
    return { error: 'An account with this mobile number already exists.' };
  }

  const matchedInst = db.institutions.find(
    (i) =>
      i.id === input.institutionId ||
      (input.institutionName && i.name.toLowerCase() === input.institutionName.trim().toLowerCase())
  );

  const newUser: User = {
    id: randomUUID(),
    email,
    mobileNumber: mobile,
    fullName: input.fullName.trim(),
    role: 'student',
    isMobileVerified: true,
    isEmailVerified: true,
    verificationStatus: 'not_verified',
    institutionId: matchedInst?.id,
    institutionName: matchedInst?.name || input.institutionName || 'Aditya University (Surampalem)',
    institutionType: matchedInst?.type || input.institutionType || 'University',
    salesCount: 0,
    purchasesCount: 0,
    carbonSavedKg: 0,
    moneySavedInr: 0,
    policyAcceptedVersion: input.policyAcceptedVersion || '2026-12-v1',
    policyAcceptedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  const admin = getSupabaseAdmin();
  if (admin) {
    const { error: sbErr } = await admin.from('users').insert({
      id: newUser.id,
      email: newUser.email,
      mobile_number: newUser.mobileNumber || `mob-${Date.now()}`,
      full_name: newUser.fullName,
      institution_id: matchedInst ? toUuid(matchedInst.id) : null,
      role: newUser.role,
      is_mobile_verified: newUser.isMobileVerified,
      is_email_verified: newUser.isEmailVerified,
      seller_verification_status: newUser.verificationStatus,
    });
    if (sbErr) {
      return { error: `Database registration failed: ${sbErr.message}` };
    }
  }

  const passwordHash = hashPasswordSalted(input.password);
  db.accounts.push({ user: newUser, passwordHash });
  writeLocalDb(db);

  // Also save password hash to Supabase Storage for cross-instance auth
  await saveResetPassword(email, input.password).catch(() => {});

  return { user: newUser };
}

export async function updateDbPassword(email: string, newPassword: string): Promise<void> {
  const db = readLocalDb();
  const cleanEmail = email.trim().toLowerCase();
  const passwordHash = hashPasswordSalted(newPassword);
  const idx = db.accounts.findIndex((a) => a.user.email.toLowerCase() === cleanEmail);

  if (idx >= 0) {
    db.accounts[idx].passwordHash = passwordHash;
    writeLocalDb(db);
  }
}

export async function isResetTokenJtiUsed(jti: string): Promise<boolean> {
  const db = readLocalDb();
  return db.usedResetTokens.includes(jti);
}

export async function markResetTokenJtiUsedDb(jti: string): Promise<void> {
  const db = readLocalDb();
  if (!db.usedResetTokens.includes(jti)) {
    db.usedResetTokens.push(jti);
    if (db.usedResetTokens.length > 500) {
      db.usedResetTokens = db.usedResetTokens.slice(-500);
    }
    writeLocalDb(db);
  }
}

export async function updateDbUserProfile(
  userId: string,
  updates: Partial<Pick<User, 'fullName' | 'mobileNumber' | 'institutionId' | 'institutionName' | 'institutionType' | 'bio' | 'blockedUserIds'>>
): Promise<User | null> {
  const db = readLocalDb();
  const idx = db.accounts.findIndex((a) => a.user.id === userId);
  if (idx < 0) return null;

  const updated: User = {
    ...db.accounts[idx].user,
    ...updates,
  };
  db.accounts[idx].user = updated;
  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin
        .from('users')
        .update({
          full_name: updated.fullName,
          mobile_number: updated.mobileNumber,
          institution_id: updated.institutionId ? toUuid(updated.institutionId) : null,
          bio: updated.bio || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', toUuid(userId)),
      'users profile update'
    );
  });

  return updated;
}

export async function listDbAllUsersForAdmin(): Promise<User[]> {
  await loadLiveStateFromSupabase();
  const db = readLocalDb();
  return db.accounts.map((a) => a.user);
}

export async function adminUpdateDbUser(
  targetUserId: string,
  updates: Partial<
    Pick<
      User,
      | 'fullName'
      | 'mobileNumber'
      | 'role'
      | 'verificationStatus'
      | 'isEmailVerified'
      | 'isMobileVerified'
    >
  >
): Promise<User | null> {
  const db = readLocalDb();
  const idx = db.accounts.findIndex((a) => a.user.id === targetUserId);
  if (idx < 0) return null;

  const updated: User = {
    ...db.accounts[idx].user,
    ...updates,
    ...(updates.verificationStatus === 'verified'
      ? { isEmailVerified: true, isMobileVerified: true }
      : {}),
  };
  db.accounts[idx].user = updated;

  if (updates.verificationStatus) {
    db.products = db.products.map((p) =>
      p.sellerId === targetUserId
        ? { ...p, sellerVerificationStatus: updates.verificationStatus! }
        : p
    );
  }

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin
        .from('users')
        .update({
          full_name: updated.fullName,
          mobile_number: updated.mobileNumber,
          role: updated.role,
          seller_verification_status: updated.verificationStatus,
          is_email_verified: updated.isEmailVerified,
          is_mobile_verified: updated.isMobileVerified,
          updated_at: new Date().toISOString(),
        })
        .eq('id', toUuid(targetUserId)),
      'admin users update'
    );
  });

  return updated;
}

export async function adminDeleteDbUser(targetUserId: string): Promise<boolean> {
  const db = readLocalDb();
  const before = db.accounts.length;
  db.accounts = db.accounts.filter((a) => a.user.id !== targetUserId);
  if (db.accounts.length === before) return false;

  // Cascade cleanup in local DB so state stays consistent with Supabase
  const userProductIds = new Set(
    db.products.filter((p) => p.sellerId === targetUserId).map((p) => p.id)
  );
  db.products = db.products.filter((p) => p.sellerId !== targetUserId);
  db.orders = db.orders.filter(
    (o) => o.buyerId !== targetUserId && o.sellerId !== targetUserId
  );
  db.exchanges = db.exchanges.filter(
    (e) =>
      e.requesterId !== targetUserId &&
      e.ownerId !== targetUserId &&
      !userProductIds.has(e.offeredProduct.id) &&
      !userProductIds.has(e.targetProduct.id)
  );
  db.verifications = db.verifications.filter((v) => v.userId !== targetUserId);
  db.productReports = db.productReports.filter(
    (r) => r.reporterId !== targetUserId && !userProductIds.has(r.productId)
  );
  db.notifications = db.notifications.filter((n) => n.userId !== targetUserId);
  delete db.wishlists[targetUserId];
  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    const userUuid = toUuid(targetUserId);

    // 1. Delete user's conversations & messages
    const { data: convs } = await admin
      .from('conversations')
      .select('id')
      .or(`buyer_id.eq.${userUuid},seller_id.eq.${userUuid}`);
    if (convs && convs.length > 0) {
      const convIds = convs.map((c) => c.id);
      await admin.from('messages').delete().in('conversation_id', convIds);
      await admin.from('conversations').delete().in('id', convIds);
    }
    await admin.from('messages').delete().eq('sender_id', userUuid);

    // 2. Delete exchanges & reports referencing user or user's products
    const { data: userProds } = await admin
      .from('products')
      .select('id')
      .eq('seller_id', userUuid);
    const prodUuids = (userProds || []).map((p) => p.id);

    await admin
      .from('product_exchanges')
      .delete()
      .or(`requester_id.eq.${userUuid},owner_id.eq.${userUuid}`);
    if (prodUuids.length > 0) {
      await admin.from('product_exchanges').delete().in('offered_product_id', prodUuids);
      await admin.from('product_exchanges').delete().in('target_product_id', prodUuids);
      await admin.from('product_reports').delete().in('product_id', prodUuids);
      await admin.from('order_items').delete().in('product_id', prodUuids);
    }

    await admin.from('product_reports').delete().eq('reporter_id', userUuid);
    await admin
      .from('user_reports')
      .delete()
      .or(`reporter_id.eq.${userUuid},reported_user_id.eq.${userUuid}`);

    // 3. Delete orders & order_items for this user
    const { data: userOrders } = await admin
      .from('orders')
      .select('id')
      .or(`buyer_id.eq.${userUuid},seller_id.eq.${userUuid}`);
    if (userOrders && userOrders.length > 0) {
      const orderIds = userOrders.map((o) => o.id);
      await admin.from('order_items').delete().in('order_id', orderIds);
      await admin.from('payments').delete().in('order_id', orderIds);
      await admin.from('reviews').delete().in('order_id', orderIds);
      await admin.from('orders').delete().in('id', orderIds);
    }

    await admin.from('payments').delete().eq('user_id', userUuid);
    await admin
      .from('reviews')
      .delete()
      .or(`reviewer_id.eq.${userUuid},reviewee_id.eq.${userUuid}`);
    await admin.from('admin_actions').delete().eq('admin_id', userUuid);

    // 4. Delete user's products, verifications, notifications, wishlists, then user row
    if (prodUuids.length > 0) {
      await admin.from('products').delete().in('id', prodUuids);
    }
    sbCheck(await admin.from('users').delete().eq('id', userUuid), 'admin users delete');
  });

  return true;
}

// ---------------------------------------------------------------------------
// INSTITUTIONS
// ---------------------------------------------------------------------------

export async function listDbInstitutions(): Promise<Institution[]> {
  await loadLiveStateFromSupabase();
  const db = readLocalDb();
  return db.institutions;
}

export async function createDbInstitution(input: {
  name: string;
  type: InstitutionType;
  city?: string;
  state?: string;
}): Promise<Institution> {
  const db = readLocalDb();
  const existing = db.institutions.find(
    (i) => i.name.toLowerCase() === input.name.trim().toLowerCase()
  );
  if (existing) return existing;

  const newInst: Institution = {
    id: randomUUID(),
    name: input.name.trim(),
    type: input.type,
    code: `${input.name
      .trim()
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('')
      .slice(0, 6)}-${Date.now().toString().slice(-3)}`,
    emailDomain: '',
    city: input.city?.trim() || 'Campus City',
    state: input.state?.trim() || 'India',
    country: 'India',
    distanceKm: 0,
    isVerified: false,
=======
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
>>>>>>> upstream/main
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

<<<<<<< HEAD
async function loadLiveStateFromSupabase(): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
=======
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
>>>>>>> upstream/main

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

<<<<<<< HEAD
export async function getDbBootstrapSnapshot(sessionUserId?: string): Promise<{
  currentUser: User | null;
  institutions: Institution[];
  products: Product[];
  orders: Order[];
  verifications: VerificationRequest[];
  exchanges: ProductExchange[];
  productReports: ProductReport[];
  notifications: NotificationItem[];
  wishlist: string[];
  conversations: Conversation[];
  completedOrdersForStats: Order[];
  completedExchangesForStats: ProductExchange[];
}> {
  await loadLiveStateFromSupabase();
  const db = readLocalDb();
  const currentUser = sessionUserId
    ? db.accounts.find((a) => a.user.id === sessionUserId || toUuid(a.user.id) === toUuid(sessionUserId))?.user || null
    : null;

  const orders = await listDbOrdersForUser(currentUser);
  const verifications = await listDbVerificationsForUser(currentUser);
  const exchanges = await listDbExchangesForUser(currentUser);
  const productReports = await listDbReportsForUser(currentUser);
  const notifications = currentUser ? await listDbNotificationsForUser(currentUser.id) : [];
  const wishlist = currentUser ? await getDbWishlistForUser(currentUser.id) : [];
  const conversations = currentUser ? await listDbConversationsForUser(currentUser.id) : [];

  return {
    currentUser,
    institutions: db.institutions,
    products: db.products,
    orders,
    verifications,
    exchanges,
    productReports,
    notifications,
    wishlist,
    conversations,
    completedOrdersForStats: db.orders.filter((o) => o.orderStatus === 'completed'),
    completedExchangesForStats: db.exchanges.filter((e) => e.status === 'completed'),
  };
=======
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
      const offered = productsById.get(ex.offered_product_id);
      const target = productsById.get(ex.target_product_id);
      if (!target) return null;
      const reqUser = usersById.get(ex.requester_id);
      const ownerUser = usersById.get(ex.owner_id);
      return {
        id: ex.id,
        requesterId: ex.requester_id,
        requesterName: reqUser?.full_name || 'Student',
        requesterCampus: instById.get(reqUser?.institution_id)?.name || target.institutionName,
        offeredProduct: offered || target,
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
>>>>>>> upstream/main
}
