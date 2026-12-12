import fs from 'fs';
import path from 'path';
import os from 'os';
import { createHash, randomUUID } from 'crypto';
import {
  Conversation,
  Institution,
  InstitutionType,
  Message,
  NotificationItem,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  FulfillmentType,
  Product,
  ProductExchange,
  ProductReport,
  User,
  VerificationRequest,
  VerificationStatus,
} from '@/types';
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
  const seedAccounts: DbAccountRecord[] = [];
  const addedEmails = new Set<string>();

  for (const acc of SEED_TEST_ACCOUNTS) {
    const email = acc.user.email.toLowerCase();
    if (!addedEmails.has(email)) {
      addedEmails.add(email);
      seedAccounts.push({
        user: { ...acc.user },
        passwordHash: hashPasswordSalted(acc.password),
      });
    }
  }

  for (const u of MOCK_USERS) {
    const email = u.email.toLowerCase();
    if (!addedEmails.has(email)) {
      addedEmails.add(email);
      seedAccounts.push({
        user: { ...u },
        passwordHash: hashPasswordSalted(
          email === DEFAULT_ADMIN.user.email.toLowerCase() ? DEFAULT_ADMIN.password : 'Vamsi@1234'
        ),
      });
    }
  }

  return {
    accounts: seedAccounts,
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
      const mergedAccounts = [...existingAccounts];
      for (const seedAcc of base.accounts) {
        if (!mergedAccounts.some((a) => a.user.email.toLowerCase() === seedAcc.user.email.toLowerCase())) {
          mergedAccounts.push(seedAcc);
        }
      }

      const state: LocalDatabaseState = {
        accounts: mergedAccounts,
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
  try {
    await ensureSupabaseSeeded();
    await task(admin);
  } catch (err) {
    console.warn('[Supabase Sync Error]', err instanceof Error ? err.message : err);
  }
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
      await ensureSupabaseSeeded();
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
  return db.accounts.find((a) => a.user.id === userId)?.user || null;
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
  const db = readLocalDb();
  const email = input.email.trim().toLowerCase();

  if (db.accounts.some((a) => a.user.email.toLowerCase() === email)) {
    return { error: 'An account with this email already exists. Please sign in instead.' };
  }

  const newUser: User = {
    id: randomUUID(),
    email,
    mobileNumber: input.mobileNumber.trim(),
    fullName: input.fullName.trim(),
    role: 'student',
    isMobileVerified: true,
    isEmailVerified: true,
    verificationStatus: 'not_verified',
    institutionId: input.institutionId || 'inst-aditya',
    institutionName: input.institutionName || 'Aditya University (Surampalem)',
    institutionType: input.institutionType || 'University',
    salesCount: 0,
    purchasesCount: 0,
    carbonSavedKg: 0,
    moneySavedInr: 0,
    policyAcceptedVersion: input.policyAcceptedVersion || '2026-12-v1',
    policyAcceptedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  const passwordHash = hashPasswordSalted(input.password);
  db.accounts.push({ user: newUser, passwordHash });
  writeLocalDb(db);

  // Also save password hash to Supabase Storage for cross-instance auth
  await saveResetPassword(email, input.password).catch(() => {});

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin.from('users').upsert(
        {
          id: toUuid(newUser.id),
          email: newUser.email,
          mobile_number: newUser.mobileNumber || `mob-${Date.now()}`,
          full_name: newUser.fullName,
          institution_id: newUser.institutionId ? toUuid(newUser.institutionId) : null,
          role: newUser.role,
          is_mobile_verified: newUser.isMobileVerified,
          is_email_verified: newUser.isEmailVerified,
          seller_verification_status: newUser.verificationStatus,
        },
        { onConflict: 'email' }
      ),
      'users register'
    );
  });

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
    safeHandoverSpots: [
      {
        id: `spot-${Date.now()}-1`,
        name: 'Main Campus Gate Security Office',
        landmark: 'Visitor Desk',
        timing: '9:00 AM - 6:00 PM',
        isOfficialCampusPoint: true,
      },
      {
        id: `spot-${Date.now()}-2`,
        name: 'Central Campus Library',
        landmark: 'Main Entrance Foyer',
        timing: '9:00 AM - 8:00 PM',
        isOfficialCampusPoint: true,
      },
    ],
  };

  db.institutions.push(newInst);
  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin.from('institutions').upsert(
        {
          id: toUuid(newInst.id),
          name: newInst.name,
          type: newInst.type,
          code: newInst.code,
          city: newInst.city,
          state: newInst.state,
          country: newInst.country,
          is_verified: newInst.isVerified,
        },
        { onConflict: 'id' }
      ),
      'institutions insert'
    );
  });

  return newInst;
}

