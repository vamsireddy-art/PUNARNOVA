-- ==============================================================================
-- PunarNova Migration: App Sync Columns & RLS Completion
-- ==============================================================================

-- 1. Auth & Blocking fields on users
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS blocked_user_ids JSONB DEFAULT '[]'::jsonb;

-- 2. Stock & Exchange/Handover fields on products
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INT DEFAULT 1;
ALTER TABLE products ADD COLUMN IF NOT EXISTS exchange_wanted_notes TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS pickup_spot_id VARCHAR(100);

-- 3. Handover & Pickup metadata on orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_code VARCHAR(16);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS handover_spot VARCHAR(255);

-- 4. Exchange completion & rating metadata
ALTER TABLE product_exchanges ADD COLUMN IF NOT EXISTS rating INT CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE product_exchanges ADD COLUMN IF NOT EXISTS rating_comment TEXT;
ALTER TABLE product_exchanges ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- 5. Complete RLS policies for tables enabled in earlier migrations
DO $$ BEGIN
  CREATE POLICY eco_transactions_public_read ON eco_transactions FOR SELECT
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY product_reports_reporter_or_admin ON product_reports FOR SELECT
    USING (auth.uid() = reporter_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'moderator')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY product_reports_insert ON product_reports FOR INSERT
    WITH CHECK (auth.uid() = reporter_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY user_reports_reporter_or_admin ON user_reports FOR SELECT
    USING (auth.uid() = reporter_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'moderator')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY user_reports_insert ON user_reports FOR INSERT
    WITH CHECK (auth.uid() = reporter_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
