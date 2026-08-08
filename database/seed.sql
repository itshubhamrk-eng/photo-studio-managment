-- ============================================================
-- Photography Studio — Seed Data
-- ============================================================

-- Roles (all values from Role.RoleName enum)
INSERT INTO roles (name) VALUES
    ('ROLE_SYSTEM_ADMIN'),
    ('ROLE_STUDIO_ADMIN'),
    ('ROLE_ADMIN'),
    ('ROLE_MANAGER'),
    ('ROLE_PHOTOGRAPHER'),
    ('ROLE_VIDEOGRAPHER'),
    ('ROLE_EDITOR'),
    ('ROLE_ALBUM_DESIGNER'),
    ('ROLE_ACCOUNTANT'),
    ('ROLE_FREELANCER'),
    ('ROLE_CLIENT')
ON CONFLICT (name) DO NOTHING;

-- Demo Studio (required FK for clients / orders / users)
INSERT INTO studios (studio_name, owner_name, email, mobile, city, state, status, subscription_plan, storage_limit_gb, storage_used_gb, created_at, updated_at)
VALUES (
    'Demo Photography Studio',
    'Studio Admin',
    'demo@photostudio.app',
    '9876543210',
    'Mumbai',
    'Maharashtra',
    'ACTIVE',
    'PROFESSIONAL',
    50,
    0,
    NOW(),
    NOW()
) ON CONFLICT (email) DO NOTHING;

-- Admin user (password: admin@123)
-- BCrypt hash of 'admin@123'
INSERT INTO users (username, email, password, full_name, phone, enabled, studio_id, is_studio_admin)
SELECT
    'admin',
    'admin@studio.com',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LsVKidvMbGm',
    'Studio Admin',
    '9876543210',
    TRUE,
    s.id,
    TRUE
FROM studios s WHERE s.email = 'demo@photostudio.app'
ON CONFLICT (username) DO NOTHING;

-- Assign STUDIO_ADMIN role
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.username = 'admin' AND r.name = 'ROLE_STUDIO_ADMIN'
ON CONFLICT DO NOTHING;

-- Photographer user (password: photo@123)
INSERT INTO users (username, email, password, full_name, phone, enabled)
VALUES (
    'photographer1',
    'photo1@studio.com',
    '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
    'Rajesh Kumar',
    '9876500001',
    TRUE
) ON CONFLICT (username) DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.username = 'photographer1' AND r.name = 'ROLE_PHOTOGRAPHER'
ON CONFLICT DO NOTHING;

-- Editor user (password: edit@123)
INSERT INTO users (username, email, password, full_name, phone, enabled)
VALUES (
    'editor1',
    'editor1@studio.com',
    '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
    'Priya Sharma',
    '9876500002',
    TRUE
) ON CONFLICT (username) DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r
WHERE u.username = 'editor1' AND r.name = 'ROLE_EDITOR'
ON CONFLICT DO NOTHING;

-- Sample Clients (studio_id references the demo studio)
INSERT INTO clients (studio_id, name, mobile, email, city, state, created_by)
SELECT s.id, c.name, c.mobile, c.email, c.city, c.state, 'admin'
FROM studios s,
     (VALUES
        ('Amit & Priya Sharma', '9876543001', 'amit.sharma@gmail.com', 'Mumbai',    'Maharashtra'),
        ('Rahul & Sneha Patel', '9876543002', 'rahul.patel@gmail.com', 'Pune',      'Maharashtra'),
        ('Vikram Singh',        '9876543003', 'vikram.singh@gmail.com','Bangalore', 'Karnataka'),
        ('Neha Gupta',          '9876543004', 'neha.gupta@gmail.com',  'Delhi',     'Delhi'),
        ('Suresh & Kavita Rao', '9876543005', 'suresh.rao@gmail.com',  'Hyderabad', 'Telangana')
     ) AS c(name, mobile, email, city, state)
WHERE s.email = 'demo@photostudio.app'
ON CONFLICT DO NOTHING;