async function loadLiveStateFromSupabase(): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
  const now = Date.now();
  if (globalThis.__punarnovaLastHydrateMs && now - globalThis.__punarnovaLastHydrateMs < 500) {
    return;
  }
  globalThis.__punarnovaLastHydrateMs = now;
  await ensureSupabaseSeeded();

  const db = readLocalDb();

  const [
    usersRes,
    instRes,
    prodRes,
    imgRes,
    ordRes,
    ordItemRes,
    verifRes,
    exRes,
    repRes,
    notifRes,
  ] = await Promise.all([
    admin.from('users').select('*'),
    admin.from('institutions').select('*'),
    admin.from('products').select('*').order('created_at', { ascending: false }),
    admin.from('product_images').select('*').order('display_order', { ascending: true }),
    admin.from('orders').select('*').order('created_at', { ascending: false }),
    admin.from('order_items').select('*'),
    admin.from('user_verifications').select('*').order('created_at', { ascending: false }),
    admin.from('product_exchanges').select('*').order('created_at', { ascending: false }),
    admin.from('product_reports').select('*').order('created_at', { ascending: false }),
    admin.from('notifications').select('*').order('created_at', { ascending: false }),
  ]);

  if (instRes.data && instRes.data.length > 0) {
    const existingById = new Map(db.institutions.map((i) => [toUuid(i.id), i]));
    db.institutions = instRes.data.map((row: any) => {
      const prev = existingById.get(row.id);
      return {
        id: prev?.id || row.id,
        name: row.name,
        type: row.type,
        code: row.code || '',
        emailDomain: row.email_domain || undefined,
        city: row.city || '',
        state: row.state || '',
        country: row.country || 'India',
        distanceKm: prev?.distanceKm ?? 0.5,
        isVerified: Boolean(row.is_verified),
        safeHandoverSpots: prev?.safeHandoverSpots || [],
      };
    });
  }

  if (usersRes.data) {
    const existingPwByEmail = new Map(
      db.accounts.map((a) => [a.user.email.toLowerCase(), a.passwordHash])
    );
    const existingIdByUuid = new Map(
      db.accounts.map((a) => [toUuid(a.user.id), a.user.id])
    );
    db.accounts = usersRes.data.map((row: any) => {
      const email = String(row.email || '').toLowerCase();
      const inst = db.institutions.find((i) => toUuid(i.id) === row.institution_id);
      const user: User = {
        id: existingIdByUuid.get(row.id) || row.id,
        email,
        mobileNumber: row.mobile_number || '',
        fullName: row.full_name || 'Student',
        avatarUrl: row.avatar_url || undefined,
        institutionId: inst?.id || row.institution_id || undefined,
        institutionName: inst?.name,
        institutionType: inst?.type,
        role: row.role || 'student',
        isMobileVerified: Boolean(row.is_mobile_verified),
        isEmailVerified: Boolean(row.is_email_verified),
        verificationStatus: row.seller_verification_status || 'not_verified',
        bio: row.bio || undefined,
        salesCount: Number(row.total_sales_count || 0),
        purchasesCount: Number(row.total_purchases_count || 0),
        carbonSavedKg: Number(row.carbon_saved_kg || 0),
        moneySavedInr: Number(row.money_saved_inr || 0),
        createdAt: row.created_at || new Date().toISOString(),
      };
      const fallbackPw =
        email === DEFAULT_ADMIN.user.email.toLowerCase() ? DEFAULT_ADMIN.password : 'Vamsi@1234';
      return {
        user,
        passwordHash: existingPwByEmail.get(email) || hashPasswordSalted(fallbackPw),
      };
    });
  }

  const usersByUuid = new Map(db.accounts.map((a) => [toUuid(a.user.id), a.user]));
  const instByUuid = new Map(db.institutions.map((i) => [toUuid(i.id), i]));
  const catByUuid = new Map(MOCK_CATEGORIES.map((c) => [toUuid(c.id), c]));
  const imagesByProdUuid = new Map<string, string[]>();
  for (const img of imgRes.data || []) {
    const arr = imagesByProdUuid.get(img.product_id) || [];
    arr.push(img.image_url);
    imagesByProdUuid.set(img.product_id, arr);
  }

  if (prodRes.data) {
    db.products = prodRes.data.map((row: any) => {
      const seller = usersByUuid.get(row.seller_id);
      const inst = instByUuid.get(row.institution_id);
      const cat = catByUuid.get(row.category_id);
      return {
        id: row.id,
        sellerId: seller?.id || row.seller_id,
        sellerName: seller?.fullName || 'Verified Student',
        sellerAvatar: seller?.avatarUrl,
        sellerVerificationStatus: seller?.verificationStatus || 'verified',
        institutionId: inst?.id || row.institution_id || '',
        institutionName: inst?.name || 'Campus Partner',
        categoryId: cat?.id || row.category_id,
        categoryName: cat?.name || 'Other Educational Products',
        title: row.title,
        description: row.description || '',
        brand: row.brand || undefined,
        modelNumber: row.model_number || undefined,
        edition: row.edition || undefined,
        author: row.author || undefined,
        isbn: row.isbn || undefined,
        subject: row.subject || undefined,
        condition: row.condition,
        originalPrice: Number(row.original_price),
        sellingPrice: Number(row.selling_price),
        aiEstimatedPrice: row.ai_estimated_price ? Number(row.ai_estimated_price) : undefined,
        suggestedMinPrice: row.min_suggested_price ? Number(row.min_suggested_price) : undefined,
        suggestedMaxPrice: row.max_suggested_price ? Number(row.max_suggested_price) : undefined,
        aiConfidenceScore: row.ai_confidence_score ? Number(row.ai_confidence_score) : undefined,
        images: imagesByProdUuid.get(row.id) || [],
        isNegotiable: Boolean(row.is_negotiable),
        isExchangeAvailable: Boolean(row.is_exchange_available),
        pickupLocationNotes: row.pickup_location_notes || undefined,
        deliveryAvailable: Boolean(row.delivery_available),
        status: row.status || 'available',
        stock: row.status === 'available' ? 1 : 0,
        viewCount: Number(row.view_count || 0),
        wishlistCount: Number(row.wishlist_count || 0),
        createdAt: row.created_at || new Date().toISOString(),
      };
    });
  }

  const prodsByUuid = new Map(db.products.map((p) => [toUuid(p.id), p]));

  if (ordRes.data) {
    const itemsByOrdUuid = new Map<string, { product: Product; quantity: number; unitPrice: number }[]>();
    for (const it of ordItemRes.data || []) {
      const prod = prodsByUuid.get(it.product_id);
      if (!prod) continue;
      const arr = itemsByOrdUuid.get(it.order_id) || [];
      arr.push({
        product: prod,
        quantity: Number(it.quantity || 1),
        unitPrice: Number(it.unit_price),
      });
      itemsByOrdUuid.set(it.order_id, arr);
    }
    db.orders = ordRes.data.map((row: any) => {
      const buyer = usersByUuid.get(row.buyer_id);
      const seller = usersByUuid.get(row.seller_id);
      return {
        id: row.id,
        orderNumber: row.order_number,
        buyerId: buyer?.id || row.buyer_id,
        buyerName: buyer?.fullName || 'Student Buyer',
        buyerEmail: buyer?.email,
        sellerId: seller?.id || row.seller_id,
        sellerName: seller?.fullName || 'Student Seller',
        sellerEmail: seller?.email,
        items: itemsByOrdUuid.get(row.id) || [],
        subtotal: Number(row.subtotal),
        deliveryFee: Number(row.delivery_fee || 0),
        studentDiscount: Number(row.student_discount || 0),
        totalAmount: Number(row.total_amount),
        paymentMethod: row.payment_method || 'razorpay',
        paymentStatus: row.payment_status || 'pending',
        fulfillmentType: row.fulfillment_type || 'campus_handover',
        orderStatus: row.order_status || 'created',
        deliveryAddress: 'Campus Peer Handover Point',
        createdAt: row.created_at || new Date().toISOString(),
      };
    });
  }

  if (verifRes.data) {
    db.verifications = verifRes.data.map((row: any) => {
      const u = usersByUuid.get(row.user_id);
      return {
        id: row.id,
        userId: u?.id || row.user_id,
        userName: u?.fullName || row.verified_legal_name || 'Student',
        userEmail: u?.email || '',
        institutionId: u?.institutionId || '',
        institutionName: u?.institutionName || 'Campus Partner',
        documentType: row.document_type,
        documentUrl: row.document_url_encrypted || '',
        verifiedLegalName: row.verified_legal_name || '',
        nameMatchScore: Number(row.name_match_score || 0),
        status: row.status,
        rejectionReason: row.rejection_reason || undefined,
        submittedAt: row.created_at || new Date().toISOString(),
        reviewedAt: row.reviewed_at || undefined,
      };
    });
  }

  if (exRes.data) {
    db.exchanges = exRes.data
      .map((row: any) => {
        const offered = prodsByUuid.get(row.offered_product_id);
        const target = prodsByUuid.get(row.target_product_id);
        if (!offered || !target) return null;
        const reqUser = usersByUuid.get(row.requester_id);
        const ownUser = usersByUuid.get(row.owner_id);
        return {
          id: row.id,
          requesterId: reqUser?.id || row.requester_id,
          requesterName: reqUser?.fullName || 'Student',
          requesterCampus: reqUser?.institutionName || 'Campus Partner',
          offeredProduct: offered,
          targetProduct: target,
          ownerId: ownUser?.id || row.owner_id,
          ownerName: ownUser?.fullName || 'Peer Seller',
          ownerCampus: ownUser?.institutionName || 'Campus Partner',
          status: row.status,
          notes: row.proposal_notes || '',
          handoverSpot: row.exchange_location || undefined,
          createdAt: row.created_at || new Date().toISOString(),
        } as ProductExchange;
      })
      .filter((x): x is ProductExchange => x !== null);
  }

  if (repRes.data) {
    db.productReports = repRes.data.map((row: any) => {
      const prod = prodsByUuid.get(row.product_id);
      const rep = usersByUuid.get(row.reporter_id);
      return {
        id: row.id,
        productId: prod?.id || row.product_id,
        productTitle: prod?.title || 'Listed Item',
        reporterId: rep?.id || row.reporter_id,
        reporterName: rep?.fullName || 'Campus Peer',
        reason: row.reason,
        description: row.details || '',
        status: row.status === 'action_taken' ? 'resolved' : row.status,
        createdAt: row.created_at || new Date().toISOString(),
      };
    });
  }

  if (notifRes.data) {
    db.notifications = notifRes.data.map((row: any) => {
      const u = usersByUuid.get(row.user_id);
      return {
        id: row.id,
        userId: u?.id || row.user_id,
        title: row.title,
        message: row.message,
        type: row.type,
        linkUrl: row.link_url || undefined,
        isRead: Boolean(row.is_read),
        createdAt: row.created_at || new Date().toISOString(),
      };
    });
  }

  writeLocalDb(db);
}

