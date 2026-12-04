import fs from 'fs';
import path from 'path';
import os from 'os';
import { createHash } from 'crypto';
import { createClient } from '@supabase/supabase-js';

export interface OtpRecord {
  email: string;
  otpHash: string;
  expiresAt: string; // ISO string
  attempts: number;
  lastSentAt: string; // ISO string
  createdAt: string; // ISO string
}

declare global {
  // eslint-disable-next-line no-var
  var __memoryOtpStore: Record<string, OtpRecord> | undefined;
}

if (!globalThis.__memoryOtpStore) {
  globalThis.__memoryOtpStore = {};
}

const BUCKET_NAME = 'punarnova-otp-store';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey || url.includes('xyzcompany')) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getEmailObjectKey(normalizedEmail: string): string {
  const hash = createHash('sha256').update(normalizedEmail).digest('hex');
  return `${hash}.json`;
}

function getStoreFilePath(): string {
  try {
    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NODE_ENV === 'production') {
      return path.join(os.tmpdir(), '.otp_store.json');
    }
  } catch {
    // fallback
  }
  return path.join(process.cwd(), '.otp_store.json');
}

function readLocalStore(): Record<string, OtpRecord> {
  const memStore = globalThis.__memoryOtpStore || {};
  const filePath = getStoreFilePath();

  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(content || '{}');
      return { ...memStore, ...parsed };
    }
  } catch {
    // fallback
  }

  return { ...memStore };
}

function writeLocalStore(data: Record<string, OtpRecord>): void {
  globalThis.__memoryOtpStore = { ...data };
  const filePath = getStoreFilePath();
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // ignore read-only fs
  }
}

async function writeRemoteRecord(normalizedEmail: string, record: OtpRecord): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
  try {
    const { data: buckets } = await admin.storage.listBuckets();
    const exists = buckets?.some((b) => b.name === BUCKET_NAME);
    if (!exists) {
      await admin.storage.createBucket(BUCKET_NAME, { public: false });
    }
    const key = getEmailObjectKey(normalizedEmail);
    await admin.storage
      .from(BUCKET_NAME)
      .upload(key, JSON.stringify(record), {
        contentType: 'application/json',
        upsert: true,
      });
  } catch (err) {
    console.warn('[OtpStore] Supabase storage write warning:', err);
  }
}

async function readRemoteRecord(normalizedEmail: string): Promise<OtpRecord | null> {
  const admin = getSupabaseAdmin();
  if (!admin) return null;
  try {
    const key = getEmailObjectKey(normalizedEmail);
    const { data, error } = await admin.storage.from(BUCKET_NAME).download(key);
    if (!error && data) {
      const text = await data.text();
      return JSON.parse(text) as OtpRecord;
    }
  } catch {
    // ignore
  }
  return null;
}

async function deleteRemoteRecord(normalizedEmail: string): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
  try {
    const key = getEmailObjectKey(normalizedEmail);
    await admin.storage.from(BUCKET_NAME).remove([key]);
  } catch {
    // ignore
  }
}

/**
 * Save or replace an OTP record for an email address.
 */
export async function saveOtp(email: string, otpHash: string, ttlMs: number = 5 * 60 * 1000): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);

  const record: OtpRecord = {
    email: normalizedEmail,
    otpHash,
    expiresAt: expiresAt.toISOString(),
    attempts: 0,
    lastSentAt: now.toISOString(),
    createdAt: now.toISOString(),
  };

  const store = readLocalStore();
  store[normalizedEmail] = record;
  writeLocalStore(store);

  await writeRemoteRecord(normalizedEmail, record);
}

/**
 * Retrieve the active OTP record for an email.
 */
export async function getOtp(email: string): Promise<OtpRecord | null> {
  const normalizedEmail = email.trim().toLowerCase();

  // Check remote Supabase store first so cross-lambda Vercel requests work
  const remote = await readRemoteRecord(normalizedEmail);
  if (remote) {
    const store = readLocalStore();
    store[normalizedEmail] = remote;
    writeLocalStore(store);
    return remote;
  }

  const store = readLocalStore();
  return store[normalizedEmail] || null;
}

/**
 * Increment verification attempts count.
 */
export async function incrementAttempts(email: string): Promise<number> {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await getOtp(normalizedEmail);

  if (existing) {
    existing.attempts = (existing.attempts ?? 0) + 1;
    const store = readLocalStore();
    store[normalizedEmail] = existing;
    writeLocalStore(store);
    await writeRemoteRecord(normalizedEmail, existing);
    return existing.attempts;
  }

  return 1;
}

/**
 * Delete OTP record once successfully verified.
 */
export async function deleteOtp(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const store = readLocalStore();
  delete store[normalizedEmail];
  writeLocalStore(store);
  await deleteRemoteRecord(normalizedEmail);
}

/**
 * Check cooldown seconds remaining before allowing a resend.
 */
export async function getResendCooldownSeconds(email: string, cooldownSeconds: number = 60): Promise<number> {
  const record = await getOtp(email);
  if (!record || !record.lastSentAt) return 0;

  const lastSent = new Date(record.lastSentAt).getTime();
  const elapsedSeconds = Math.floor((Date.now() - lastSent) / 1000);
  const remaining = cooldownSeconds - elapsedSeconds;

  return remaining > 0 ? remaining : 0;
}
