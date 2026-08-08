-- ============================================================
-- Migration v3: Subscription Management System
-- Run after migration_v2_multitenant.sql
-- ============================================================

-- ── subscription_plans ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscription_plans (
    plan_id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    plan_name       VARCHAR(100) NOT NULL,
    plan_key        VARCHAR(50)  NOT NULL UNIQUE,
    price           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    duration_days   INT,                        -- NULL = ongoing monthly billing
    max_employees   INT,                        -- NULL = unlimited
    max_orders      INT,                        -- NULL = unlimited
    max_storage_gb  INT,                        -- NULL = unlimited
    active_status   TINYINT(1) NOT NULL DEFAULT 1,
    trial           TINYINT(1) NOT NULL DEFAULT 0,
    highlight       TINYINT(1) NOT NULL DEFAULT 0,
    features_text   TEXT,
    sort_order      INT NOT NULL DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sub_plans_active (active_status),
    INDEX idx_sub_plans_key    (plan_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Default plans ────────────────────────────────────────────
INSERT IGNORE INTO subscription_plans
    (plan_name, plan_key, price, duration_days, max_employees, max_orders, max_storage_gb,
     active_status, trial, highlight, sort_order, features_text)
VALUES
    ('Free Trial',    'FREE_TRIAL',    0.00,  15, 2,    10,  5,   1, 1, 0, 0,
     'Basic photo management\nUp to 2 employees\n5 GB storage\nEmail support'),
    ('Basic',         'BASIC',         999.00, 30, 5,   100, 50,  1, 0, 0, 1,
     'All Trial features\nUp to 5 employees\n50 GB storage\nPriority support\nInvoicing & billing'),
    ('Professional',  'PROFESSIONAL', 2499.00, 30, 15,  500, 200, 1, 0, 1, 2,
     'All Basic features\nUp to 15 employees\n200 GB storage\nCustom branding\nClient portal\nAnalytics dashboard'),
    ('Enterprise',    'ENTERPRISE',   4999.00, 30, NULL,NULL,NULL,1, 0, 0, 3,
     'All Professional features\nUnlimited employees\nUnlimited orders\nUnlimited storage\nDedicated support\nWhite labeling\nAPI access');

-- ── studio_subscriptions ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS studio_subscriptions (
    subscription_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    studio_id             BIGINT NOT NULL,
    plan_id               BIGINT NOT NULL,
    start_date            DATE   NOT NULL,
    end_date              DATE   NOT NULL,
    status                ENUM('ACTIVE','EXPIRED','TRIAL','SUSPENDED','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    payment_status        ENUM('PENDING','PAID','FAILED','REFUNDED')               NOT NULL DEFAULT 'PENDING',
    amount                DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    transaction_reference VARCHAR(200),
    admin_notes           TEXT,
    created_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ss_studio FOREIGN KEY (studio_id) REFERENCES studios(id)     ON DELETE CASCADE,
    CONSTRAINT fk_ss_plan   FOREIGN KEY (plan_id)   REFERENCES subscription_plans(plan_id) ON DELETE RESTRICT,
    INDEX idx_sub_studio_id (studio_id),
    INDEX idx_sub_status    (status),
    INDEX idx_sub_end_date  (end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ── Assign Free Trial to all existing studios (idempotent) ───
-- Only runs if a studio has no subscription yet.
INSERT INTO studio_subscriptions (studio_id, plan_id, start_date, end_date, status, payment_status, amount)
SELECT
    s.id,
    (SELECT plan_id FROM subscription_plans WHERE plan_key = 'FREE_TRIAL' LIMIT 1),
    CURDATE(),
    DATE_ADD(CURDATE(), INTERVAL 15 DAY),
    'TRIAL',
    'PAID',
    0.00
FROM studios s
WHERE s.id NOT IN (SELECT DISTINCT studio_id FROM studio_subscriptions);
