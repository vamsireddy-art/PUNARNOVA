-- ==============================================================================
-- PunarNova Migration: Marketplace Extensions, Eco Transactions & RLS Hardening
-- ==============================================================================

-- 1. Extend products table with academic department, semester, and publisher
ALTER TABLE products ADD COLUMN IF NOT EXISTS department VARCHAR(120);
ALTER TABLE products ADD COLUMN IF NOT EXISTS semester VARCHAR(50);
ALTER TABLE products ADD COLUMN IF NOT EXISTS publisher VARCHAR(150);

CREATE INDEX IF NOT EXISTS idx_products_department ON products(department);
CREATE INDEX IF NOT EXISTS idx_products_semester ON products(semester);

-- 2. Extend orders status check to support 'disputed' and 'ready_for_handover'
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_order_status_check
  CHECK (order_status IN ('created', 'confirmed', 'ready_for_handover', 'ready_for_pickup', 'completed', 'cancelled', 'disputed'));

ALTER TABLE orders ADD COLUMN IF NOT EXISTS platform_fee DECIMAL(10, 2) DEFAULT 20.00;

-- 3. Verified Eco Transactions Ledger (never fabricated)
CREATE TABLE IF NOT EXISTS eco_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    exchange_id UUID REFERENCES product_exchanges(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    institution_id UUID REFERENCES institutions(id) ON DELETE SET NULL,
    category_name VARCHAR(100) NOT NULL,
    money_saved_inr DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    co2_avoided_kg DECIMAL(8, 3) NOT NULL DEFAULT 0.000,
    water_conserved_liters DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    methodology_version VARCHAR(50) DEFAULT 'EPN-LCA-v1',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_eco_tx_user ON eco_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_eco_tx_inst ON eco_transactions(institution_id);

-- 4. Enable RLS on remaining sensitive tables & add participant/owner policies
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_exchanges ENABLE ROW LEVEL SECURITY;
ALTER TABLE eco_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;

-- Orders: Buyers and sellers can view their own orders; buyers can create orders
DO $$ BEGIN
  CREATE POLICY orders_participants_select ON orders FOR SELECT
    USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY orders_buyer_insert ON orders FOR INSERT
    WITH CHECK (auth.uid() = buyer_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Notifications: Users can only read/update their own notifications
DO $$ BEGIN
  CREATE POLICY notifications_owner_only ON notifications FOR ALL
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Wishlists & Carts: Owner only
DO $$ BEGIN
  CREATE POLICY wishlists_owner_only ON wishlists FOR ALL
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY carts_owner_only ON carts FOR ALL
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Product Exchanges: Requester or owner only
DO $$ BEGIN
  CREATE POLICY exchanges_participants_only ON product_exchanges FOR ALL
    USING (auth.uid() = requester_id OR auth.uid() = owner_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Admin Actions: Restricted to admin role
DO $$ BEGIN
  CREATE POLICY admin_actions_admin_only ON admin_actions FOR ALL
    USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
