-- ==============================================================================
-- PunarNova - Idempotent Seed Data for Testing (Admin + 2 Student Users)
-- Run after supabase/schema.sql in Supabase SQL Editor.
-- ==============================================================================

-- 1. Institutions
INSERT INTO institutions (id, name, type, code, email_domain, city, state, country, latitude, longitude, is_verified)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'Aditya University (Surampalem)', 'University', 'ADITYA', 'aditya.ac.in', 'Kakinada / Surampalem', 'Andhra Pradesh', 'India', 17.08940000, 82.06680000, TRUE),
  ('11111111-1111-4111-8111-111111111102', 'Indian Institute of Technology (IIT) Bombay', 'University', 'IITB', 'iitb.ac.in', 'Mumbai', 'Maharashtra', 'India', 19.13340000, 72.91330000, TRUE),
  ('11111111-1111-4111-8111-111111111103', 'University of Delhi (North Campus)', 'College', 'DU-NC', 'du.ac.in', 'New Delhi', 'Delhi', 'India', 28.69030000, 77.21320000, TRUE)
ON CONFLICT (code) DO NOTHING;

-- 2. Users (1 Admin + 2 Student Users)
INSERT INTO users (id, email, mobile_number, full_name, avatar_url, institution_id, role, is_mobile_verified, is_email_verified, seller_verification_status, bio, total_sales_count, total_purchases_count, carbon_saved_kg, money_saved_inr)
VALUES
  ('22222222-2222-4222-8222-222222222200', 'admin@punarnova.in', '+91 99999 88888', 'System Administrator', NULL, '11111111-1111-4111-8111-111111111101', 'admin', TRUE, TRUE, 'verified', 'Platform Administrator & Compliance Moderator', 0, 0, 0.00, 0.00),
  ('22222222-2222-4222-8222-222222222201', 'karri.student@aditya.ac.in', '+91 98765 43210', 'Karri Mohan Vamsi Reddy', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', '11111111-1111-4111-8111-111111111101', 'student', TRUE, TRUE, 'verified', 'Computer Science Scholar @ Aditya University.', 14, 8, 38.60, 9600.00),
  ('22222222-2222-4222-8222-222222222204', 'ananya.verma@iitb.ac.in', '+91 98111 22334', 'Ananya Verma', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80', '11111111-1111-4111-8111-111111111102', 'student', TRUE, TRUE, 'pending', 'Computer Science sophomore @ IIT Bombay.', 1, 2, 4.50, 1450.00)
ON CONFLICT (email) DO NOTHING;

-- 3. Student Verification Requests (including 1 Pending for Admin Review)
INSERT INTO user_verifications (id, user_id, document_type, document_url_encrypted, verified_legal_name, name_match_score, status, notes)
VALUES
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201', 'student_id_card', 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=600&auto=format&fit=crop&q=80', 'Karri Mohan Vamsi Reddy', 98.00, 'verified', 'Auto-verified institutional match'),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222204', 'student_id_card', 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=600&auto=format&fit=crop&q=80', 'Ananya K. Verma', 76.50, 'pending', 'Pending moderator review due to middle initial')
ON CONFLICT (id) DO NOTHING;

-- 4. Product Categories
INSERT INTO product_categories (id, name, slug, description, icon, sort_order)
VALUES
  ('44444444-4444-4444-8444-444444444403', 'Engineering Books', 'engineering-books', 'Computer Science, Mechanical, Electrical, Civil references', 'Cpu', 3),
  ('44444444-4444-4444-8444-444444444406', 'Calculators', 'calculators', 'Scientific, graphing and financial calculators', 'Calculator', 6),
  ('44444444-4444-4444-8444-444444444409', 'Drawing Instruments', 'drawing-instruments', 'Mini drafters, T-squares, compass sets and geometry boxes', 'Compass', 9)
ON CONFLICT (slug) DO NOTHING;