// ---------------------------------------------------------------------------
// PRODUCTS
// ---------------------------------------------------------------------------

export async function listDbProducts(): Promise<Product[]> {
  await loadLiveStateFromSupabase();
  const db = readLocalDb();
  return db.products;
}

export async function createDbProduct(
  productInput: Omit<Product, 'id' | 'createdAt' | 'viewCount' | 'wishlistCount'>
): Promise<Product> {
  const db = readLocalDb();
  const matchedCat = MOCK_CATEGORIES.find(
    (c) => c.name.toLowerCase() === productInput.categoryName.toLowerCase()
  );

  const newProduct: Product = {
    ...productInput,
    id: randomUUID(),
    categoryId: matchedCat?.id || productInput.categoryId || 'cat-12',
    status: 'available',
    stock: Math.max(1, productInput.stock ?? 1),
    viewCount: 0,
    wishlistCount: 0,
    createdAt: new Date().toISOString(),
  };

  db.products.unshift(newProduct);

  const sellerNotif: NotificationItem = {
    id: randomUUID(),
    userId: newProduct.sellerId,
    title: 'Listing Published Successfully!',
    message: `"${newProduct.title}" is now live in ${newProduct.institutionName}.`,
    type: 'system',
    linkUrl: `/product/${newProduct.id}`,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(sellerNotif);
  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    await upsertProductInSupabase(admin, newProduct);
    sbCheck(
      await admin.from('notifications').insert({
        id: toUuid(sellerNotif.id),
        user_id: toUuid(sellerNotif.userId),
        title: sellerNotif.title,
        message: sellerNotif.message,
        type: 'system',
        link_url: sellerNotif.linkUrl || null,
        is_read: false,
      }),
      'notification product publish'
    );
  });

  return newProduct;
}

