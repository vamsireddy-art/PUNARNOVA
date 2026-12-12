-- ==============================================================================
-- PunarNova Database Cleanup & Audit Report (Review Before Running Deletes)
-- ==============================================================================

-- 1. Inspect duplicate user emails or phone numbers
SELECT email, COUNT(*) AS cnt FROM users GROUP BY email HAVING COUNT(*) > 1;
SELECT mobile_number, COUNT(*) AS cnt FROM users GROUP BY mobile_number HAVING COUNT(*) > 1;

-- 2. Inspect delisted/soft-deleted products that have no financial orders
SELECT p.id, p.title, p.status, p.seller_id, p.created_at
FROM products p
LEFT JOIN order_items oi ON oi.product_id = p.id
WHERE p.status = 'delisted' AND oi.id IS NULL;

-- 3. Inspect orphaned product_images
SELECT pi.id, pi.product_id, pi.image_url
FROM product_images pi
LEFT JOIN products p ON p.id = pi.product_id
WHERE p.id IS NULL;

-- 4. Inspect duplicate notifications
SELECT user_id, title, message, COUNT(*) AS cnt
FROM notifications
GROUP BY user_id, title, message
HAVING COUNT(*) > 1;

-- 5. Safe reviewable cleanup (uncomment only after verifying backup)
-- DELETE FROM products WHERE status = 'delisted' AND id NOT IN (SELECT product_id FROM order_items);
-- DELETE FROM product_images WHERE product_id NOT IN (SELECT id FROM products);