-- 5. Products
INSERT INTO products (id, seller_id, institution_id, category_id, title, description, brand, model_number, edition, author, isbn, subject, condition, original_price, selling_price, ai_estimated_price, min_suggested_price, max_suggested_price, ai_confidence_score, is_negotiable, is_exchange_available, pickup_location_notes, delivery_available, status, view_count, wishlist_count)
VALUES
  ('55555555-5555-4555-8555-555555555501', '22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', '44444444-4444-4444-8444-444444444406', 'Casio fx-991EX ClassWiz Scientific Calculator (552 Functions)', 'High-resolution LCD scientific calculator in mint condition.', 'Casio', 'fx-991EX', 'ClassWiz Edition', NULL, NULL, 'Engineering Mathematics / Physics', 'Like New', 1595.00, 750.00, 780.00, 700.00, 850.00, 96.50, TRUE, TRUE, 'Central Library Foyer or Cotton Bhavan Food Court', TRUE, 'available', 148, 23),
  ('55555555-5555-4555-8555-555555555504', '22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', '44444444-4444-4444-8444-444444444409', 'Omega Technical Mini Drafter with Stainless Steel Clamps & Pouch', 'Engineering drawing mini-drafter with dual scales and carrying pouch.', 'Omega', NULL, 'Professional EG Lab Set', NULL, NULL, 'Engineering Graphics / Drawing Lab', 'Excellent', 950.00, 420.00, 440.00, 380.00, 500.00, 97.00, FALSE, TRUE, 'Student Activity Center (SAC) or Cotton Bhavan', TRUE, 'available', 88, 12),
  ('55555555-5555-4555-8555-555555555507', '22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102', '44444444-4444-4444-8444-444444444403', 'Operating System Concepts - Silberschatz (10th Edition)', 'Clean spiral-bound international student edition for CS OS coursework.', 'Wiley', NULL, '10th Edition', 'Abraham Silberschatz, Peter B. Galvin', '978-1119320913', 'Computer Science / Operating Systems', 'Good', 1850.00, 790.00, 820.00, 720.00, 900.00, 91.00, TRUE, TRUE, 'IIT Bombay Central Library Entrance', TRUE, 'available', 74, 9)
ON CONFLICT (id) DO NOTHING;

-- 6. Product Images
INSERT INTO product_images (id, product_id, image_url, image_type, is_primary, display_order)
VALUES
  ('66666666-6666-4666-8666-666666666601', '55555555-5555-4555-8555-555555555501', 'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=600&auto=format&fit=crop&q=80', 'front_view', TRUE, 0),
  ('66666666-6666-4666-8666-666666666604', '55555555-5555-4555-8555-555555555504', 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&auto=format&fit=crop&q=80', 'front_view', TRUE, 0),
  ('66666666-6666-4666-8666-666666666607', '55555555-5555-4555-8555-555555555507', 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=600&auto=format&fit=crop&q=80', 'front_view', TRUE, 0)
ON CONFLICT (id) DO NOTHING;

-- 7. Orders & Order Items
INSERT INTO orders (id, order_number, buyer_id, seller_id, subtotal, delivery_fee, student_discount, total_amount, payment_method, payment_status, fulfillment_type, order_status)
VALUES
  ('77777777-7777-4777-8777-777777777701', 'PN-519044', '22222222-2222-4222-8222-222222222204', '22222222-2222-4222-8222-222222222201', 420.00, 0.00, 0.00, 440.00, 'upi', 'pending', 'hostel_delivery', 'created'),
  ('77777777-7777-4777-8777-777777777702', 'PN-482190', '22222222-2222-4222-8222-222222222201', '22222222-2222-4222-8222-222222222204', 790.00, 0.00, 0.00, 810.00, 'razorpay', 'completed', 'campus_handover', 'completed')
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, unit_price, quantity)
VALUES
  ('88888888-8888-4888-8888-888888888801', '77777777-7777-4777-8777-777777777701', '55555555-5555-4555-8555-555555555504', 420.00, 1),
  ('88888888-8888-4888-8888-888888888802', '77777777-7777-4777-8777-777777777702', '55555555-5555-4555-8555-555555555507', 790.00, 1)
ON CONFLICT (id) DO NOTHING;

-- 8. Product Exchange Proposal
INSERT INTO product_exchanges (id, requester_id, offered_product_id, target_product_id, owner_id, status, proposal_notes, exchange_location)
VALUES
  ('99999999-9999-4999-8999-999999999901', '22222222-2222-4222-8222-222222222204', '55555555-5555-4555-8555-555555555507', '55555555-5555-4555-8555-555555555501', '22222222-2222-4222-8222-222222222201', 'proposed', 'Happy to swap my Silberschatz OS textbook for your Casio fx-991EX!', 'Central Library Foyer')
ON CONFLICT (id) DO NOTHING;

-- 9. Safety Report for Admin Moderation
INSERT INTO product_reports (id, product_id, reporter_id, reason, details, status)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '55555555-5555-4555-8555-555555555507', '22222222-2222-4222-8222-222222222201', 'misleading_condition', 'Sample moderation report for admin testing.', 'pending')
ON CONFLICT (id) DO NOTHING;

-- 10. Notifications
INSERT INTO notifications (id, user_id, title, message, type, link_url, is_read)
VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222201', 'New Book Swap Proposal!', 'Ananya Verma proposed swapping Operating System Concepts for your Casio fx-991EX.', 'exchange_request', '/exchange', FALSE)
ON CONFLICT (id) DO NOTHING;