export async function updateDbProductStatus(
  productId: string,
  status: Product['status']
): Promise<Product | null> {
  const db = readLocalDb();
  const idx = db.products.findIndex((p) => p.id === productId);
  if (idx < 0) return null;

  db.products[idx] = { ...db.products[idx], status };
  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin.from('products').update({ status }).eq('id', toUuid(productId)),
      'products status update'
    );
  });

  return db.products[idx];
}

// ---------------------------------------------------------------------------
// ORDERS & CHECKOUT VALIDATION
// ---------------------------------------------------------------------------

const PLATFORM_FEE_INR = 20;

export async function validateDbCartItems(
  items: { productId: string; quantity: number }[]
): Promise<{
  valid: boolean;
  error?: string;
  status?: number;
  subtotal?: number;
  platformFee?: number;
  totalAmount?: number;
  resolvedItems?: { product: Product; quantity: number; unitPrice: number }[];
}> {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, error: 'Your cart is empty.', status: 400 };
  }

  const db = readLocalDb();
  let subtotal = 0;
  const resolvedItems: { product: Product; quantity: number; unitPrice: number }[] = [];

  for (const item of items) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) {
      return {
        valid: false,
        error: 'One or more items in your cart could not be found in the marketplace.',
        status: 404,
      };
    }

    if (product.status !== 'available') {
      return {
        valid: false,
        error: `"${product.title}" is no longer available (${product.status}). Please remove it from your cart.`,
        status: 409,
      };
    }

    const maxStock = Math.max(1, product.stock ?? 1);
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maxStock) {
      return {
        valid: false,
        error: `Requested quantity (${item.quantity}) exceeds available stock (${maxStock}) for "${product.title}".`,
        status: 400,
      };
    }

    subtotal += product.sellingPrice * item.quantity;
    resolvedItems.push({
      product,
      quantity: item.quantity,
      unitPrice: product.sellingPrice,
    });
  }

  return {
    valid: true,
    subtotal,
    platformFee: PLATFORM_FEE_INR,
    totalAmount: subtotal + PLATFORM_FEE_INR,
    resolvedItems,
  };
}

export async function listDbOrdersForUser(user: User | null): Promise<Order[]> {
  if (!user) return [];
  await loadLiveStateFromSupabase();
  const db = readLocalDb();
  if (user.role === 'admin' || user.role === 'moderator') {
    return db.orders;
  }
  return db.orders.filter(
    (o) =>
      o.buyerId === user.id ||
      o.sellerId === user.id ||
      (user.email && o.buyerEmail?.toLowerCase() === user.email.toLowerCase()) ||
      (user.email && o.sellerEmail?.toLowerCase() === user.email.toLowerCase())
  );
}

export async function createDbOrdersFromCart(input: {
  buyer: User;
  buyerNameOverride?: string;
  items: { productId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  handoverSpot?: string;
}): Promise<{ orders?: Order[]; error?: string; status?: number }> {
  const validation = await validateDbCartItems(input.items);
  if (!validation.valid || !validation.resolvedItems) {
    return { error: validation.error, status: validation.status || 400 };
  }

  const db = readLocalDb();

  const bySeller = new Map<string, { product: Product; quantity: number; unitPrice: number }[]>();
  for (const resolved of validation.resolvedItems) {
    const sellerKey = resolved.product.sellerId || 'seller-1';
    const list = bySeller.get(sellerKey) || [];
    list.push(resolved);
    bySeller.set(sellerKey, list);
  }

  const createdOrders: Order[] = [];
  const createdNotifs: NotificationItem[] = [];
  let sellerIndex = 0;

  for (const [sellerId, sellerItems] of Array.from(bySeller.entries())) {
    const sellerAccount = db.accounts.find((a) => a.user.id === sellerId)?.user;
    const subtotal = sellerItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const platformFee = sellerIndex === 0 ? PLATFORM_FEE_INR : 0;
    const totalAmount = subtotal + platformFee;
    const pickupCode = `${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: Order = {
      id: randomUUID(),
      orderNumber: `PN-${Math.floor(100000 + Math.random() * 900000)}`,
      buyerId: input.buyer.id,
      buyerName: input.buyerNameOverride?.trim() || input.buyer.fullName,
      buyerEmail: input.buyer.email,
      sellerId,
      sellerName: sellerItems[0].product.sellerName || sellerAccount?.fullName || 'Verified Peer',
      sellerEmail: sellerAccount?.email,
      items: sellerItems,
      subtotal,
      platformFee,
      deliveryFee: 0,
      studentDiscount: 0,
      totalAmount,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentStatus,
      fulfillmentType: input.fulfillmentType,
      orderStatus: 'created',
      deliveryAddress: input.deliveryAddress,
      handoverSpot: input.handoverSpot,
      createdAt: new Date().toISOString(),
      pickupCode,
    };

    createdOrders.push(newOrder);
    db.orders.unshift(newOrder);

    for (const item of sellerItems) {
      const pIdx = db.products.findIndex((p) => p.id === item.product.id);
      if (pIdx >= 0) {
        const currentStock = Math.max(1, db.products[pIdx].stock ?? 1);
        const remainingStock = Math.max(0, currentStock - item.quantity);
        db.products[pIdx] = {
          ...db.products[pIdx],
          stock: remainingStock,
          status: remainingStock <= 0 ? 'sold' : 'available',
        };
      }
    }

    const buyerNotif: NotificationItem = {
      id: randomUUID(),
      userId: input.buyer.id,
      title: 'Order Placed!',
      message: `Order #${newOrder.orderNumber} placed with ${newOrder.sellerName}. Handover Code: #${pickupCode}.`,
      type: 'order_update',
      linkUrl: '/orders',
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    const sellerNotif: NotificationItem = {
      id: randomUUID(),
      userId: sellerId,
      title: `New Order #${newOrder.orderNumber}!`,
      message: `${newOrder.buyerName} ordered ${sellerItems.map((i) => i.product.title).join(', ')} (₹${totalAmount.toLocaleString('en-IN')}).`,
      type: 'order_update',
      linkUrl: '/orders',
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(buyerNotif, sellerNotif);
    createdNotifs.push(buyerNotif, sellerNotif);

    sellerIndex += 1;
  }

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    for (const ord of createdOrders) {
      await insertOrderInSupabase(admin, ord);
      for (const it of ord.items) {
        const updatedProd = db.products.find((p) => p.id === it.product.id);
        if (updatedProd) {
          sbCheck(
            await admin
              .from('products')
              .update({ status: updatedProd.status })
              .eq('id', toUuid(updatedProd.id)),
            'products order status update'
          );
        }
      }
    }
    if (createdNotifs.length > 0) {
      sbCheck(
        await admin.from('notifications').insert(
          createdNotifs.map((n) => ({
            id: toUuid(n.id),
            user_id: toUuid(n.userId),
            title: n.title,
            message: n.message,
            type: 'order_update',
            link_url: n.linkUrl || null,
            is_read: false,
          }))
        ),
        'notifications order insert'
      );
    }
  });

  return { orders: createdOrders };
}

