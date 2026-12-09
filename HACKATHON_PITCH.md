# PunarNova — National-Level Open Innovation Pitch & Architecture Guide

**Tagline:** *Discover. Reuse. Grow. — Reuse More. Waste Less.*  
**Live Deployment:** https://punarnova.vercel.app/

---

## 1. Project Overview
PunarNova is an AI-assisted, campus-verified circular economy marketplace built for college and university students to buy, sell, and swap second-hand textbooks, engineering instruments, scientific calculators, and lab equipment within trusted campus communities.

## 2. Problem Statement
- **High Academic Costs:** Students spend thousands of rupees each semester on textbooks, drafters, lab coats, and calculators that are used for only 4–6 months.
- **Low Campus Trust:** Generic classifieds lack institutional verification, safe handover zones, and transparent pricing benchmarks.
- **Unnecessary Paper & E-Waste:** Functional academic materials sit idle in hostels instead of circulating to incoming batches.

## 3. Proposed Solution
PunarNova creates a closed-loop campus marketplace combining:
1. **Verified Campus Identity:** Email OTP + Student ID verification + Admin moderation.
2. **AI Smart Price Intelligence:** A scikit-learn ensemble (`RandomForestRegressor` + `GradientBoostingRegressor`) that recommends fair resale prices with transparent min/max bounds and factor explanations.
3. **Smart Swap Matching Engine:** Multi-factor compatibility scoring (`Wanted Match`, `Value Parity`, `Category`, `Condition`, `Same Campus`) for cashless book-for-book bartering.
4. **Safe Campus Handovers & Live Scooter Tracking:** OpenStreetMap campus handover zones, OTP handover codes, and animated order lifecycle tracking with email confirmations.
5. **Transparent Environmental Impact Ledger:** Tracks CO₂ avoided, water conserved, and student savings strictly from completed transactions (zero fabricated metrics).

## 4. System Architecture
- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS (Forest Green + Cream design tokens, Light & Dark themes), Framer Motion, Leaflet/React-Leaflet.
- **Backend APIs (Next.js Route Handlers):**
  - Auth & OTP: `/api/otp/send`, `/api/otp/verify`, `/api/otp/resend`, `/api/auth/forgot-password`, `/api/auth/reset-password`
  - Orders & Payments: `/api/orders/validate`, `/api/orders/confirm-email`, `/api/payments/razorpay/order`, `/api/payments/razorpay/verify`
  - ML Proxy & Stats: `/api/ml/predict`, `/api/ml/model-stats`
- **ML Microservice (`ml_service/`):** Python 3.13 + FastAPI + scikit-learn (`pn-pricing-ensemble-v2.5`).
- **Database & Auth:** Supabase PostgreSQL with Row Level Security (`supabase/schema.sql`, `supabase/migrations/`).
- **Email Delivery:** Nodemailer (Gmail SMTP) + Resend API fallback.

## 5. AI/ML Explanation
- **Models:** Weighted ensemble (`0.45 * RandomForestRegressor + 0.55 * GradientBoostingRegressor`) trained on `synthetic_campus_benchmark_v1` (2,400 samples; 80/20 train/test split).
- **Features:** Category, condition, demand level, original MSRP, age in months, accessories/packaging flags, and damage score.
- **Honest Provenance:** Responses clearly distinguish `ml_service` (live FastAPI scikit-learn ensemble) from `heuristic_fallback` (when the Python service is offline), and never fabricate CV wear percentages.

## 6. Database Architecture
Core tables in `supabase/schema.sql` and migrations (`20261204_upgrade_rls_and_eco.sql`, `20261209_national_upgrade.sql`):
- `users` / `institutions` / `verifications`
- `products` / `categories` / `carts` / `wishlists`
- `orders` / `payments` / `eco_transactions`
- `product_exchanges` / `swap_matches` / `reviews`
- `price_predictions` / `notifications` / `product_reports` / `admin_audit_logs`

## 7. Innovation Highlights
1. **Mutual Smart Swap Engine** with transparent 100-point compatibility breakdown.
2. **Honest AI Provenance** (separates live scikit-learn predictions, heuristic fallbacks, and explicit Demo Mode).
3. **Zero-Fabrication Eco Ledger** tied exclusively to completed orders and swaps.
4. **Campus-Scoped Discovery** synced with URL parameters and OpenStreetMap handover points.

## 8. Social & Environmental Impact
- Reduces student textbook & equipment spend by 40–60% per semester.
- Extends product lifecycle across graduating batches, avoiding virgin paper pulp CO₂ (1.54 kg CO₂/kg paper, EPN LCA) and electronics embodied carbon.

## 9. Revenue Model
- Nominal ₹20 platform/handover coordination fee per paid checkout.
- Optional institutional campus partnerships for zero-waste student orientation kits.
- Sponsored campus bookstore / sustainable stationery placements.

## 10. Scalability & Future Roadmap
- **Short-term:** Live Supabase Realtime chat sync, Razorpay webhook settlement, and real historical campus transaction retraining for the ML pipeline.
- **Medium-term:** Course-code & syllabus-aware semester bundle recommendations across 100+ Indian universities.
- **Long-term:** University NAAC/NIRF sustainability reporting exports.

---

## 5-Minute Live Hackathon Demo Flow
1. **0:00 – 1:00 | Campus Discovery (`/buy` & `/`):** Show Forest Green + Cream UI, select campus, filter by category/condition/price, and highlight URL-synced search.
2. **1:00 – 2:15 | AI Smart Sell (`/sell`):** Click **"Try a Demo"** (or upload an item), run the 5-step flow, and trigger AI price prediction showing min/recommended/max range and provenance.
3. **2:15 – 3:15 | Smart Swap (`/exchange`):** Show top mutual swap matches with the 5-factor compatibility breakdown, propose a swap, and show acceptance + post-completion star rating.
4. **3:15 – 4:15 | Checkout, Admin & Scooter Tracker (`/checkout`, `/admin`, `/orders`):** Complete checkout with server-side stock & payment verification, confirm the order as Admin (`admin@punarnova.in`), and watch the scooter rider advance to **Confirmed** while dispatching the buyer confirmation email.
5. **4:15 – 5:00 | Sustainability & Admin Analytics (`/sustainability`, `/admin`):** Show the zero-fabrication environmental impact ledger, shareable summary, and live ML benchmarks.
