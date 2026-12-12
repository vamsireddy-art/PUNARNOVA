-- ==============================================================================
-- PunarNova Migration: Production Auth, Delete RLS, Stock & Cleanup Hardening
-- ==============================================================================

-- 1. Extend users table for policy consent & verification metadata
ALTER TABLE users ADD COLUMN IF NOT EXISTS policy_accepted_version VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS policy_accepted_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verified_legal_name VARCHAR(255);

-- 2. Extend products table for inventory stock, demo flag, swap notes & valuation
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INT NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS exchange_wanted_notes TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS age_months INT DEFAULT 6;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_accessories BOOLEAN DEFAULT TRUE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS has_packaging BOOLEAN DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS percentage_below_median DECIMAL(5, 2);

CREATE INDEX IF NOT EXISTS idx_products_is_demo ON products(is_demo);

-- 3. Extend orders table for campus handover & pickup code
ALTER TABLE orders ADD COLUMN IF NOT EXISTS platform_fee DECIMAL(10, 2) DEFAULT 20.00;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS handover_spot VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_code VARCHAR(20);

-- 4. Fix RLS Policies so auth.uid() enforces ownership on DELETE / UPDATE / INSERT
DO $$ BEGIN
  CREATE POLICY users_self_select ON users FOR SELECT
    USING (auth.uid() = id OR role IN ('student', 'faculty', 'admin', 'moderator'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY users_self_update ON users FOR UPDATE
    USING (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY products_seller_delete ON products FOR DELETE
    USING (
      auth.uid() = seller_id
      OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY product_images_public_read ON product_images FOR SELECT
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY product_images_owner_manage ON product_images FOR ALL
    USING (
      EXISTS (
        SELECT 1 FROM products p
        WHERE p.id = product_id
          AND (p.seller_id = auth.uid() OR EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin'))
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY cart_items_owner_only ON cart_items FOR ALL
    USING (EXISTS (SELECT 1 FROM carts c WHERE c.id = cart_id AND c.user_id = auth.uid()));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY wishlist_items_owner_only ON wishlist_items FOR ALL
    USING (EXISTS (SELECT 1 FROM wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid()));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 5. Storage Buckets (run in Supabase SQL Editor if not created via Storage API)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-documents', 'verification-documents', false)
ON CONFLICT (id) DO NOTHING;
