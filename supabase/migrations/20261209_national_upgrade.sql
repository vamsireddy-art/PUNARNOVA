-- ==============================================================================
-- PunarNova Migration: National-Level Upgrade (ML Predictions, Payments, Reviews, Swap Matches)
-- ==============================================================================

-- 1. AI Price Prediction History
CREATE TABLE IF NOT EXISTS price_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    category VARCHAR(100) NOT NULL,
    condition VARCHAR(50) NOT NULL,
    original_price DECIMAL(10, 2) NOT NULL,
    age_months INTEGER NOT NULL DEFAULT 0,
    suggested_price DECIMAL(10, 2) NOT NULL,
    min_price DECIMAL(10, 2) NOT NULL,
    max_price DECIMAL(10, 2) NOT NULL,
    confidence_percentage DECIMAL(5, 2),
    model_version VARCHAR(80) NOT NULL DEFAULT 'pn-pricing-ensemble-v2.5',
    provenance VARCHAR(50) NOT NULL DEFAULT 'ml_service',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE price_predictions ADD COLUMN IF NOT EXISTS category VARCHAR(100);
ALTER TABLE price_predictions ADD COLUMN IF NOT EXISTS condition VARCHAR(50);
ALTER TABLE price_predictions ADD COLUMN IF NOT EXISTS age_months INTEGER DEFAULT 0;
ALTER TABLE price_predictions ADD COLUMN IF NOT EXISTS suggested_price DECIMAL(10, 2);
ALTER TABLE price_predictions ADD COLUMN IF NOT EXISTS min_price DECIMAL(10, 2);
ALTER TABLE price_predictions ADD COLUMN IF NOT EXISTS max_price DECIMAL(10, 2);
ALTER TABLE price_predictions ADD COLUMN IF NOT EXISTS provenance VARCHAR(50) DEFAULT 'ml_service';

CREATE INDEX IF NOT EXISTS idx_price_predictions_user ON price_predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_price_predictions_cat ON price_predictions(category);

-- 2. Server-Verified Payments Ledger
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL DEFAULT 'razorpay',
    provider_order_id VARCHAR(120),
    provider_payment_id VARCHAR(120),
    amount_inr DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status VARCHAR(30) NOT NULL CHECK (status IN ('created', 'authorized', 'completed', 'failed', 'refunded')),
    verified_on_server BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS buyer_id UUID REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS provider VARCHAR(50) DEFAULT 'razorpay';
ALTER TABLE payments ADD COLUMN IF NOT EXISTS provider_order_id VARCHAR(120);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS provider_payment_id VARCHAR(120);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS amount_inr DECIMAL(10, 2);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_on_server BOOLEAN DEFAULT FALSE;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_buyer ON payments(buyer_id);

-- 3. Post-Handover & Post-Swap Reviews
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    exchange_id UUID REFERENCES product_exchanges(id) ON DELETE SET NULL,
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id);

-- 4. Smart Swap Compatibility Matches
CREATE TABLE IF NOT EXISTS swap_matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_a_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    product_b_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    compatibility_score DECIMAL(5, 2) NOT NULL,
    is_mutual_match BOOLEAN NOT NULL DEFAULT FALSE,
    score_breakdown JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (product_a_id, product_b_id)
);

-- 5. Enable Row Level Security & Participant Policies
ALTER TABLE price_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE swap_matches ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY price_predictions_owner ON price_predictions FOR ALL
    USING (auth.uid() = user_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY payments_buyer_select ON payments FOR SELECT
    USING (auth.uid() = buyer_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY reviews_public_read ON reviews FOR SELECT
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY reviews_author_insert ON reviews FOR INSERT
    WITH CHECK (auth.uid() = reviewer_id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY swap_matches_public_read ON swap_matches FOR SELECT
    USING (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
