-- ============================================================
-- Photography Studio Management System — PostgreSQL Schema
-- Version: 1.0.0
-- ============================================================

-- Create database (run as superuser)
-- CREATE DATABASE photostudio_db;
-- \c photostudio_db

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- ROLES
-- ============================================================
CREATE TABLE IF NOT EXISTS roles (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id                     BIGSERIAL PRIMARY KEY,
    username               VARCHAR(50)  NOT NULL UNIQUE,
    email                  VARCHAR(100) NOT NULL UNIQUE,
    password               VARCHAR(255) NOT NULL,
    full_name              VARCHAR(100),
    phone                  VARCHAR(20),
    profile_picture        VARCHAR(255),
    enabled                BOOLEAN      NOT NULL DEFAULT TRUE,
    refresh_token          VARCHAR(500),
    password_reset_token   VARCHAR(255),
    password_reset_expiry  TIMESTAMP,
    created_at             TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email    ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- ============================================================
-- USER ROLES (many-to-many)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id),
    PRIMARY KEY (user_id, role_id)
);

-- ============================================================
-- CLIENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS clients (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    mobile     VARCHAR(20)  NOT NULL,
    email      VARCHAR(100),
    address    VARCHAR(255),
    city       VARCHAR(100),
    state      VARCHAR(50),
    pincode    VARCHAR(10),
    notes      TEXT,
    user_id    BIGINT       REFERENCES users(id),
    created_by VARCHAR(50),
    created_at TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_mobile ON clients(mobile);
CREATE INDEX idx_clients_email  ON clients(email);
CREATE INDEX idx_clients_name   ON clients USING gin(name gin_trgm_ops);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TYPE event_type_enum AS ENUM (
    'WEDDING','ENGAGEMENT','PRE_WEDDING','BIRTHDAY',
    'MATERNITY','CORPORATE','PORTRAIT','OTHER'
);

CREATE TYPE order_status_enum AS ENUM (
    'INQUIRY','CONFIRMED','SHOOT_COMPLETED','SELECTION_PENDING',
    'EDITING','ALBUM_DESIGNING','PRINTING','DELIVERED','CANCELLED'
);

CREATE TABLE IF NOT EXISTS orders (
    id              BIGSERIAL PRIMARY KEY,
    order_number    VARCHAR(20)       NOT NULL UNIQUE,
    client_id       BIGINT            NOT NULL REFERENCES clients(id),
    event_type      event_type_enum   NOT NULL,
    event_date      DATE              NOT NULL,
    location        VARCHAR(255),
    venue           VARCHAR(100),
    package_name    VARCHAR(100),
    total_amount    NUMERIC(12,2),
    advance_amount  NUMERIC(12,2),
    pending_amount  NUMERIC(12,2),
    status          order_status_enum NOT NULL DEFAULT 'INQUIRY',
    notes           TEXT,
    created_by      VARCHAR(50),
    created_at      TIMESTAMP         NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_client_id  ON orders(client_id);
CREATE INDEX idx_orders_event_date ON orders(event_date);
CREATE INDEX idx_orders_status     ON orders(status);

-- Order photographers (many-to-many)
CREATE TABLE IF NOT EXISTS order_photographers (
    order_id BIGINT NOT NULL REFERENCES orders(id)  ON DELETE CASCADE,
    user_id  BIGINT NOT NULL REFERENCES users(id),
    PRIMARY KEY (order_id, user_id)
);

-- ============================================================
-- PAYMENTS
-- ============================================================
CREATE TYPE payment_mode_enum AS ENUM (
    'CASH','UPI','BANK_TRANSFER','CARD','CHEQUE','ONLINE'
);

CREATE TYPE payment_status_enum AS ENUM (
    'PENDING','PAID','OVERDUE','PARTIAL','CANCELLED'
);

CREATE TABLE IF NOT EXISTS payments (
    id              BIGSERIAL PRIMARY KEY,
    order_id        BIGINT              NOT NULL REFERENCES orders(id),
    amount          NUMERIC(12,2)       NOT NULL,
    payment_date    DATE,
    due_date        DATE,
    payment_mode    payment_mode_enum,
    status          payment_status_enum NOT NULL DEFAULT 'PENDING',
    transaction_id  VARCHAR(100),
    receipt_number  VARCHAR(100),
    notes           TEXT,
    created_by      VARCHAR(50),
    created_at      TIMESTAMP           NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP           NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_order_id ON payments(order_id);
CREATE INDEX idx_payments_due_date ON payments(due_date);
CREATE INDEX idx_payments_status   ON payments(status);

-- ============================================================
-- EXPENSES
-- ============================================================
CREATE TYPE expense_category_enum AS ENUM (
    'TRAVEL','FOOD','PRINTING','EDITING','EQUIPMENT',
    'SALARY','MARKETING','FUEL','STUDIO_RENT','UTILITIES','SOFTWARE','OTHER'
);

CREATE TABLE IF NOT EXISTS expenses (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT                NOT NULL REFERENCES orders(id),
    category     expense_category_enum NOT NULL,
    amount       NUMERIC(12,2)         NOT NULL,
    expense_date DATE                  NOT NULL,
    notes        TEXT,
    receipt_path VARCHAR(255),
    created_by   VARCHAR(50),
    created_at   TIMESTAMP             NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMP             NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expenses_order_id ON expenses(order_id);
CREATE INDEX idx_expenses_date     ON expenses(expense_date);
CREATE INDEX idx_expenses_category ON expenses(category);

-- ============================================================
-- WORKFLOW STATUS
-- ============================================================
CREATE TYPE workflow_stage_enum AS ENUM (
    'BOOKING_CONFIRMED','SHOOT_COMPLETED','PHOTOS_COPIED',
    'UPLOADED_FOR_SELECTION','CLIENT_SELECTED_PHOTOS',
    'SENT_FOR_EDITING','EDITING_COMPLETED',
    'ALBUM_DESIGNING','PRINTING','DELIVERED'
);

CREATE TABLE IF NOT EXISTS workflow_statuses (
    id                       BIGSERIAL PRIMARY KEY,
    order_id                 BIGINT              NOT NULL UNIQUE REFERENCES orders(id),
    current_stage            workflow_stage_enum NOT NULL DEFAULT 'BOOKING_CONFIRMED',
    shoot_completed_at       TIMESTAMP,
    photos_copied_at         TIMESTAMP,
    uploaded_for_selection_at TIMESTAMP,
    client_selected_at       TIMESTAMP,
    sent_for_editing_at      TIMESTAMP,
    editing_completed_at     TIMESTAMP,
    album_designing_at       TIMESTAMP,
    printing_at              TIMESTAMP,
    delivered_at             TIMESTAMP,
    shoot_notes              TEXT,
    editing_notes            TEXT,
    album_notes              TEXT,
    delivery_notes           TEXT,
    assigned_editor_id       BIGINT REFERENCES users(id),
    stage_owner_id           BIGINT REFERENCES users(id),   -- null = default owner for the stage
    stage_due_date           DATE,                          -- null = default due date for the stage
    album_included           BOOLEAN,                       -- null = true
    backup_confirmed_at      TIMESTAMP,
    backup_confirmed_by      VARCHAR(50),
    created_at               TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Workflow Notes
CREATE TABLE IF NOT EXISTS workflow_notes (
    id                 BIGSERIAL PRIMARY KEY,
    workflow_status_id BIGINT              NOT NULL REFERENCES workflow_statuses(id),
    stage              workflow_stage_enum,
    note               TEXT                NOT NULL,
    created_by         VARCHAR(50),
    created_at         TIMESTAMP           NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PHOTOS
-- ============================================================
CREATE TYPE photo_type_enum AS ENUM (
    'RAW','PREVIEW','SELECTED','EDITED','ALBUM','THUMBNAIL'
);

CREATE TABLE IF NOT EXISTS photos (
    id                  BIGSERIAL PRIMARY KEY,
    order_id            BIGINT           NOT NULL REFERENCES orders(id),
    file_name           VARCHAR(255)     NOT NULL,
    file_path           VARCHAR(500)     NOT NULL,
    preview_path        VARCHAR(500),
    watermarked_path    VARCHAR(500),
    photo_type          photo_type_enum  NOT NULL,
    file_size           BIGINT,
    width               INTEGER,
    height              INTEGER,
    phash               BIGINT,
    sharpness_score     DOUBLE PRECISION,
    blurry              BOOLEAN          NOT NULL DEFAULT FALSE,
    duplicate_group_id  BIGINT,
    suggested_removal   BOOLEAN          NOT NULL DEFAULT FALSE,
    selected_by_client  BOOLEAN          NOT NULL DEFAULT FALSE,
    marked_for_album    BOOLEAN          NOT NULL DEFAULT FALSE,
    selection_order     INTEGER,
    client_comment      TEXT,
    uploaded_by         VARCHAR(50),
    created_at          TIMESTAMP        NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP        NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_photos_order_id         ON photos(order_id);
CREATE INDEX idx_photos_type             ON photos(photo_type);
CREATE INDEX idx_photos_selected         ON photos(selected_by_client);
CREATE INDEX idx_photos_suggested        ON photos(suggested_removal);
CREATE INDEX idx_photos_duplicate_group  ON photos(duplicate_group_id);

-- ============================================================
-- ALBUMS
-- ============================================================
CREATE TYPE album_status_enum AS ENUM (
    'PENDING','DESIGNING','SENT_FOR_PRINTING','PRINTING','READY','DELIVERED'
);

CREATE TABLE IF NOT EXISTS albums (
    id                     BIGSERIAL PRIMARY KEY,
    order_id               BIGINT            NOT NULL UNIQUE REFERENCES orders(id),
    album_size             VARCHAR(50),
    total_sheets           INTEGER,
    total_photos           INTEGER,
    printing_cost          NUMERIC(10,2),
    vendor_name            VARCHAR(100),
    vendor_contact         VARCHAR(100),
    status                 album_status_enum NOT NULL DEFAULT 'PENDING',
    sent_for_printing_date DATE,
    expected_delivery_date DATE,
    actual_delivery_date   DATE,
    tracking_number        VARCHAR(255),
    notes                  TEXT,
    album_type             VARCHAR(50),
    created_by             VARCHAR(50),
    created_at             TIMESTAMP         NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMP         NOT NULL DEFAULT NOW()
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TYPE notification_type_enum AS ENUM (
    'PAYMENT_DUE','EVENT_REMINDER','ALBUM_READY','SELECTION_PENDING',
    'EDITING_COMPLETE','ORDER_CONFIRMED','SUPPORT_TICKET','LEAD_INQUIRY',
    'HIGHLIGHT_REEL_READY','GENERAL'
);

CREATE TABLE IF NOT EXISTS notifications (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT                   REFERENCES users(id),
    title          VARCHAR(100)             NOT NULL,
    message        TEXT                     NOT NULL,
    type           notification_type_enum,
    is_read        BOOLEAN                  NOT NULL DEFAULT FALSE,
    reference_id   BIGINT,
    reference_type VARCHAR(50),
    created_at     TIMESTAMP                NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notif_user_id ON notifications(user_id);
CREATE INDEX idx_notif_read    ON notifications(is_read);

-- ============================================================
-- TRIGGERS — auto-update updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['users','clients','orders','payments','expenses',
        'workflow_statuses','photos','albums']
    LOOP
        EXECUTE format('CREATE TRIGGER trg_%s_updated_at
            BEFORE UPDATE ON %I
            FOR EACH ROW EXECUTE FUNCTION update_updated_at()', t, t);
    END LOOP;
END $$;
