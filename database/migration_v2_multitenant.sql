-- ============================================================
-- Photography Studio Pro — v2 Multi-Tenant Migration
-- Run ONCE on an existing single-tenant database
-- ============================================================

SET foreign_key_checks = 0;

-- ── 1. STUDIOS TABLE ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS studios (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    studio_name     VARCHAR(150) NOT NULL,
    owner_name      VARCHAR(100) NOT NULL,
    email           VARCHAR(100) NOT NULL UNIQUE,
    mobile          VARCHAR(20) NOT NULL,
    address         VARCHAR(255),
    city            VARCHAR(100),
    state           VARCHAR(50),
    logo_path       VARCHAR(500),
    status          ENUM('ACTIVE','SUSPENDED','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    subscription_plan ENUM('FREE','BASIC','PROFESSIONAL','ENTERPRISE') NOT NULL DEFAULT 'PROFESSIONAL',
    storage_limit_gb  INT NOT NULL DEFAULT 50,
    storage_used_gb   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by      VARCHAR(50),
    INDEX idx_studios_status (status),
    INDEX idx_studios_email (email)
) ENGINE=InnoDB;

-- ── 2. EMPLOYEES TABLE ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS employees (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    studio_id       BIGINT NOT NULL,
    user_id         BIGINT,
    employee_code   VARCHAR(30) NOT NULL UNIQUE,
    name            VARCHAR(100) NOT NULL,
    mobile          VARCHAR(20) NOT NULL,
    email           VARCHAR(100) NOT NULL,
    role            ENUM('MANAGER','PHOTOGRAPHER','VIDEOGRAPHER','EDITOR',
                         'ALBUM_DESIGNER','ACCOUNTANT','FREELANCER') NOT NULL,
    profile_photo   VARCHAR(500),
    joining_date    DATE,
    salary          DECIMAL(12,2),
    status          ENUM('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    notes           TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by      VARCHAR(50),
    FOREIGN KEY (studio_id) REFERENCES studios(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE SET NULL,
    INDEX idx_employees_studio (studio_id),
    INDEX idx_employees_user   (user_id),
    INDEX idx_employees_status (status)
) ENGINE=InnoDB;

-- ── 3. ADD studio_id TO EXISTING TABLES ─────────────────────

-- Insert a default studio for existing data
INSERT INTO studios (studio_name, owner_name, email, mobile, status)
VALUES ('Default Studio', 'Studio Admin', 'studio@studio.local', '0000000000', 'ACTIVE')
ON DUPLICATE KEY UPDATE studio_name = studio_name;

-- Capture the default studio id
SET @default_studio_id = (SELECT id FROM studios WHERE email = 'studio@studio.local' LIMIT 1);

-- users
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NULL,
    ADD COLUMN IF NOT EXISTS is_studio_admin TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE users
    ADD INDEX IF NOT EXISTS idx_users_studio (studio_id);

-- clients
ALTER TABLE clients
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NOT NULL DEFAULT 1;
UPDATE clients SET studio_id = @default_studio_id WHERE studio_id = 1;
ALTER TABLE clients
    ADD INDEX IF NOT EXISTS idx_clients_studio (studio_id),
    ADD CONSTRAINT fk_clients_studio
        FOREIGN KEY (studio_id) REFERENCES studios(id);

-- orders
ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NOT NULL DEFAULT 1;
UPDATE orders SET studio_id = @default_studio_id WHERE studio_id = 1;
ALTER TABLE orders
    ADD INDEX IF NOT EXISTS idx_orders_studio (studio_id),
    ADD CONSTRAINT fk_orders_studio
        FOREIGN KEY (studio_id) REFERENCES studios(id);

-- payments (isolated via order, but denormalise for fast queries)
ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NULL;
UPDATE payments p
  JOIN orders o ON p.order_id = o.id
  SET p.studio_id = o.studio_id
  WHERE p.studio_id IS NULL;
ALTER TABLE payments
    ADD INDEX IF NOT EXISTS idx_payments_studio (studio_id);

-- expenses
ALTER TABLE expenses
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NULL;
UPDATE expenses e
  LEFT JOIN orders o ON e.order_id = o.id
  SET e.studio_id = COALESCE(o.studio_id, @default_studio_id)
  WHERE e.studio_id IS NULL;
ALTER TABLE expenses
    ADD INDEX IF NOT EXISTS idx_expenses_studio (studio_id);

-- albums
ALTER TABLE albums
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NULL;
UPDATE albums a
  JOIN orders o ON a.order_id = o.id
  SET a.studio_id = o.studio_id
  WHERE a.studio_id IS NULL;
ALTER TABLE albums
    ADD INDEX IF NOT EXISTS idx_albums_studio (studio_id);

-- photos
ALTER TABLE photos
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NULL;
UPDATE photos ph
  JOIN orders o ON ph.order_id = o.id
  SET ph.studio_id = o.studio_id
  WHERE ph.studio_id IS NULL;
ALTER TABLE photos
    ADD INDEX IF NOT EXISTS idx_photos_studio (studio_id);

-- notifications
ALTER TABLE notifications
    ADD COLUMN IF NOT EXISTS studio_id BIGINT NULL;

-- ── 4. NEW ROLES ─────────────────────────────────────────────
INSERT IGNORE INTO roles (name) VALUES
    ('ROLE_SYSTEM_ADMIN'),
    ('ROLE_STUDIO_ADMIN'),
    ('ROLE_MANAGER'),
    ('ROLE_VIDEOGRAPHER'),
    ('ROLE_ALBUM_DESIGNER'),
    ('ROLE_ACCOUNTANT'),
    ('ROLE_FREELANCER');

-- ── 5. SYSTEM_ADMIN user ────────────────────────────────────
-- Default password: sysadmin@123  (BCrypt encoded below)
INSERT IGNORE INTO users (username, email, password, full_name, enabled, is_studio_admin)
VALUES (
    'sysadmin',
    'sysadmin@studioPro.com',
    '$2a$10$YmAhXDmUq4mBhGiH8blIYOVlV8F3N.qT7K9LjXQkRzE5Ot2qGMCni',
    'System Administrator',
    1,
    0
);

-- Assign ROLE_SYSTEM_ADMIN
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.username = 'sysadmin'
  AND r.name = 'ROLE_SYSTEM_ADMIN';

-- Assign existing admin user as STUDIO_ADMIN of default studio
UPDATE users
SET studio_id = @default_studio_id, is_studio_admin = 1
WHERE username = 'admin';

-- Assign ROLE_STUDIO_ADMIN to the existing admin
INSERT IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.username = 'admin'
  AND r.name = 'ROLE_STUDIO_ADMIN';

SET foreign_key_checks = 1;

-- ── Done ─────────────────────────────────────────────────────
SELECT 'Migration v2 (multi-tenant) completed successfully.' AS result;