export async function updateDbOrderStatus(
  orderId: string,
  status: OrderStatus,
  notes?: string
): Promise<{ order?: Order; previousStatus?: OrderStatus; error?: string }> {
  const db = readLocalDb();
  const idx = db.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return { error: 'Order not found.' };

  const prev = db.orders[idx].orderStatus;
  const updated: Order = {
    ...db.orders[idx],
    orderStatus: status,
  };
  db.orders[idx] = updated;

  const notifsToSave: NotificationItem[] = [];
  const buyerNotif: NotificationItem = {
    id: randomUUID(),
    userId: updated.buyerId,
    title: `Order #${updated.orderNumber}: ${status.replace(/_/g, ' ').toUpperCase()}`,
    message: notes || `Your order status is now ${status.replace(/_/g, ' ')}.`,
    type: 'order_update',
    linkUrl: '/orders',
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(buyerNotif);
  notifsToSave.push(buyerNotif);

  if (updated.sellerId !== updated.buyerId) {
    const sellerNotif: NotificationItem = {
      id: randomUUID(),
      userId: updated.sellerId,
      title: `Sale #${updated.orderNumber}: ${status.replace(/_/g, ' ').toUpperCase()}`,
      message: `Order status updated to ${status.replace(/_/g, ' ')}.`,
      type: 'order_update',
      linkUrl: '/orders',
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(sellerNotif);
    notifsToSave.push(sellerNotif);
  }

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin
        .from('orders')
        .update({
          order_status: status === 'ready_for_handover' ? 'ready_for_pickup' : status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', toUuid(orderId)),
      'orders status update'
    );
    sbCheck(
      await admin.from('notifications').insert(
        notifsToSave.map((n) => ({
          id: toUuid(n.id),
          user_id: toUuid(n.userId),
          title: n.title,
          message: n.message,
          type: 'order_update',
          link_url: n.linkUrl || null,
          is_read: false,
        }))
      ),
      'notifications order update'
    );
  });

  return { order: updated, previousStatus: prev };
}

// ---------------------------------------------------------------------------
// EXCHANGES (SMART SWAP)
// ---------------------------------------------------------------------------

export async function listDbExchangesForUser(user: User | null): Promise<ProductExchange[]> {
  if (!user) return [];
  const db = readLocalDb();
  if (user.role === 'admin' || user.role === 'moderator') return db.exchanges;
  return db.exchanges.filter((e) => e.requesterId === user.id || e.ownerId === user.id);
}

export async function createDbExchange(
  exchangeData: Omit<ProductExchange, 'id' | 'createdAt' | 'status'>
): Promise<ProductExchange> {
  const db = readLocalDb();
  const newEx: ProductExchange = {
    ...exchangeData,
    id: randomUUID(),
    status: 'proposed',
    createdAt: new Date().toISOString(),
  };

  db.exchanges.unshift(newEx);

  const ownerNotif: NotificationItem = {
    id: randomUUID(),
    userId: exchangeData.ownerId,
    title: 'New Book Swap Proposal!',
    message: `${exchangeData.requesterName} proposed swapping "${exchangeData.offeredProduct.title}" for your "${exchangeData.targetProduct.title}".`,
    type: 'exchange_request',
    linkUrl: '/exchange',
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(ownerNotif);
  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    await insertExchangeInSupabase(admin, newEx);
    sbCheck(
      await admin.from('notifications').insert({
        id: toUuid(ownerNotif.id),
        user_id: toUuid(ownerNotif.userId),
        title: ownerNotif.title,
        message: ownerNotif.message,
        type: 'exchange_request',
        link_url: ownerNotif.linkUrl || null,
        is_read: false,
      }),
      'notifications exchange insert'
    );
  });

  return newEx;
}