-- Sample Orders (studio_id required — references the demo studio)
INSERT INTO orders (order_number, studio_id, client_id, event_type, event_date, location, package_name, total_amount, advance_amount, pending_amount, status, created_by)
SELECT 'ORD-2025-0001', s.id, c.id, 'WEDDING',     '2025-12-15', 'Grand Banquet Hall, Mumbai',         'Premium Wedding Package', 75000.00, 25000.00, 50000.00, 'CONFIRMED',       'admin'
FROM studios s JOIN clients c ON c.studio_id = s.id WHERE s.email = 'demo@photostudio.app' AND c.mobile = '9876543001'
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO orders (order_number, studio_id, client_id, event_type, event_date, location, package_name, total_amount, advance_amount, pending_amount, status, created_by)
SELECT 'ORD-2025-0002', s.id, c.id, 'ENGAGEMENT',  '2025-11-20', 'Hotel Taj, Pune',                    'Engagement Package',      35000.00, 15000.00, 20000.00, 'SHOOT_COMPLETED', 'admin'
FROM studios s JOIN clients c ON c.studio_id = s.id WHERE s.email = 'demo@photostudio.app' AND c.mobile = '9876543002'
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO orders (order_number, studio_id, client_id, event_type, event_date, location, package_name, total_amount, advance_amount, pending_amount, status, created_by)
SELECT 'ORD-2025-0003', s.id, c.id, 'PRE_WEDDING', '2025-10-05', 'Lalbagh Botanical Garden, Bangalore', 'Pre-Wedding Shoot',       25000.00, 10000.00, 15000.00, 'EDITING',         'admin'
FROM studios s JOIN clients c ON c.studio_id = s.id WHERE s.email = 'demo@photostudio.app' AND c.mobile = '9876543003'
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO orders (order_number, studio_id, client_id, event_type, event_date, location, package_name, total_amount, advance_amount, pending_amount, status, created_by)
SELECT 'ORD-2025-0004', s.id, c.id, 'BIRTHDAY',    '2025-09-10', 'Private Venue, Delhi',               'Birthday Package',        15000.00,  5000.00,  0.00,    'DELIVERED',       'admin'
FROM studios s JOIN clients c ON c.studio_id = s.id WHERE s.email = 'demo@photostudio.app' AND c.mobile = '9876543004'
ON CONFLICT (order_number) DO NOTHING;

-- Create workflow statuses for orders
INSERT INTO workflow_statuses (order_id, current_stage)
SELECT id, 'BOOKING_CONFIRMED' FROM orders WHERE order_number = 'ORD-2025-0001'
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO workflow_statuses (order_id, current_stage, shoot_completed_at)
SELECT id, 'SENT_FOR_EDITING', NOW() - INTERVAL '10 days'
FROM orders WHERE order_number = 'ORD-2025-0002'
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO workflow_statuses (order_id, current_stage, shoot_completed_at, photos_copied_at, sent_for_editing_at)
SELECT id, 'EDITING_COMPLETED', NOW() - '20 days'::interval, NOW() - '19 days'::interval, NOW() - '15 days'::interval
FROM orders WHERE order_number = 'ORD-2025-0003'
ON CONFLICT (order_id) DO NOTHING;

INSERT INTO workflow_statuses (order_id, current_stage, shoot_completed_at, delivered_at)
SELECT id, 'DELIVERED', NOW() - '30 days'::interval, NOW() - '2 days'::interval
FROM orders WHERE order_number = 'ORD-2025-0004'
ON CONFLICT (order_id) DO NOTHING;

-- Sample Payments
INSERT INTO payments (order_id, amount, payment_date, payment_mode, status, created_by)
SELECT id, 25000.00, CURRENT_DATE - 30, 'UPI', 'PAID', 'admin'
FROM orders WHERE order_number = 'ORD-2025-0001';

INSERT INTO payments (order_id, amount, due_date, status, created_by)
SELECT id, 50000.00, '2025-12-10', 'PENDING', 'admin'
FROM orders WHERE order_number = 'ORD-2025-0001';

INSERT INTO payments (order_id, amount, payment_date, payment_mode, status, created_by)
SELECT id, 15000.00, CURRENT_DATE - 25, 'CASH', 'PAID', 'admin'
FROM orders WHERE order_number = 'ORD-2025-0002';

-- Sample Expenses
INSERT INTO expenses (order_id, category, amount, expense_date, notes, created_by)
SELECT id, 'TRAVEL', 2500.00, CURRENT_DATE - 5, 'Travel to venue', 'admin'
FROM orders WHERE order_number = 'ORD-2025-0001';

INSERT INTO expenses (order_id, category, amount, expense_date, notes, created_by)
SELECT id, 'EDITING', 5000.00, CURRENT_DATE - 3, 'Editing charges', 'admin'
FROM orders WHERE order_number = 'ORD-2025-0002';

INSERT INTO expenses (category, amount, expense_date, notes, created_by, order_id)
VALUES ('EQUIPMENT', 15000.00, CURRENT_DATE - 60, 'New lens purchase', 'admin',
    (SELECT id FROM orders WHERE order_number = 'ORD-2025-0001'));
