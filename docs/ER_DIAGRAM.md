# Entity Relationship Diagram

## Core Entities and Relationships

```
┌─────────────┐         ┌─────────────┐         ┌─────────────────┐
│    users    │────────>│  user_roles │<────────│     roles       │
│─────────────│  M:M   │─────────────│  M:M   │─────────────────│
│ id (PK)     │         │ user_id (FK)│         │ id (PK)         │
│ username    │         │ role_id (FK)│         │ name (ENUM)     │
│ email       │         └─────────────┘         └─────────────────┘
│ password    │
│ full_name   │
│ phone       │         ┌─────────────────────────────────────────────┐
│ enabled     │         │  ROLES: ADMIN | PHOTOGRAPHER | EDITOR |      │
└─────┬───────┘         │         CLIENT                              │
      │                 └─────────────────────────────────────────────┘
      │ 1
      │ ↓
      │  ┌─────────────┐    1:N    ┌─────────────────────────────────┐
      └─>│   clients   │──────────>│            orders               │
         │─────────────│           │─────────────────────────────────│
         │ id (PK)     │           │ id (PK)                         │
         │ name        │           │ order_number (UNIQUE)           │
         │ mobile      │           │ client_id (FK) ─────────────────│
         │ email       │           │ event_type (ENUM)               │
         │ address     │           │ event_date                      │
         │ city        │           │ location, venue                 │
         │ state       │           │ package_name                    │
         │ user_id(FK) │           │ total_amount                    │
         └─────────────┘           │ advance_amount                  │
                                   │ pending_amount                  │
                                   │ status (ENUM)                   │
                                   └────────────┬────────────────────┘
                                                │
                         ┌──────────────────────┼────────────────────────┐
                         │                      │                        │
                         ▼                      ▼                        ▼
              ┌──────────────────┐  ┌────────────────────┐  ┌──────────────────┐
              │    payments      │  │     expenses       │  │ order_photographers│
              │──────────────────│  │────────────────────│  │──────────────────│
              │ id (PK)          │  │ id (PK)            │  │ order_id (FK)    │
              │ order_id (FK)    │  │ order_id (FK)      │  │ user_id (FK)     │
              │ amount           │  │ category (ENUM)    │  └──────────────────┘
              │ payment_date     │  │ amount             │
              │ due_date         │  │ expense_date       │
              │ payment_mode     │  │ notes              │
              │ status (ENUM)    │  └────────────────────┘
              └──────────────────┘

                         ┌──────────────────────┐
                         │   workflow_statuses  │
                         │──────────────────────│
                         │ id (PK)              │
                         │ order_id (FK, UNIQUE)│ ← 1:1 with orders
                         │ current_stage (ENUM) │
                         │ *_completed_at       │
                         │ assigned_editor (FK) │
                         └──────────┬───────────┘
                                    │ 1:N
                                    ▼
                         ┌──────────────────────┐
                         │   workflow_notes     │
                         │──────────────────────│
                         │ id (PK)              │
                         │ workflow_status_id   │
                         │ stage (ENUM)         │
                         │ note (TEXT)          │
                         │ created_by           │
                         └──────────────────────┘

                         ┌──────────────────────┐
                         │       photos         │
                         │──────────────────────│
                         │ id (PK)              │
                         │ order_id (FK)        │ ← M:1 with orders
                         │ file_name            │
                         │ file_path            │
                         │ preview_path         │
                         │ photo_type (ENUM)    │
                         │ selected_by_client   │
                         │ marked_for_album     │
                         └──────────────────────┘

                         ┌──────────────────────┐
                         │       albums         │
                         │──────────────────────│
                         │ id (PK)              │
                         │ order_id (FK, UNIQUE)│ ← 1:1 with orders
                         │ album_size           │
                         │ total_sheets         │
                         │ printing_cost        │
                         │ vendor_name          │
                         │ status (ENUM)        │
                         │ delivery_date        │
                         └──────────────────────┘

                         ┌──────────────────────┐
                         │    notifications     │
                         │──────────────────────│
                         │ id (PK)              │
                         │ user_id (FK)         │
                         │ title                │
                         │ message              │
                         │ type (ENUM)          │
                         │ is_read              │
                         └──────────────────────┘
```

## Enum Types

| Enum               | Values |
|--------------------|--------|
| event_type         | WEDDING, ENGAGEMENT, PRE_WEDDING, BIRTHDAY, MATERNITY, CORPORATE, PORTRAIT, OTHER |
| order_status       | INQUIRY, CONFIRMED, SHOOT_COMPLETED, SELECTION_PENDING, EDITING, ALBUM_DESIGNING, PRINTING, DELIVERED, CANCELLED |
| payment_mode       | CASH, UPI, BANK_TRANSFER, CARD, CHEQUE, ONLINE |
| payment_status     | PENDING, PAID, OVERDUE, PARTIAL, CANCELLED |
| expense_category   | TRAVEL, FOOD, PRINTING, EDITING, EQUIPMENT, SALARY, MARKETING, FUEL, STUDIO_RENT, UTILITIES, SOFTWARE, OTHER |
| workflow_stage     | BOOKING_CONFIRMED → SHOOT_COMPLETED → PHOTOS_COPIED → UPLOADED_FOR_SELECTION → CLIENT_SELECTED_PHOTOS → SENT_FOR_EDITING → EDITING_COMPLETED → ALBUM_DESIGNING → PRINTING → DELIVERED |
| photo_type         | RAW, PREVIEW, SELECTED, EDITED, ALBUM, THUMBNAIL |
| album_status       | PENDING, DESIGNING, SENT_FOR_PRINTING, PRINTING, READY, DELIVERED |
| role_name          | ROLE_ADMIN, ROLE_PHOTOGRAPHER, ROLE_EDITOR, ROLE_CLIENT |