export async function updateDbExchange(
  exchangeId: string,
  updates: {
    status?: ProductExchange['status'];
    rating?: number;
    ratingComment?: string;
  }
): Promise<ProductExchange | null> {
  const db = readLocalDb();
  const idx = db.exchanges.findIndex((ex) => ex.id === exchangeId);
  if (idx < 0) return null;

  const existing = db.exchanges[idx];
  const updated: ProductExchange = {
    ...existing,
    ...(updates.status ? { status: updates.status } : {}),
    ...(updates.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
    ...(updates.rating !== undefined
      ? { rating: Math.min(5, Math.max(1, Math.round(updates.rating))) }
      : {}),
    ...(updates.ratingComment !== undefined
      ? { ratingComment: updates.ratingComment.trim() || undefined }
      : {}),
  };

  db.exchanges[idx] = updated;

  let statusNotif: NotificationItem | null = null;
  if (updates.status && updates.status !== existing.status) {
    statusNotif = {
      id: randomUUID(),
      userId: existing.requesterId,
      title: `Swap Proposal ${updates.status.replace(/_/g, ' ').toUpperCase()}`,
      message: `${existing.ownerName} updated your swap for "${existing.targetProduct.title}" to ${updates.status}.`,
      type: 'exchange_request',
      linkUrl: '/exchange',
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(statusNotif);
  }

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    if (updates.status) {
      sbCheck(
        await admin
          .from('product_exchanges')
          .update({
            status: updates.status === 'ready_for_swap' ? 'accepted' : updates.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', toUuid(exchangeId)),
        'product_exchanges update'
      );
    }
    if (statusNotif) {
      sbCheck(
        await admin.from('notifications').insert({
          id: toUuid(statusNotif.id),
          user_id: toUuid(statusNotif.userId),
          title: statusNotif.title,
          message: statusNotif.message,
          type: 'exchange_request',
          link_url: statusNotif.linkUrl || null,
          is_read: false,
        }),
        'notifications exchange update'
      );
    }
  });

  return updated;
}

// ---------------------------------------------------------------------------
// VERIFICATIONS
// ---------------------------------------------------------------------------

export async function listDbVerificationsForUser(user: User | null): Promise<VerificationRequest[]> {
  if (!user) return [];
  const db = readLocalDb();
  if (user.role === 'admin' || user.role === 'moderator') {
    return db.verifications;
  }
  return db.verifications.filter(
    (v) =>
      v.userId === user.id ||
      (user.email && v.userEmail?.toLowerCase() === user.email.toLowerCase())
  );
}

export async function submitDbVerification(
  req: Omit<VerificationRequest, 'id' | 'submittedAt' | 'status'>
): Promise<{ verification: VerificationRequest; userStatus: VerificationStatus }> {
  const db = readLocalDb();
  const autoVerified = req.nameMatchScore >= 80;
  const finalStatus: VerificationStatus = autoVerified ? 'verified' : 'pending';

  const newReq: VerificationRequest = {
    ...req,
    id: randomUUID(),
    status: finalStatus,
    submittedAt: new Date().toISOString(),
  };

  db.verifications.unshift(newReq);

  const accIdx = db.accounts.findIndex(
    (a) =>
      a.user.id === req.userId ||
      (req.userEmail && a.user.email.toLowerCase() === req.userEmail.toLowerCase())
  );
  if (accIdx >= 0) {
    db.accounts[accIdx].user = {
      ...db.accounts[accIdx].user,
      verificationStatus: finalStatus,
      verifiedLegalName: req.verifiedLegalName,
      isEmailVerified: true,
      isMobileVerified: true,
    };
  }

  const notif: NotificationItem = {
    id: randomUUID(),
    userId: req.userId,
    title: finalStatus === 'verified' ? 'Student Verification Approved!' : 'Verification Submitted for Review',
    message:
      finalStatus === 'verified'
        ? `Your student status at ${req.institutionName} is verified. You can now publish listings.`
        : `Your ID card for ${req.institutionName} is pending campus admin review.`,
    type: 'verification_status',
    linkUrl: '/verification',
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin.from('user_verifications').insert({
        id: toUuid(newReq.id),
        user_id: toUuid(newReq.userId),
        document_type: newReq.documentType,
        document_url_encrypted: newReq.documentUrl,
        verified_legal_name: newReq.verifiedLegalName,
        name_match_score: newReq.nameMatchScore,
        status: finalStatus,
      }),
      'user_verifications insert'
    );
    sbCheck(
      await admin
        .from('users')
        .update({ seller_verification_status: finalStatus })
        .eq('id', toUuid(req.userId)),
      'users verification update'
    );
  });

  return { verification: newReq, userStatus: finalStatus };
}

export async function reviewDbVerification(
  verifId: string,
  approve: boolean,
  reason?: string
): Promise<VerificationRequest | null> {
  const db = readLocalDb();
  const idx = db.verifications.findIndex((v) => v.id === verifId);
  if (idx < 0) return null;

  const finalStatus: VerificationStatus = approve ? 'verified' : 'rejected';
  const target = db.verifications[idx];
  const updated: VerificationRequest = {
    ...target,
    status: finalStatus,
    rejectionReason: reason,
    reviewedAt: new Date().toISOString(),
  };
  db.verifications[idx] = updated;

  const accIdx = db.accounts.findIndex(
    (a) =>
      a.user.id === target.userId ||
      (target.userEmail && a.user.email.toLowerCase() === target.userEmail.toLowerCase())
  );
  if (accIdx >= 0) {
    db.accounts[accIdx].user = {
      ...db.accounts[accIdx].user,
      verificationStatus: finalStatus,
    };
  }

  db.products = db.products.map((p) =>
    p.sellerId === target.userId ? { ...p, sellerVerificationStatus: finalStatus } : p
  );

  const notif: NotificationItem = {
    id: randomUUID(),
    userId: target.userId,
    title: approve ? 'Student ID Approved!' : 'Verification Clarification Required',
    message: approve
      ? 'An administrator approved your student verification. You can now publish listings!'
      : reason || 'Please re-submit a clearer student ID card.',
    type: 'verification_status',
    linkUrl: '/verification',
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin
        .from('user_verifications')
        .update({
          status: finalStatus,
          rejection_reason: reason || null,
          reviewed_at: updated.reviewedAt,
        })
        .eq('id', toUuid(verifId)),
      'user_verifications review'
    );
    sbCheck(
      await admin
        .from('users')
        .update({ seller_verification_status: finalStatus })
        .eq('id', toUuid(target.userId)),
      'users verification review'
    );
    sbCheck(
      await admin.from('notifications').insert({
        id: toUuid(notif.id),
        user_id: toUuid(notif.userId),
        title: notif.title,
        message: notif.message,
        type: 'verification_status',
        link_url: notif.linkUrl || null,
        is_read: false,
      }),
      'notifications verification review'
    );
  });

  return updated;
}

// ---------------------------------------------------------------------------
// REPORTS
// ---------------------------------------------------------------------------

export async function listDbReportsForUser(user: User | null): Promise<ProductReport[]> {
  if (!user) return [];
  const db = readLocalDb();
  if (user.role === 'admin' || user.role === 'moderator') return db.productReports;
  return db.productReports.filter((r) => r.reporterId === user.id);
}

export async function createDbReport(
  report: Omit<ProductReport, 'id' | 'createdAt' | 'status'>
): Promise<ProductReport> {
  const db = readLocalDb();
  const newReport: ProductReport = {
    ...report,
    id: randomUUID(),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  db.productReports.unshift(newReport);

  const notif: NotificationItem = {
    id: randomUUID(),
    userId: report.reporterId,
    title: 'Listing Report Submitted',
    message: `Thank you for keeping campus safe. Our moderator team is reviewing "${report.productTitle}".`,
    type: 'system',
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin.from('product_reports').insert({
        id: toUuid(newReport.id),
        product_id: toUuid(newReport.productId),
        reporter_id: toUuid(newReport.reporterId),
        reason: newReport.reason,
        details: newReport.description,
        status: 'pending',
      }),
      'product_reports insert'
    );
  });

  return newReport;
}

export async function reviewDbReport(
  reportId: string,
  action: 'dismiss' | 'delist'
): Promise<ProductReport | null> {
  const db = readLocalDb();
  const idx = db.productReports.findIndex((r) => r.id === reportId);
  if (idx < 0) return null;

  const nextStatus: ProductReport['status'] = action === 'delist' ? 'resolved' : 'dismissed';
  const target = db.productReports[idx];
  db.productReports[idx] = { ...target, status: nextStatus };

  let sellerNotif: NotificationItem | null = null;
  if (action === 'delist') {
    const pIdx = db.products.findIndex((p) => p.id === target.productId);
    if (pIdx >= 0) {
      db.products[pIdx] = { ...db.products[pIdx], status: 'delisted' };
      sellerNotif = {
        id: randomUUID(),
        userId: db.products[pIdx].sellerId,
        title: 'Listing Removed by Moderator',
        message: `Your listing "${db.products[pIdx].title}" was delisted following a safety review.`,
        type: 'system',
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      db.notifications.unshift(sellerNotif);
    }
  }

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin
        .from('product_reports')
        .update({ status: action === 'delist' ? 'action_taken' : 'dismissed' })
        .eq('id', toUuid(reportId)),
      'product_reports review'
    );
    if (action === 'delist') {
      sbCheck(
        await admin.from('products').update({ status: 'delisted' }).eq('id', toUuid(target.productId)),
        'products delist'
      );
      if (sellerNotif) {
        sbCheck(
          await admin.from('notifications').insert({
            id: toUuid(sellerNotif.id),
            user_id: toUuid(sellerNotif.userId),
            title: sellerNotif.title,
            message: sellerNotif.message,
            type: 'system',
            is_read: false,
          }),
          'notifications delist'
        );
      }
    }
  });

  return db.productReports[idx];
}

// ---------------------------------------------------------------------------
// WISHLIST & NOTIFICATIONS
// ---------------------------------------------------------------------------

export async function getDbWishlistForUser(userId: string): Promise<string[]> {
  const db = readLocalDb();
  return db.wishlists[userId] || [];
}

export async function toggleDbWishlist(
  userId: string,
  productId: string
): Promise<{ wishlist: string[]; wishlistCount: number }> {
  const db = readLocalDb();
  const current = db.wishlists[userId] || [];
  const exists = current.includes(productId);
  const next = exists ? current.filter((id) => id !== productId) : [...current, productId];
  db.wishlists[userId] = next;

  let wishlistCount = 0;
  const pIdx = db.products.findIndex((p) => p.id === productId);
  if (pIdx >= 0) {
    const delta = exists ? -1 : 1;
    wishlistCount = Math.max(0, (db.products[pIdx].wishlistCount || 0) + delta);
    db.products[pIdx] = { ...db.products[pIdx], wishlistCount };
  }

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    const userUuid = toUuid(userId);
    const prodUuid = toUuid(productId);
    let { data: wl } = await admin.from('wishlists').select('id').eq('user_id', userUuid).maybeSingle();
    if (!wl) {
      const { data: createdWl, error: wlErr } = await admin
        .from('wishlists')
        .insert({ id: randomUUID(), user_id: userUuid })
        .select('id')
        .single();
      if (wlErr) throw new Error(wlErr.message);
      wl = createdWl;
    }
    if (exists) {
      sbCheck(
        await admin.from('wishlist_items').delete().eq('wishlist_id', wl.id).eq('product_id', prodUuid),
        'wishlist delete'
      );
    } else {
      sbCheck(
        await admin
          .from('wishlist_items')
          .upsert({ id: randomUUID(), wishlist_id: wl.id, product_id: prodUuid }, { onConflict: 'wishlist_id,product_id' }),
        'wishlist insert'
      );
    }
    sbCheck(
      await admin.from('products').update({ wishlist_count: wishlistCount }).eq('id', prodUuid),
      'products wishlist count'
    );
  });

  return { wishlist: next, wishlistCount };
}

export async function listDbNotificationsForUser(userId: string): Promise<NotificationItem[]> {
  const db = readLocalDb();
  return db.notifications.filter((n) => n.userId === userId);
}

export async function markDbNotificationsRead(userId: string): Promise<NotificationItem[]> {
  const db = readLocalDb();
  db.notifications = db.notifications.map((n) =>
    n.userId === userId ? { ...n, isRead: true } : n
  );
  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    sbCheck(
      await admin.from('notifications').update({ is_read: true }).eq('user_id', toUuid(userId)),
      'notifications mark read'
    );
  });

  return db.notifications.filter((n) => n.userId === userId);
}

// ---------------------------------------------------------------------------
// CHAT CONVERSATIONS & MESSAGES
// ---------------------------------------------------------------------------

export async function listDbConversationsForUser(userId: string): Promise<Conversation[]> {
  const db = readLocalDb();
  return db.conversations.filter((c) => c.buyerId === userId || c.sellerId === userId);
}

export async function getDbChatThread(
  productId: string,
  buyerId: string,
  sellerId: string
): Promise<{ conversation: Conversation | null; messages: Message[] }> {
  const db = readLocalDb();
  const conv =
    db.conversations.find(
      (c) => c.productId === productId && c.buyerId === buyerId && c.sellerId === sellerId
    ) || null;
  if (!conv) return { conversation: null, messages: [] };
  return { conversation: conv, messages: db.messages[conv.id] || [] };
}

export async function sendDbChatMessage(input: {
  productId: string;
  senderId: string;
  senderName: string;
  buyerId: string;
  buyerName: string;
  messageType: Message['messageType'];
  content: string;
  offerAmount?: number;
  offerStatus?: Message['offerStatus'];
}): Promise<{ conversation: Conversation; message: Message } | null> {
  const db = readLocalDb();
  const product = db.products.find((p) => p.id === input.productId);
  if (!product) return null;

  let conv = db.conversations.find(
    (c) =>
      c.productId === input.productId &&
      c.buyerId === input.buyerId &&
      c.sellerId === product.sellerId
  );

  const nowIso = new Date().toISOString();

  if (!conv) {
    conv = {
      id: randomUUID(),
      productId: product.id,
      productTitle: product.title,
      productImage: product.images[0] || '',
      productPrice: product.sellingPrice,
      buyerId: input.buyerId,
      buyerName: input.buyerName,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      lastMessageText: input.content,
      lastMessageAt: nowIso,
      unreadCount: 1,
    };
    db.conversations.unshift(conv);
    db.messages[conv.id] = [];
  } else {
    conv.lastMessageText = input.content;
    conv.lastMessageAt = nowIso;
    conv.unreadCount = (conv.unreadCount || 0) + 1;
  }

  const msg: Message = {
    id: randomUUID(),
    conversationId: conv.id,
    senderId: input.senderId,
    senderName: input.senderName,
    messageType: input.messageType,
    content: input.content,
    offerAmount: input.offerAmount,
    offerStatus: input.offerStatus,
    createdAt: nowIso,
  };

  db.messages[conv.id] = [...(db.messages[conv.id] || []), msg];

  const recipientId = input.senderId === conv.buyerId ? conv.sellerId : conv.buyerId;
  const chatNotif: NotificationItem = {
    id: randomUUID(),
    userId: recipientId,
    title:
      input.messageType === 'price_offer'
        ? `Offer ₹${input.offerAmount} on ${product.title}`
        : `Message from ${input.senderName}`,
    message: input.content,
    type: 'chat_message',
    linkUrl: `/product/${product.id}`,
    isRead: false,
    createdAt: nowIso,
  };
  db.notifications.unshift(chatNotif);

  writeLocalDb(db);

  await syncToSupabase(async (admin) => {
    const convUuid = toUuid(conv!.id);
    sbCheck(
      await admin.from('conversations').upsert(
        {
          id: convUuid,
          product_id: toUuid(product.id),
          buyer_id: toUuid(conv!.buyerId),
          seller_id: toUuid(conv!.sellerId),
          last_message_text: conv!.lastMessageText,
          last_message_at: nowIso,
        },
        { onConflict: 'product_id,buyer_id,seller_id' }
      ),
      'conversations upsert'
    );
    sbCheck(
      await admin.from('messages').insert({
        id: toUuid(msg.id),
        conversation_id: convUuid,
        sender_id: toUuid(msg.senderId),
        message_type: msg.messageType === 'safe_spot_proposed' ? 'text' : msg.messageType,
        content: msg.content,
        offer_amount: msg.offerAmount ?? null,
        offer_status: msg.offerStatus || null,
      }),
      'messages insert'
    );
    sbCheck(
      await admin.from('notifications').insert({
        id: toUuid(chatNotif.id),
        user_id: toUuid(chatNotif.userId),
        title: chatNotif.title,
        message: chatNotif.message,
        type: 'chat_message',
        link_url: chatNotif.linkUrl || null,
        is_read: false,
      }),
      'notifications chat insert'
    );
  });

  return { conversation: conv, message: msg };
}

// ---------------------------------------------------------------------------
// BOOTSTRAP SNAPSHOT FOR CLIENT STORE
// ---------------------------------------------------------------------------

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
    ? db.accounts.find((a) => a.user.id === sessionUserId)?.user || null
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
}
