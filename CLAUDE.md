# CLAUDE.md — Photography Studio Management System

> Single source of truth. Re-read at the start of every session. Update after every change.

---

## Project Overview

| Field | Value |
|---|---|
| **Name** | Photography Studio Management System (`photomgmt`) |
| **Purpose** | Full-stack SaaS platform for photography studios — orders, client delivery portal, billing, workflow tracking, equipment management, subscriptions |
| **Backend** | Spring Boot 3.3 · Java 17 · Spring Security (JWT) · Spring Data JPA |
| **Frontend** | Angular 18 · Angular Material · Tailwind CSS 4 · standalone components |
| **Database** | MySQL (local dev) · PostgreSQL (Docker deployment) |
| **Main App Class** | `PhotoStudioApplication.java` |
| **Base Package** | `com.studio.photomgmt` |

### Ports

| Service | Port | Notes |
|---|---|---|
| Backend | `8080` | context-path `/api` |
| Frontend (dev) | `4200` | `ng serve`, proxies `/api` → `8080` |
| Frontend (prod) | `80` | Nginx in Docker |
| PostgreSQL | `5432` | Docker only |
| pgAdmin | `5050` | Docker dev profile only |

---

## Architecture

```
photos-management-system/
├── backend/
│   └── src/main/java/com/studio/photomgmt/
│       ├── PhotoStudioApplication.java      ← entry point
│       ├── config/
│       │   ├── CorsConfig.java
│       │   ├── OpenApiConfig.java
│       │   ├── ScheduledTasks.java          ← cron jobs
│       │   └── SecurityConfig.java          ← JWT filter chain
│       ├── controller/                      ← 18 REST controllers
│       ├── dto/                             ← 16 DTO files (inner record/class groups)
│       ├── entity/                          ← 19 JPA entities
│       ├── exception/
│       │   ├── BusinessException.java
│       │   ├── DuplicateResourceException.java
│       │   ├── GlobalExceptionHandler.java
│       │   └── ResourceNotFoundException.java
│       ├── repository/                      ← 19 Spring Data repos
│       ├── security/
│       │   ├── JwtAuthenticationFilter.java
│       │   ├── JwtTokenProvider.java
│       │   ├── TenantContext.java           ← thread-local studio ID
│       │   └── UserDetailsServiceImpl.java
│       ├── service/                         ← 17 service classes
│       └── util/
│           ├── ApiResponse.java             ← standard wrapper
│           └── PageResponse.java
│
├── frontend/src/app/
│   ├── app.component.ts                     ← root; applies .dark-theme
│   ├── app.config.ts                        ← providers, interceptors, toastr
│   ├── app.routes.ts                        ← all routes + guards
│   ├── core/
│   │   ├── guards/                          ← auth.guard, role.guard, subscription.guard
│   │   ├── interceptors/                    ← auth, error, loading
│   │   └── services/                        ← api, auth, loading, subscription, theme
│   ├── layout/
│   │   ├── shell/                           ← authenticated page wrapper
│   │   ├── sidebar/                         ← role-aware nav sections
│   │   ├── navbar/                          ← top bar with sub-route resolution
│   │   └── bottom-nav/                      ← mobile pill nav (role-aware)
│   ├── modules/                             ← 20 lazy-loaded feature modules
│   └── shared/
│       ├── components/impersonation-banner/ ← shown during sys-admin impersonation
│       └── models/                          ← api, asset, auth, order, studio, subscription
│
├── database/
│   ├── schema.sql                           ← PostgreSQL DDL
│   ├── seed.sql                             ← default roles, system admin user
│   └── migration_v3_subscriptions.sql       ← subscription tables + plan seeds
│
├── docker/
│   ├── Dockerfile.backend
│   └── Dockerfile.frontend
├── docker-compose.yml                       ← postgres + backend + frontend + pgadmin
├── .env.example                             ← env var template
└── start-all.bat / start-backend.bat / start-frontend.bat
```

---

## Database Note

`application.yml` configures **MySQL** by default (driver: `com.mysql.cj.jdbc.Driver`, dialect: `MySQLDialect`).  
`docker-compose.yml` and `schema.sql` target **PostgreSQL**.  
The two modes are separate deployment paths — do not mix them without also changing the driver class and Hibernate dialect.

---

## All 20 Entities

### Core Multi-tenancy

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **Studio** | `studios` | `studioName`, `ownerName`, `email`, `mobile`, `address`, `city`, `state`, `logoPath`, `gstNumber`, `panNumber`; status: ACTIVE/SUSPENDED/INACTIVE; subscriptionPlan: FREE/BASIC/PROFESSIONAL/ENTERPRISE; `storageLimitGb`, `storageUsedGb` |
| **User** | `users` | `username`, `email`, `password`, `fullName`, `phone`, `profilePicture`, `enabled`; `studio` FK (null for SYSTEM_ADMIN); `isStudioAdmin`; `roles` (M2M); `refreshToken`, `passwordResetToken/Expiry` |
| **Role** | `roles` | `name` (ROLE_SYSTEM_ADMIN, ROLE_STUDIO_ADMIN, ROLE_ADMIN, ROLE_MANAGER, ROLE_PHOTOGRAPHER, ROLE_VIDEOGRAPHER, ROLE_EDITOR, ROLE_ALBUM_DESIGNER, ROLE_ACCOUNTANT, ROLE_FREELANCER, ROLE_CLIENT) |

### Studio Operations

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **Client** | `clients` | `name`, `mobile`, `email`, `address`, `city`, `state`, `pincode`, `notes`; optional `user` link for portal access; `orders` (1-M) |
| **PhotographyPackage** | `photography_packages` | Studio-level package catalog; `name`, `eventType` (nullable = any), `description`, `deliverables`, `durationLabel`, `price`, `advanceAmount`, `active`, `sortOrder`. Not FK-linked to Order — used to quick-fill `Order.packageName`/`totalAmount`/`advanceAmount` at booking time |
| **Employee** | `employees` | `employeeCode`, `name`, `mobile`, `email`, `salary`, `joiningDate`, `profilePhoto`; role: MANAGER/PHOTOGRAPHER/VIDEOGRAPHER/EDITOR/ALBUM_DESIGNER/ACCOUNTANT/FREELANCER; status: ACTIVE/INACTIVE; linked 1-1 to `User` |
| **Order** | `orders` | `orderNumber` (unique), `eventType` (WEDDING/ENGAGEMENT/PRE_WEDDING/BIRTHDAY/MATERNITY/CORPORATE/PORTRAIT/OTHER), `eventDate`, `location`, `venue`, `packageName`, `totalAmount`/`advanceAmount`/`pendingAmount`; status: INQUIRY→CONFIRMED→SHOOT_COMPLETED→SELECTION_PENDING→EDITING→ALBUM_DESIGNING→PRINTING→DELIVERED/CANCELLED; `photographers` (M2M User); links: `payments`, `expenses`, `workflowStatus` (1-1), `album` (1-1) |
| **Payment** | `payments` | `amount`, `paymentDate`, `dueDate`; mode: CASH/UPI/BANK_TRANSFER/CARD/CHEQUE/ONLINE; status: PENDING/PAID/OVERDUE/PARTIAL/CANCELLED; `transactionId`, `receiptNumber` |
| **Expense** | `expenses` | `category` (TRAVEL/FOOD/PRINTING/EDITING/EQUIPMENT/SALARY/MARKETING/FUEL/STUDIO_RENT/UTILITIES/SOFTWARE/OTHER), `amount`, `expenseDate`, `receiptPath`; `order` nullable (studio-level expenses have no order) |
| **Photo** | `photos` | `fileName`, `filePath`, `previewPath`, `watermarkedPath`, `folder` (optional event-part label, e.g. Haldi — client-selection tabs); type: RAW/PREVIEW/SELECTED/EDITED/ALBUM/THUMBNAIL; `fileSize`, `width`, `height`; `selectedByClient`, `markedForAlbum`, `selectionOrder`, `clientComment` |
| **Album** | `albums` | 1-1 with Order; `albumSize`, `totalSheets`, `totalPhotos`, `printingCost`, `vendorName/Contact`, `trackingNumber`, `albumType`; status: PENDING/DESIGNING/SENT_FOR_PRINTING/PRINTING/READY/DELIVERED |
| **WorkflowStatus** | `workflow_statuses` | 1-1 with Order; `currentStage` (10 steps, see below); per-stage timestamps; `shootNotes`, `editingNotes`, `albumNotes`, `deliveryNotes`; `assignedEditor` (User FK); `stageOwner` (User FK) / `stageDueDate` = per-booking overrides for the current stage only (null = default, cleared on every move); `albumIncluded` (null = true); `backupConfirmedAt`/`backupConfirmedBy` |
| **WorkflowNote** | `workflow_notes` | Notes thread on a WorkflowStatus |
| **Notification** | `notifications` | Studio/user-scoped notifications |
| **Attendance** | `attendance` | Per-employee daily attendance; `employee` FK, `date`, status: PRESENT/ABSENT/HALF_DAY/LEAVE/HOLIDAY; `checkInTime`/`checkOutTime`, `notes`, `markedBy`; unique per `(employee_id, attendance_date)` |
| **PhotoSelectionSession** | `photo_selection_sessions` | Client photo selection for one Order (`order_id` unique FK); `accessKey` (random 32-char, in share link), `pin` (6-digit, readable so studio can re-share), `maxSelection` (null = unlimited), `active`, status: OPEN/SUBMITTED, `submittedAt`, `tokenVersion` (bumped on new PIN → old client tokens die), `failedAttempts`/`lockedUntil` (5 wrong PINs → 15-min lock) |
| **Invoice** | `invoices` | GST tax invoice, one per Order (`order_id` unique FK); `invoiceNumber` (`INV-{studioId}-{year}-{seq}`, unique), `invoiceDate`, `gstPercent`, `taxableAmount` (= `Order.totalAmount`), `cgstAmount`/`sgstAmount` (same-state as studio) or `igstAmount` (different state), `totalAmount` |

### Workflow Stages (10 steps in order)
`BOOKING_CONFIRMED(1)` → `SHOOT_COMPLETED(2)` → `PHOTOS_COPIED(3)` → `UPLOADED_FOR_SELECTION(4)` → `CLIENT_SELECTED_PHOTOS(5)` → `SENT_FOR_EDITING(6)` → `EDITING_COMPLETED(7)` → `ALBUM_DESIGNING(8)` → `PRINTING(9)` → `DELIVERED(10)`

**`Order.status` and `WorkflowStatus.currentStage` change only through `WorkflowService`**, always together. Never set either one directly elsewhere. Task names, default due days, stage↔status mapping and expected payment percentages live in `service/WorkflowRules.java`.

### Asset Management

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **Asset** | `assets` | `assetCode`, `assetName`; category: CAMERA/LENS/DRONE/GIMBAL/COMPUTER/STORAGE_DEVICE/LIGHTING_EQUIPMENT/AUDIO_EQUIPMENT/ACCESSORIES/OFFICE_EQUIPMENT/OTHER; `brand`, `model`, `serialNumber`, `purchaseDate/Price`, `warrantyExpiryDate`, `vendorName`, `qrCodeData`; assetStatus: AVAILABLE/ASSIGNED/UNDER_REPAIR/LOST/DAMAGED/RETIRED; assetCondition: EXCELLENT/GOOD/AVERAGE/POOR |
| **AssetAssignment** | `asset_assignments` | Links Asset → Employee |
| **AssetMaintenance** | `asset_maintenances` | Maintenance history per Asset |

### AI Highlight Reels (video)

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **VideoClip** | `video_clips` | Order-scoped raw event footage; `fileName`, `filePath`, `durationSeconds` (ffprobe), `fileSize`. Source material for reel generation. |
| **MusicTrack** | `music_tracks` | Studio-scoped reusable background-music library (mirrors `PhotographyPackage`'s studio-catalog pattern); `trackName`, `filePath`, `durationSeconds`, `active`, `sortOrder` |
| **HighlightReel** | `highlight_reels` | One generation job/result per request; order-scoped; status: QUEUED/PROCESSING/COMPLETED/FAILED; `targetDurationSeconds`, `musicTrack` FK nullable (null = keep original synced audio), `outputFilePath`, `actualDurationSeconds`, `errorMessage`, `requestedBy` |

### Subscription & Audit

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **SubscriptionPlanEntity** | `subscription_plans` | `planName`, `planKey` (FREE_TRIAL/BASIC/PROFESSIONAL/ENTERPRISE), `price`, `durationDays`, `maxEmployees`, `maxOrders`, `maxStorageGb`, `activeStatus`, `trial`, `highlight`, `featuresText`, `sortOrder` |
| **StudioSubscription** | `studio_subscriptions` | `studio` FK, `plan` FK (eager), `startDate`, `endDate`; status: ACTIVE/EXPIRED/TRIAL/SUSPENDED/CANCELLED; paymentStatus: PENDING/PAID/FAILED/REFUNDED; `amount`, `transactionReference`, `adminNotes` |
| **ImpersonationAuditLog** | `impersonation_audit_logs` | Tracks every System Admin → Studio impersonation session |

---

## All 20 Controllers (base path `/api`)

| Controller | Endpoint Prefix | Notes |
|---|---|---|
| AuthController | `/auth` | login, register, refresh, forgot/reset password |
| ClientController | `/clients` | CRUD + search |
| PackageController | `/packages` | Studio-level package CRUD; `GET /packages/active` for pickers; create/update need MANAGER+, delete needs ADMIN+ |
| AttendanceController | `/attendance` | Daily roster/mark/stats + monthly history need MANAGER+; `GET /attendance/my` open to any authenticated employee; delete needs ADMIN+ |
| OrderController | `/orders` | CRUD + status transitions |
| PaymentController | `/payments` | CRUD + overdue query |
| ExpenseController | `/expenses` | CRUD + category filter |
| PhotoController | `/photos` | Upload, preview, select, delete; `/photos/preview/**` is public |
| WorkflowController | `/workflow` | `GET /tasks?mine=`, `GET /team`, `GET /order/{id}`, `PATCH /order/{id}/advance`, `PATCH /order/{id}/move-back`, `POST /order/{id}/confirm`, `POST /order/{id}/backup`, `PATCH /order/{id}/plan` |
| AlbumController | `/albums` | List/stats/get/update; Album row auto-created by `OrderService` when order hits `ALBUM_DESIGNING` |
| EmployeeController | `/employees` | CRUD; role-gated per HTTP verb |
| DashboardController | `/dashboard` | KPI aggregates (role-aware) |
| FileController | `/files` | Static file serving (public) |
| AssetController | `/assets` | Equipment CRUD |
| AssetAssignmentController | `/assets/assignments` | Assign/return |
| AssetMaintenanceController | `/assets/maintenance` | Log maintenance |
| VideoClipController | `/video-clips` | Raw event footage upload/list/delete for an order — source material for highlight reels |
| MusicTrackController | `/music-tracks` | Studio-level reusable background-music library CRUD; `GET /music-tracks/active` for pickers |
| HighlightReelController | `/highlight-reels` | `POST /highlight-reels/generate/{orderId}` queues an async ffmpeg job (202 Accepted); `GET /highlight-reels/{id}` is the poll target |
| StudioController | `/studios` | Admin studio management |
| SubscriptionPlanController | `/subscription-plans` | Plan CRUD (mutations need SYSTEM_ADMIN via `@PreAuthorize`) |
| StudioSubscriptionController | `/subscriptions` | Status, usage, history, admin mutations |
| SystemAdminController | `/system-admin` | Platform-level stats, impersonation |
| ImpersonationController | *(part of system-admin)* | Start/exit impersonation |
| IntegrationController | `/integrations/google-drive` | Per-studio Google Drive OAuth connect/status/disconnect; `GET /callback` is the only public route in the app (Google's redirect) |
| PhotoSelectionController | `/photo-selection/order/{orderId}` | Studio side of client selection: GET (null when not set up), POST create (idempotent), PUT settings (limit/active), `/regenerate-pin`, `/unlock`, `/selected`, `/download-link` (5-min token URL for the ZIP); mutations gated SYSTEM_ADMIN/STUDIO_ADMIN/ADMIN/MANAGER/PHOTOGRAPHER/VIDEOGRAPHER/EDITOR |
| PublicPhotoSelectionController | `/public/selection` | **Public.** `GET /{key}`, `POST /{key}/verify` (PIN → token), then with `X-Selection-Token` header: `GET /{key}/gallery`, `PUT /{key}/photos/{id}/select|comment`, `POST /{key}/submit`; `GET /download/{token}` streams the studio's selection ZIP |
| InvoiceController | `/invoices` | GST tax invoice generate/fetch/PDF-download for an order; MANAGER+/ACCOUNTANT gated |

---

## Security Rules (`SecurityConfig.java`)

```
PUBLIC (no auth):
  /auth/**
  /files/**
  /v3/api-docs/**  /swagger-ui/**  /swagger-ui.html
  /actuator/health
  GET /photos/preview/**      ← client photo preview link
  GET /integrations/google-drive/callback  ← Google's OAuth redirect (studio identity via signed `state`, not JWT)
  /public/selection/**        ← client photo selection; access = link key + 6-digit PIN → scoped token in X-Selection-Token

ROLE_SYSTEM_ADMIN only:
  /system-admin/**

SYSTEM_ADMIN | STUDIO_ADMIN | ADMIN:
  /studios/**

Authenticated (role refinement via @PreAuthorize):
  /subscription-plans/**
  /subscriptions/**

Employee CRUD — role-gated per verb:
  GET/POST/PUT  → SYSTEM_ADMIN, STUDIO_ADMIN, ADMIN, MANAGER
  DELETE        → SYSTEM_ADMIN, STUDIO_ADMIN, ADMIN

Everything else → any authenticated user
```

Not signed in → **401**; signed in without the right role → **403**. Disabled users are rejected even with a valid token.
Public sign-up never accepts roles: it creates an account with no studio, and `TenantContext` answers 403 on all studio data for it.
Money endpoints (payments, expenses, finance figures) need a finance role; see `TenantContext.canSeeFinance()` and `FINANCE` / `MANAGEMENT` / `STUDIO_ADMIN` in `app.routes.ts`.

Session policy: **STATELESS** (no HTTP session, JWT only).
**Purpose tokens**: JWTs carrying a `purpose` claim (`photo-selection`, `selection-download`, Drive `drive-connect` state) are single-purpose and are **ignored by `JwtAuthenticationFilter`** — they can never log anyone in. Client selection tokens travel in `X-Selection-Token`, never `Authorization`.  
Password encoder: `BCryptPasswordEncoder`.

---

## Frontend Module Map

| Route | Module / Component | Guard(s) |
|---|---|---|
| `/auth/*` | auth module (login, register, forgot-password, reset-password?token=) | — |
| `/dashboard` | dashboard.component | authGuard |
| `/clients/*` | clients module | authGuard + subscriptionGuard |
| `/packages/*` | packages module | authGuard + subscriptionGuard |
| `/orders/*` | orders module | authGuard + subscriptionGuard |
| `/payments` | payments.component (`?orderId=` opens the form for that booking) | authGuard + roleGuard(FINANCE) + subscriptionGuard |
| `/expenses` | expenses.component | authGuard + roleGuard(FINANCE) + subscriptionGuard |
| `/workflow` | workflow-list.component | authGuard + subscriptionGuard |
| `/photos/*` | photos module | authGuard + subscriptionGuard |
| `/albums` | albums.component | authGuard + subscriptionGuard |
| `/calendar` | calendar.component (FullCalendar) | authGuard + subscriptionGuard |
| `/reports` | reports.component | authGuard + roleGuard(ADMIN/STUDIO_ADMIN/SYSTEM_ADMIN) + subscriptionGuard |
| `/employees/*` | employees module | authGuard |
| `/attendance` | attendance.component | authGuard |
| `/vendors` | vendors.component | authGuard |
| `/tasks` | tasks.component | authGuard |
| `/assets/*` | assets module | authGuard |
| `/settings` | settings.component | authGuard |
| `/subscription` | subscription.component | authGuard (no subscriptionGuard — always reachable) |
| `/system-admin/*` | system-admin module | authGuard + roleGuard(SYSTEM_ADMIN) |
| `/client-portal/*` | client-portal module | — (public; legacy, its API calls need a staff login so it doesn't work for real clients — kept by request; nothing in the app links to it any more) |
| `/select/:key` | photo-selection/client-selection.component | — (public; code-protected client photo selection) |

---

## Core Services & Models

### `AuthService` (`core/services/auth.service.ts`)
- localStorage keys: `studio_token`, `studio_refresh`, `studio_user`, `studio_impersonation`
- Angular signals: `currentUser`, `impersonation`
- Impersonation: `startImpersonation()` swaps token + user; `exitImpersonation()` restores original session
- Helper booleans: `isSystemAdmin()`, `isStudioAdmin()`, `isAdmin()`, `isManager()`, `isPhotographer()`, `isEditor()`, `isAccountant()`, `isClient()`, etc.

### `AuthResponse` model (`shared/models/auth.models.ts`)
Contains `accessToken`, `refreshToken`, `roles`, `studioId`, `studioName`, `isSystemAdmin`, `isStudioAdmin`, plus subscription fields: `subscriptionStatus`, `subscriptionPlan`, `subscriptionExpiry`, `subscriptionDaysLeft`, `showTrialBanner`, `showExpiryWarning`, `subscriptionBlocked`.

### Interceptors (`app.config.ts`)
Order applied: `authInterceptor` → `loadingInterceptor` → `errorInterceptor`

### `environment.ts`
`apiUrl: '/api'` — Angular dev server proxies this to `localhost:8080/api`.

---

## Scheduled Tasks (`ScheduledTasks.java`)

| Cron | Time | What it does |
|---|---|---|
| `0 0 9 * * *` | 09:00 daily | Event reminder emails to clients whose shoot is tomorrow (skips cancelled orders) |
| `0 0 10 * * *` | 10:00 daily | Mark due payments OVERDUE; email each client once per payment |
| `0 5 0 * * *` | 00:05 daily | Expire subscriptions past their `endDate` |
| `0 0 8 * * *` | 08:00 daily | Expiry warning emails (30/15/7/3/1 days before) |

---

## Design System (Frontend `styles.scss`)

2026 Premium SaaS aesthetic:

| Token / Class | Purpose |
|---|---|
| `--c-bg`, `--c-surface`, `--c-border` | Layout background/surface/border colors |
| `--brand`, `--brand-light`, `--brand-dark` | Brand gradient vars |
| `.glass` | Glassmorphism card (backdrop-filter blur) |
| `.card`, `.card-3d` | Standard card; 3D hover-lift variant |
| `.bg-mesh` | Mesh gradient background |
| `.btn-primary`, `.btn-secondary` | Styled buttons |
| `.badge`, `.status-*` | Pill badges; status color variants |
| `.empty-state` | Zero-data placeholder block |
| `.skeleton` | Loading shimmer placeholder |
| `.timeline-v` | Vertical timeline (workflow) |
| `.masonry-grid` | CSS masonry for photo gallery |

| `.page-wrapper`, `.page-header`, `.page-actions`, `.back-link` | Page frame: every screen uses these |
| `.stats-grid`, `.stat-card`, `.data-table`, `.table-scroll`, `.modal-*` | Shared page parts, defined once in `styles.scss` |
| `.tone` + `--tone` | Coloured pill whose text stays readable in light and dark |
| `--*-text` tokens | Text-safe version of each status colour; plain `--success` etc. are for fills |
| `<app-field-error>` | Validation message under a form field |
| `<app-coming-soon>` | Placeholder for modules that are not built |

Dates are `d MMM y`; amounts use the `en-IN` locale (₹3,20,000).

**Dark mode**: `.dark-theme` class on `document.body`. `ThemeService` applies it on init; toggle stored in `localStorage('studio_theme')`.

---

## Dashboard — Three Distinct UX by Role

### `ROLE_SYSTEM_ADMIN` → `/system-admin/dashboard`
- 10 KPI cards (2 rows, 5-col grid): studios breakdown + platform metrics
- 2 charts: Studio Growth Trend (line) + Monthly Revenue Trend (bar)
- Studio status table with user activity progress bar
- Subscription plan distribution + storage gauge
- 8 Quick Access cards
- Login redirects directly to `/system-admin/dashboard`

### `ROLE_STUDIO_ADMIN` → `/dashboard`
- Row 1 (5 KPIs): Today's Shoots, Upcoming Events, Pending Payments, Pending Deliveries, Active Projects
- Row 2 (5 KPIs): Monthly Revenue, Expenses, Profit, Client Selections Pending, Albums In Progress
- Horizontal Workflow Pipeline (7 stages with counts)
- Revenue chart + Team Overview sidebar + Calendar Snapshot + Recent Payments
- Subscription Widget in right column

### Employee roles → `/dashboard` (role-aware rendering)
- 4 KPIs: Assigned Projects, Upcoming Shoots, Pending Tasks, Deadlines This Week
- Role-appropriate Quick Actions (no admin/finance links)
- My Upcoming Shoots

### Account without a studio → `/dashboard`
- One card explaining that a studio admin must add them; the menu shows only Dashboard and Profile

---

## Subscription System

### Plans (seeded by `SubscriptionPlanService` on `@PostConstruct`)
`FREE_TRIAL` → `BASIC` → `PROFESSIONAL` → `ENTERPRISE`

### Limit Enforcement (backend)
`StudioSubscriptionService` exposes: `enforceEmployeeLimit()`, `enforceOrderLimit()`, `enforceStorageLimit()`

### Frontend Guard
`subscriptionGuard` reads `subscriptionBlocked` from stored `AuthResponse`. If blocked → redirects to `/subscription`.

### System Admin Subscription Page (`/system-admin/subscriptions`)
- Plan CRUD (table + edit panel)
- Active subscriptions table with filter
- Expiring tab
- Extend / suspend panels

---

## Impersonation (System Admin Feature)

System Admin can "become" any Studio Admin for support/debugging:
1. POST `/system-admin/impersonate/{studioId}` → returns `ImpersonationResponse` with a scoped token
2. Frontend `AuthService.startImpersonation()` swaps the active JWT and updates `currentUser` signal
3. `ImpersonationBanner` component is displayed while active
4. `AuthService.exitImpersonation()` restores the original session
5. Every impersonation session is logged to `ImpersonationAuditLog`

---

## Default Credentials

Seeded by `DataInitializer` on every startup (safe to re-run):

| Username | Password | Role | Redirects to |
|---|---|---|---|
| sysadmin | sysadmin@123 | SYSTEM_ADMIN | `/system-admin/dashboard` |
| admin | admin@123 | STUDIO_ADMIN | `/dashboard` |

`photographer1` / `editor1` exist only in `seed.sql` (Docker PostgreSQL).

---

## Start Commands

> **ffmpeg required for highlight reel generation**: `brew install ffmpeg` on Mac before running the backend locally. Without it, reel generation jobs fail gracefully (status `FAILED`) rather than crashing.

```bash
# Local dev (MySQL must be running)
cd backend && mvn spring-boot:run
cd frontend && ng serve

# Full Docker stack (PostgreSQL)
docker-compose up -d

# With pgAdmin
docker-compose --profile dev up -d
```

---

## API Reference Endpoints
- Swagger UI: `http://localhost:8080/api/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/api/v3/api-docs`
- Health: `http://localhost:8080/api/actuator/health`

---

## Key Coding Conventions

- **All entities**: Lombok `@Getter @Setter @Builder @NoArgsConstructor @AllArgsConstructor`; enums stored as `STRING`; `@CreationTimestamp` / `@UpdateTimestamp` for auditing
- **Enums as inner classes**: defined inside the entity class that owns them
- **ApiResponse<T>** wraps all controller responses (`.success`, `.data`, `.message`)
- **Multi-tenancy**: always filter by `studio_id` in service layer; `TenantContext` holds it for the current request thread
- **Angular**: all components are standalone; routes use `loadComponent` / `loadChildren`; no NgModules
- **Cache**: Caffeine (`maximumSize=500, expireAfterWrite=600s`) for backend; configured in `application.yml`
- **File storage**: pluggable via `storage.type` (local | aws); max upload 100MB file / 500MB request
- **Toastr**: bottom-right, 3s, no duplicates, progress bar
- **Locale**: `MAT_DATE_LOCALE = 'en-IN'`

---

## Known Issues / Watch-outs

1. **DB driver mismatch**: `application.yml` hardcodes MySQL driver + dialect; Docker uses PostgreSQL. Switching deployment modes requires changing both `datasource.driver-class-name` and `jpa.properties.hibernate.dialect`.
2. **`Expense.studioId`**: stored as a plain `Long` column (not a FK relationship) — inconsistent with other tenant FKs.
3. **`Studio.subscriptionPlan`**: an inline enum on Studio entity (FREE/BASIC/PROFESSIONAL/ENTERPRISE) that duplicates the separate `SubscriptionPlanEntity` table — they must be kept in sync.
4. **Highlight reel storage is local-disk only, no S3/cloud backing**: raw video clips + rendered reels can be large; on an ephemeral Render/Docker disk this is a real production storage constraint, same category as the DB driver mismatch above. Not fixed — flagging for when it becomes a problem.
5. **ffmpeg/ffprobe is a new system dependency**: required for highlight reel generation (video clip duration probing, frame extraction, segment assembly). Installed via `apk add ffmpeg` in `Dockerfile.backend` (Alpine); local dev needs it installed separately (`brew install ffmpeg` on Mac). If missing, reel generation jobs fail gracefully (`HighlightReel.status = FAILED` with an error message) rather than crashing the app.

---

## Session Log

### 2026-12-24 — Connected workflow, tasks and late work (parts 1 and 2 of the owner's plan)
Design note: `docs/superpowers/specs/2026-12-24-connected-workflow-design.md`. Still to come: automatic customer reminders (part 3), album approval + final delivery link (part 4).

- **Checks**: PHOTOS_COPIED needs "two copies" confirmed. DELIVERED needs the balance (`totalAmount` − PAID payments) cleared and a manager; an enquiry needs a PAID payment to be confirmed. Only the owner (STUDIO_ADMIN/ADMIN) can override a money check, with a reason that is kept as a note. No price set counts as "can't check", so it also needs the override.
- **Defaults are computed on read** (owner, due date), so existing rows need no migration. `config/WorkflowRepair` aligns old mismatched bookings at startup, keeping whichever side is further along.
- **Customer or album events never fail because of a check**: they move the booking, and an unconfirmed backup stays visible as a warning.
- `GET /workflow/order/{id}` is also read by the client portal: for ROLE_CLIENT it strips notes, warnings, owner and due date. Money fields are only filled when `TenantContext.canSeeFinance()`.
- **Frontend**: `/tasks` shows real work (late, today, coming up, delivered), `/workflow` is the tracker with next step, plan, payment and move back; shared `app-due-badge`.
- **Tests**: `WorkflowServiceTest`.

### 2026-12-24 — Design and QA pass over every screen
All 58 screens checked on desktop, tablet and phone, in light and dark, plus the main dialogs and flows.

**Design**: repeated page parts moved from components into `styles.scss`; one page frame, header, table, dialog and pill style; readable text colours in both themes; labels on all fields and icon buttons; no sideways overflow or cut text; header stays in view and each screen opens at its top (`withInMemoryScrolling`); Indian amounts and one date format; `<app-field-error>` on forms.

**Fake or misleading content removed**: invented activity feed, notifications and growth percentages on the dashboard, invented studio counts on the login page; unfinished modules say "Not available yet". Demo credentials show only in non-production builds.

**Function fixes**: sign-up could grant itself any role; password reset link and page; 401/403; booking balance after edits; advance above total; booking numbers after deletes; calendar hid past shoots; bookings and clients filtered on the server; blocked deletes explain why; reports by year and month with CSV; finance screens and endpoints limited by role.

**Tests**: `BookingRulesTest`, `AccountAccessTest`, `TenantContextTest` (`mvn test`, 18 in total).

**Known gaps**: plan limits and expiry are not enforced; Vendors and system-admin Users/Storage/Reports are placeholders.

### 2026-12-24 — Selection limit race + broken reminder jobs
- **Selection limit**: simultaneous taps all passed the limit check before any was saved, so a client could exceed `maxSelection` and picks shared a `selectionOrder`. `requireEditableSession` now row-locks the session (`findByAccessKeyForUpdate`); it must stay the transaction's first query (MySQL REPEATABLE READ snapshot).
- **Reminder jobs crashed** with `LazyInitializationException` (no transaction on the scheduler thread) — now `@Transactional`.
- **Reminder jobs ran hourly**: Spring cron is `sec min hour day month weekday`, so `0 9 * * * *` meant minute 9 of every hour. Now `0 0 9 * * *` / `0 0 10 * * *` (server time zone).
- Payments are now really saved as `OVERDUE`, so the overdue-list queries include `PENDING` and `OVERDUE`; the job itself picks only `PENDING`, giving one email per payment.
- First backend tests added (`src/test`, in-memory H2): `mvn test`.

### 2026-12-01 — Removed the old "Share Gallery" button
The Photo Gallery's **Share Gallery** button opened a modal with a link/QR to `/client-portal?orderId=…`, which doesn't work for real clients (its API calls need a staff login) and was superseded by **Client Selection**. Removed the button, the modal, its `share*` fields/methods/styles and the now-unused `qrcode` import from `photos-gallery.component.ts` (the selection panel imports `qrcode` itself). The `/client-portal` route and component are untouched.

**Verified**: `ng build` clean; in the browser the gallery header shows no Share Gallery button, fits on one row, and Client Selection still opens; no page errors. Also confirmed the client-selection feature on **MySQL 8.0** (upgrade from a pre-feature database: `photos.folder` + `photo_selection_sessions` created by `ddl-auto: update`; full API + browser suites pass; Hindi/emoji notes round-trip).

### 2026-12-01 — Client Photo Selection (code-protected, Photon-style)
Studios share a private link + 6-digit code; the client (no account) hearts favourites from the order's **PREVIEW** photos on any device, each tap auto-saved, then submits (locks). Studio sees picks live and exports them. Scope agreed with user: selection limit, copy file names, folders per event, ZIP download; old `/client-portal` kept as-is.

**Backend (new)**: `entity/PhotoSelectionSession.java`, `repository/PhotoSelectionSessionRepository.java`, `dto/PhotoSelectionDto.java`, `service/PhotoSelectionService.java` (studio methods tenant-checked via `TenantContext`; client methods authenticate only via the scoped token, bound to session id + `tokenVersion`, and only touch that session's order + PREVIEW photos), `controller/PhotoSelectionController.java`, `controller/PublicPhotoSelectionController.java` (ZIP streamed with `StreamingResponseBody`, no compression, entries `Folder/file.jpg`, names sanitised against zip-slip).

**Backend (updated)**: `Photo.folder` + upload `?folder=` param (`PhotoService.normalizeFolder`); `PhotoRepository` (+selected-count/list/max-order queries); `JwtTokenProvider` (+photo-selection / selection-download tokens, `isPurposeToken`); `JwtAuthenticationFilter` skips purpose tokens (also closes the gap where a Drive `state` token — subject = numeric studio id — could authenticate a user with a numeric username); `SecurityConfig` +`/public/selection/**`.

**Decisions / gotchas**:
- `clientVerify` is `@Transactional(noRollbackFor = BusinessException.class)` — otherwise the wrong-PIN exception rolls back the failed-attempt counter and lockout never triggers.
- Submit notification reuses `NotificationType.SELECTION_PENDING` rather than adding an enum value (Hibernate enum columns/check constraints aren't altered by `ddl-auto: update`, so a new value would fail on existing DBs).
- Creating the link (when previews exist), client submit and re-open move the booking's workflow (since 2026-12-24).
- ZIP contains the selected PREVIEW files as uploaded; "Copy for Lightroom" (comma-separated base names) is how studios find the matching RAWs.

**Frontend (new)**: `shared/models/photo-selection.models.ts`; `modules/photo-selection/client-selection.service.ts` (built on `HttpBackend` so staff interceptors/toasts never run on the client page) + `client-selection.component.ts` (code screen, folder tabs, Selected tab, optimistic heart toggles with rollback, lightbox with swipe/arrow keys + per-photo note, submit confirm, own light/dark tokens, classes prefixed `cs-` because global `.btn-primary`/`.card` leak in); `modules/photos/photos-gallery/selection-panel.component.ts` (drawer: set up, link/code/QR, WhatsApp share w/ +91 default, limit, close/re-open access, re-open for changes, new code, selected list w/ notes, Copy for Lightroom, Copy file list, Download ZIP).

**Frontend (updated)**: `app.routes.ts` (+`/select/:key`), `api.service.ts` (+7 selection methods, `uploadPhotos(..., folder)`), `photos-gallery.component.ts` (+"Client Selection" button, Folder input with datalist of existing folders, folder badge in list view), `order.models.ts` (`Photo.folder`).

**Verified** (backend on PostgreSQL 16, `ng serve`, Playwright on desktop + iPhone 13): `mvn -o compile`/package clean; `ng build` clean. API: wrong PIN rejected; no/foreign token → 403; client token as staff `Authorization` → 403; limit enforced server-side; photo from another order → 404; submit locks + notifies studio admins; unlock re-opens; new PIN revokes old token; 5 wrong PINs → lock even with right PIN; closed access blocks verify; ZIP has `Haldi/…`/`Wedding/…` entries. UI: folder tabs/counts, limit toast, note saved, picks persist across reload, submitted banner + hearts disabled, no horizontal overflow on phone; studio panel copy-for-Lightroom/list clipboard output, ZIP download, re-open.

### 2026-12-01 — Fix `npm ci` peer-dependency failure (Angular 18 + Tailwind 4)
**Problem**: a clean `npm ci` in `frontend/` failed with `ERESOLVE`. `@angular-devkit/build-angular@18` declares `tailwindcss` as an *optional* peer with range `^2 || ^3`, but the project uses Tailwind 4 (`tailwindcss@^4.3.0` + `@tailwindcss/postcss`, wired through `postcss.config.json`, which Angular 18 honours). The conflict is metadata-only — the build never loads Tailwind through that peer path.

**Fix**: added a targeted npm `overrides` entry to `frontend/package.json` — `"@angular-devkit/build-angular": { "tailwindcss": "$tailwindcss" }` — telling npm to satisfy that one peer with the root Tailwind version. Chosen over a global `.npmrc` `legacy-peer-deps=true` so npm keeps flagging any *other* peer conflicts. Regenerated `package-lock.json` (only tree layout changed; Angular 18.2.14, build-angular 18.2.21, tailwindcss 4.3.0, TypeScript 5.4.5 unchanged).

**Remove this override when** upgrading to Angular 19+, whose build package accepts Tailwind 4 as a peer.

**Verified**: plain `npm ci` (no flags) succeeds from a clean `node_modules`; `ng build --configuration production` succeeds (only the pre-existing initial-bundle budget warning: 817 kB vs 512 kB budget); `ng serve` + login as `admin` → dashboard renders with Tailwind styling intact.

### 2026-08-09 — GST Invoice Generation for Clients
Studio-branded GST tax invoice (PDF) generated per Order, downloadable from Order Detail. No invoice/tax concept existed anywhere before this.

**Scope decisions** (asked user upfront): per-Order (not per-Payment), `gstNumber`/`panNumber` added to `Studio` entity (editable in Settings), fixed configurable GST% (default 18, auto CGST+SGST split if client state == studio state, else IGST), PDF output via the already-present-but-unused `itextpdf` 5.5.13.3 Maven dependency (no new dep needed).

**Backend (new files)**:
- `entity/Invoice.java` — `invoices` table; `studio` FK, `order` FK (`unique = true` — one invoice per order), `invoiceNumber` (unique, format `INV-{studioId}-{year}-{seq}`), `invoiceDate`, `gstPercent`, `taxableAmount`, `cgstAmount`/`sgstAmount`/`igstAmount`, `totalAmount`
- `repository/InvoiceRepository.java` — `findByOrderId`, `findByStudioIdOrderByInvoiceDateDesc`, `countByStudioId` (numbering sequence)
- `dto/InvoiceDto.java` — GenerateRequest (optional `gstPercent` override), Response
- `service/InvoiceService.java` — `generate()` is idempotent (returns existing invoice if one already exists for the order, never renumbers/regenerates); `taxableAmount` = `Order.totalAmount` (treated as pre-tax base — order pricing has no tax concept today, this is a new assumption); state comparison for CGST+SGST vs IGST does `Studio.state`/`Client.state` case-insensitive trim equality; `renderPdf()` builds the actual tax-invoice PDF (studio/client letterhead blocks, line item, tax breakup, advance paid, balance due) using iText 5 classic API (`Document`/`PdfPTable`)
- `controller/InvoiceController.java` — `/invoices` (list), `/invoices/order/{orderId}` (get), `POST /invoices/order/{orderId}/generate`, `GET /invoices/order/{orderId}/pdf` (byte[] download); all gated `SYSTEM_ADMIN|STUDIO_ADMIN|ADMIN|MANAGER|ACCOUNTANT`

**Backend (updated)**:
- `entity/Studio.java` — added `gstNumber` (15 char), `panNumber` (10 char)
- `dto/StudioDto.java` / `service/StudioService.java` — threaded `gstNumber`/`panNumber` through CreateRequest/UpdateRequest/Response

**Frontend (new files)**:
- `shared/models/invoice.models.ts` — `Invoice`, `GenerateInvoiceRequest`

**Frontend (updated)**:
- `shared/models/studio.models.ts` — added `gstNumber`/`panNumber` to `Studio`/`UpdateStudioRequest`
- `core/services/api.service.ts` — `getInvoiceByOrder`/`generateInvoice`/`downloadInvoicePdf` (blob response type for the PDF)
- `modules/orders/order-detail/order-detail.component.ts` — "Generate GST Invoice" button (becomes "Download GST Invoice" once one exists); generate auto-triggers a download; silently ignores the 404 when no invoice exists yet for the order
- `modules/settings/settings.component.ts` — new "Billing Details (for GST Invoices)" card, visible only when `auth.isStudioAdmin()` (matches the `/studios/{id}` GET/PUT role gate — employee roles would 403); GST/PAN inputs save via `updateStudio()`

**Note**: like other studio-added-mid-project tables, `invoices` isn't in `database/schema.sql` — Hibernate `ddl-auto: update` creates it locally, consistent with the existing project convention (see Attendance/Package/Album entries above).

**Live-tested end-to-end** (backend on 8080 against local MySQL, browser against a running frontend) — found and fixed 2 bugs the compile/build check didn't catch:
1. `InvoiceService.buildPdf()` duplicated the event-type line when `Order.packageName` was blank (e.g. "Wedding\nWedding — 24 Dec 2026"). Fixed: the event-type/date line only gets appended as a second line when a real package name is present as the first line.
2. `formatAmount()` prefixed amounts with `₹`, but iText 5's base Helvetica font (WinAnsi encoding) has no glyph for it — the PDF silently rendered blank instead of the symbol. Switched to an `INR ` text prefix.

Also caught (via the browser, not visible in a curl test): `getInvoiceByOrder()` originally 404'd when no invoice existed yet, and the global `errorInterceptor` toasts every 404 — so simply opening an order's detail page popped a scary "Not Found" toast for the common case of "no invoice generated yet." Fixed by having `InvoiceService.getByOrder()` return `null` (200, empty body) instead of throwing — this is a status check (same shape as `getGoogleDriveStatus`'s `connected:false`), not a strict resource-by-id fetch.

**Verified**: `mvn -o compile` clean; `ng build --configuration development` clean (both only the pre-existing unrelated warnings noted above). Confirmed live: Settings billing card loads/saves/persists `gstNumber`/`panNumber`; Order Detail button correctly toggles "Generate GST Invoice" ↔ "Download GST Invoice" based on whether an invoice exists; generate → auto-download → file lands in `~/Downloads`; downloaded PDF opens and renders correctly (Quick-Look thumbnail inspected); idempotent re-generate returns the same invoice; the "no total amount set" business error surfaces correctly as a toast.

### 2026-08-09 — AI Highlight Reel Generation (video) — new subsystem
First video-capable feature in an otherwise photo-only app. Studios upload raw event video clips per order; backend runs a local (no external API) classical-CV pipeline to pick the best moments and assembles them into a downloadable MP4 highlight reel, optionally scored to a track from a reusable studio-level music library.

**Backend (new files)**:
- `entity/VideoClip.java`, `entity/MusicTrack.java`, `entity/HighlightReel.java` (status enum QUEUED/PROCESSING/COMPLETED/FAILED)
- `repository/VideoClipRepository.java`, `repository/MusicTrackRepository.java`, `repository/HighlightReelRepository.java`
- `dto/VideoClipDto.java`, `dto/MusicTrackDto.java`, `dto/HighlightReelDto.java`
- `util/MediaScoreUtil.java` — extraction of `PhotoAnalysisService`'s Laplacian-variance/perceptual-hash math into a shared static utility (both photo and video scene scoring now call the same code)
- `util/FfmpegUtil.java` — thin `ProcessBuilder`-only wrapper around system `ffmpeg`/`ffprobe` (argument arrays, never a shell string — no command-injection surface)
- `service/VideoClipService.java`, `service/MusicTrackService.java` — raw upload, mirror `PhotoService`/`PackageService` patterns
- `service/VideoAnalysisService.java` — the "AI": per-second frame extraction, sliding-window sharpness + motion-quality scoring, perceptual-hash dedupe (reuses union-find clustering from `PhotoAnalysisService`), greedy selection capped/spaced per source clip
- `service/HighlightReelService.java` — request-scoped orchestration; creates the `HighlightReel` row and defers the async job trigger to `TransactionSynchronizationManager.afterCommit()` so the worker thread never races the INSERT
- `service/HighlightReelJobRunner.java` — the actual ffmpeg pipeline (segment re-encode → concat → optional music mux with fade), deliberately **not** `@Transactional` since it runs for minutes and must not hold a DB connection open
- `config/AsyncConfig.java` — dedicated bounded `videoProcessingExecutor` bean (core=1/max=2), first real background-job executor in the app (previously only unbounded fire-and-forget `@Async` email sends existed)
- `controller/VideoClipController.java`, `controller/MusicTrackController.java`, `controller/HighlightReelController.java`

**Backend (updated)**: `entity/Notification.java` (+`HIGHLIGHT_REEL_READY`), `service/PhotoAnalysisService.java` (refactored to call `MediaScoreUtil` instead of owning the math — no behavior change), `application.yml` (multipart limits 100MB/500MB → 500MB/600MB), `docker/Dockerfile.backend` (+`apk add ffmpeg` in the Alpine runtime stage).

**Frontend (new)**: `shared/models/video.models.ts`; `modules/highlight-reels/highlight-reels.component.ts` — mirrors `photos-gallery.component.ts`'s order-picker-then-manage structure: clip upload, generate panel (target duration + music-track picker + inline music-library mini-manager), reel history with the app's first RxJS polling (`interval`+`switchMap`+`takeWhile`) and a native `<video>` player for completed reels.

**Frontend (updated)**: `core/services/api.service.ts` (+10 methods), `app.routes.ts` (+`/highlight-reels`, subscriptionGuard), `layout/sidebar/sidebar.component.ts` (+nav item, Studio Admin "Studio Work" section and gated into Employee "Studio" section for photo-capable roles), `modules/orders/order-detail/order-detail.component.ts` (+"Highlight Reel" button next to Photos/Workflow).

**Known trade-offs, documented in Known Issues above**: local-disk-only storage for large video files; ffmpeg is a new system dependency required both locally and in Docker.

**Verified**: `mvn -o clean compile` clean (171 files, only pre-existing unrelated `LeadService.java` encoding warning); `ng build --configuration development` clean.

### 2026-08-09 — Staff Attendance Module
New module for daily employee attendance tracking (no prior Attendance entity/table existed).

**Backend (new files)**:
- `entity/Attendance.java` — `attendance` table; studio + employee FK, `date`, status: PRESENT/ABSENT/HALF_DAY/LEAVE/HOLIDAY; `checkInTime`/`checkOutTime`, `notes`, `markedBy`; unique constraint on `(employee_id, attendance_date)`
- `repository/AttendanceRepository.java` — lookup by studio+employee+date (upsert key), by studio+date (daily roster), date-range for monthly history, status-count for stats
- `dto/AttendanceDto.java` — MarkRequest, Response, RosterEntry (one row per active employee, status null = not yet marked), StatsResponse
- `service/AttendanceService.java` — `getRoster(date)` merges all ACTIVE employees with that date's Attendance rows; `mark()` upserts by `(studioId, employeeId, date)`; `getStats(date)`; `getMonthlyForEmployee()`; `getMyMonthly()` resolves the Employee linked to the current User; `delete()` unmarks
- `controller/AttendanceController.java` — `/attendance/roster`, `/attendance/stats`, `POST /attendance/mark`, `/attendance/employee/{id}` (all MANAGER+), `/attendance/my` (any authenticated user — self lookup via `Employee.user`), `DELETE /attendance/{id}` (ADMIN+)

**Backend (updated)**:
- `repository/EmployeeRepository.java` — added `findByStudioIdAndStatusOrderByNameAsc` (unpaged active roster, used to build the daily attendance list)

**Frontend (new files)**:
- `shared/models/attendance.models.ts` — `AttendanceRecord`/`AttendanceRosterEntry`/`AttendanceStats`/`MarkAttendanceRequest`, status label/color maps
- `modules/attendance/attendance.component.ts` — single page at `/attendance`, no submodule routes. Role-aware: MANAGER+ see a "Team Roster" tab (date-nav bar, 5 live stat cards, per-employee quick-mark pill buttons P/A/HD/L/H, edit-note modal for check-in/out times, unmark for ADMIN+) plus a "My Attendance" tab; plain employees land directly on read-only "My Attendance" (month-nav, 4 stat cards, table of own records fetched via `/attendance/my`)

**Frontend (updated)**:
- `core/services/api.service.ts` — added `getAttendanceRoster`/`getAttendanceStats`/`markAttendance`/`getEmployeeAttendance`/`getMyAttendance`/`deleteAttendance`
- `app.routes.ts` — `/attendance` route (no subscriptionGuard — same tier as Employees/Assets, studio-wide feature)
- `layout/sidebar/sidebar.component.ts` — Attendance nav item added to Studio Admin "Team & Vendors" and Employee "My Work" sections

**Note**: like `Employee`/`PhotographyPackage`/other recently added entities, `attendance` table is not in `database/schema.sql` (Hibernate `ddl-auto: update` creates it locally) — consistent with existing project convention, not an oversight.

**Verified**: `mvn -o compile` clean; `ng build --configuration development` clean (only pre-existing unrelated warning in `lead-detail.component.ts`).

### 2026-08-09 — Google Drive Integration (client delivery via Drive links)
Each studio connects its own Google Drive account (OAuth, server-side redirect flow); a manual "Push to Drive" button on an order uploads all `Photo` rows (all types) to a per-order Drive folder shared as "anyone with the link can view", returning a shareable link. Per-studio auth (own quota), manual trigger only (no auto-push on status change), no client-email-restricted sharing.

**Prerequisite (external, manual)**: Google Cloud Console project with Drive API enabled, OAuth 2.0 Web client (redirect URI `{backend}/api/integrations/google-drive/callback`), and env vars `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_TOKEN_ENC_KEY` (base64 32-byte AES key), `FRONTEND_URL`. App boots fine without them configured — Drive features just won't work until set.

**Backend (new files)**:
- `entity/StudioDriveConnection.java` — one-to-one per studio; `status` (CONNECTED/DISCONNECTED/ERROR), `connectedEmail`, `encryptedRefreshToken`, `tokenExpiresAt`, `driveRootFolderId`, `connectedByUsername`/`connectedAt`
- `repository/StudioDriveConnectionRepository.java` — `findByStudioId`
- `util/TokenEncryptionUtil.java` — AES-GCM encrypt/decrypt keyed off `google.drive.token-enc-key`; the only place a reversible secret (OAuth refresh token) is persisted, so this was new infra (no prior encryption utility existed beyond one-way `BCryptPasswordEncoder`)
- `dto/DriveDto.java` — ConnectResponse, StatusResponse, PushResponse
- `service/GoogleDriveService.java` — `buildConsentUrl()` (mints a 10-min signed JWT as OAuth `state`, reusing `jwt.secret`/jjwt), `handleCallback()` (exchanges code for tokens via raw POST to `oauth2.googleapis.com/token`, creates studio root Drive folder, encrypts + stores refresh token), `getStatus()`, `disconnect()` (best-effort token revoke), `pushOrderToDrive()` (creates/reuses an order subfolder under the studio's root, sets `anyone/reader` permission, uploads every `Photo` row read straight off `storage.local.base-path` via `Drive.Files.create`, naming each `{photoType}_{fileName}` to avoid collisions)
- `controller/IntegrationController.java` — `/integrations/google-drive/connect|callback|status|disconnect`; `callback` is the only public/unauthenticated route (Google redirects the raw browser here, no JWT) — studio identity comes from the signed `state`, not `TenantContext`

**Backend (updated)**:
- `entity/Order.java` — added `driveFolderId`/`driveFolderLink`/`drivePushedAt` (denormalized, same pattern as Album's timestamps)
- `controller/PhotoController.java` — `POST /photos/order/{orderId}/push-to-drive`, same role gate as photo upload
- `config/SecurityConfig.java` — added `/integrations/google-drive/callback` to `PUBLIC_URLS`
- `backend/pom.xml` — added `google-api-services-drive`, `google-auth-library-oauth2-http`
- `application.yml` — new `google.drive.*` block (client-id/secret/redirect-uri/token-enc-key, all `${ENV_VAR:}`-externalized) and `app.frontend-url`

**Frontend**:
- `shared/models/drive.models.ts` — `DriveConnectionStatus`, `DrivePushResponse`; `Order` interface gained the 3 Drive fields
- `core/services/api.service.ts` — `getGoogleDriveConnectUrl`/`getGoogleDriveStatus`/`disconnectGoogleDrive`/`pushOrderToDrive`
- `modules/settings/settings.component.ts` — new "Integrations" card (Connect/Disconnect, full-page redirect to Google's consent screen since it can't run inside the SPA); reads `?driveConnected=1`/`?driveError=1` query params from the OAuth callback redirect to toast + clear the URL
- `modules/orders/order-detail/order-detail.component.ts` — "Push to Drive" / "Re-push to Drive" button + "Open in Drive" link in the action row when `order.driveFolderLink` is set

**Verified**: `mvn compile` clean (online, to resolve the two new Maven Central deps — offline mode fails until they're cached locally); `ng build --configuration development` clean (only pre-existing unrelated `lead-detail.component.ts` warning). Not yet exercised end-to-end against a real Google Cloud OAuth client (needs the prerequisite console setup above).

### 2026-08-09 — Album Module: built real feature (was dead stub)
`albums.component.ts` was a fully static page (hardcoded `0` stat cards, always-empty state, old raw `mat-card` markup with inline hex colors — not the current design system). Investigation found the backend side was worse: `AlbumRepository` existed but had zero `AlbumController`/`AlbumService`, and nothing anywhere ever created an `Album` row despite `Order.status` having an `ALBUM_DESIGNING` value.

**Backend (new files)**:
- `dto/AlbumDto.java` — UpdateRequest, Response (denormalizes orderNumber/clientName/eventType/eventDate onto the album for list display), StatsResponse
- `service/AlbumService.java` — tenant-scoped `getAll` (status filter + paging), `getById`, `getByOrderId`, `update` (auto-stamps `sentForPrintingDate`/`actualDeliveryDate` on status transition), `getStats` (buckets: designing = PENDING+DESIGNING, sentForPrinting = SENT_FOR_PRINTING+PRINTING, readyToDeliver = READY, delivered = DELIVERED)
- `controller/AlbumController.java` — `/albums` GET (list), `/albums/stats`, `/albums/{id}`, `/albums/order/{orderId}`, `PUT /albums/{id}` (MANAGER+/ALBUM_DESIGNER)

**Backend (updated)**:
- `repository/AlbumRepository.java` — added studio-scoped paging/count queries via `Order_Studio_Id`
- `service/OrderService.java` — when an order's status is updated to `ALBUM_DESIGNING` and no Album exists yet for it, auto-creates one (`status=PENDING`). This is the only place Album rows get created — no separate "create album" endpoint.

**Frontend**:
- `shared/models/order.models.ts` — added `orderNumber`/`clientName`/`eventType`/`eventDate` to `Album`, added `AlbumStats` interface
- `core/services/api.service.ts` — added `getAlbums`/`getAlbumStats`/`getAlbum`/`updateAlbum`
- `modules/albums/albums.component.ts` — full rewrite to match current design system pattern (mirrors `lead-dashboard.component.ts`): gradient `page-header` icon, `.stats-grid` of 4 live `.stat-card`s, status `.filter-select`, `.data-table` list with status pill, click-through modal panel to edit album design/vendor/printing/delivery fields inline. No new route — same `/albums` route.

**Verified**: `mvn -o compile` clean (136 files, only pre-existing unrelated `LeadService.java` encoding warning); `ng build --configuration development` clean.

### 2026-08-08 — Photography Package Management Module (studio-level)
New CRUD module for studio-owned photography packages, used to standardize pricing/deliverables and speed up order booking.

**Backend (new files)**:
- `entity/PhotographyPackage.java` — `photography_packages` table; studio-scoped FK; `eventType` reuses `Order.EventType` (nullable = applies to any event); `price`/`advanceAmount`, `deliverables`, `durationLabel`, `active`, `sortOrder`
- `repository/PhotographyPackageRepository.java` — tenant-scoped paging/search + `findByStudioIdAndActiveTrueOrderBySortOrderAscNameAsc` for pickers; name-uniqueness checks scoped per studio
- `dto/PackageDto.java` — CreateRequest, UpdateRequest, Response
- `service/PackageService.java` — CRUD, tenant enforcement (mirrors `ClientService` pattern exactly: `TenantContext.resolveStudio`/`enforceStudio`)
- `controller/PackageController.java` — `/packages` REST + `/packages/active`; create/update need MANAGER+, delete needs ADMIN+ (same role gates as Clients)

**Frontend (new files)**:
- `shared/models/package.models.ts` — `PhotographyPackage` interface
- `modules/packages/packages.routes.ts`, `packages-list/`, `package-form/` — list (search, paginate, active/inactive toggle, delete) + create/edit form
- `core/services/api.service.ts` — added `getPackages`/`getActivePackages`/`getPackage`/`createPackage`/`updatePackage`/`deletePackage`

**Frontend (updated)**:
- `app.routes.ts` — `/packages` route, subscriptionGuard (same tier as Clients/Orders)
- `layout/sidebar/sidebar.component.ts` — Packages nav item in Studio Admin "Main" section, next to Bookings
- `modules/orders/order-form/order-form.component.ts` — added a non-form "Quick-fill from Package" select that loads `getActivePackages()` and patches `packageName`/`totalAmount`/`advanceAmount` (and `eventType` if unset) on selection. `Order` entity/schema untouched — no FK from Order to Package, kept deliberately decoupled to avoid touching the existing order booking flow.

**Security**: no `SecurityConfig` change needed — `/packages/**` falls under `anyRequest().authenticated()`, mutations gated via `@PreAuthorize` same as Clients.

**Verified**: `mvn -o compile` clean; `ng build --configuration development` clean (only pre-existing unrelated warning in `lead-detail.component.ts`).

### 2026-05-30 — Login bug fix
**Root cause**: `application.yml` sets `spring.sql.init.mode: never` + `ddl-auto: update`. Hibernate creates empty tables locally but nothing seeds roles or users. Login always returns "Invalid username or password".

**Additional bugs found**:
- `seed.sql` only had 4 roles (missing SYSTEM_ADMIN, STUDIO_ADMIN, MANAGER, VIDEOGRAPHER, ALBUM_DESIGNER, ACCOUNTANT, FREELANCER)
- `seed.sql` clients and orders inserts lacked `studio_id` (NOT NULL constraint failure in Docker)
- Seeded `admin` user had no `studio_id` → studio features broken even after login
- `StudioSubscriptionService.getStatusInfo()` returns `accessBlocked=true` when no subscription exists → subscription guard immediately redirects new studios

**Fixes**:
- Created `config/DataInitializer.java` implementing `ApplicationRunner` (runs after all `@PostConstruct` including `SubscriptionPlanService`). Seeds: all 11 roles, `sysadmin/sysadmin@123` (SYSTEM_ADMIN), demo studio, `admin/admin@123` (STUDIO_ADMIN linked to studio), FREE_TRIAL subscription
- Fixed `seed.sql`: added all 11 roles, added demo studio INSERT, fixed clients/orders to include `studio_id`, admin user now linked to demo studio with ROLE_STUDIO_ADMIN
- Updated login page demo credentials to show both `admin` and `sysadmin`

**Default credentials (now correct)**:
| Username | Password | Role |
|---|---|---|
| sysadmin | sysadmin@123 | SYSTEM_ADMIN → `/system-admin/dashboard` |
| admin | admin@123 | STUDIO_ADMIN → `/dashboard` |

### 2026-05-30 — Support Ticket Module
Full implementation of a studio-to-platform support ticket system.

**Backend (new files)**:
- `entity/SupportTicket.java` — 3 inner enums (TicketCategory ×10, TicketPriority ×4, TicketStatus ×7)
- `entity/TicketReply.java` — chat reply with `internal` flag for sys-admin-only notes
- `entity/TicketAttachment.java` — file attachment scaffold (structure only)
- `repository/SupportTicketRepository.java` — tenant-scoped + platform-wide filter queries
- `repository/TicketReplyRepository.java`
- `repository/TicketAttachmentRepository.java`
- `dto/SupportTicketDto.java` — CreateRequest, UpdateStatusRequest, AssignRequest, ReplyRequest, Response, SummaryResponse, ReplyResponse, StatsResponse
- `service/SupportTicketService.java` — full CRUD, reply, assign, open/close/reopen, stats, in-app notifications
- `controller/SupportTicketController.java` — `/support-tickets` REST, 9 endpoints

**Backend (updated)**:
- `entity/Notification.java` — added `SUPPORT_TICKET` to NotificationType enum

**Frontend (new files)**:
- `shared/models/ticket.models.ts` — all TS interfaces + color/label maps
- `core/services/support-ticket.service.ts` — API service
- `modules/support-center/support-center.routes.ts` — `/support-center/*` routes
- `modules/support-center/support-dashboard/support-dashboard.component.ts` — stats + ticket list with filters + pagination
- `modules/support-center/create-ticket/create-ticket.component.ts` — form with priority picker
- `modules/support-center/ticket-detail/ticket-detail.component.ts` — chat-style conversation + close action
- `modules/system-admin/support/support-center.component.ts` — admin two-panel: ticket list + detail+reply+status+reopen

**Frontend (updated)**:
- `app.routes.ts` — added `/support-center` lazy route
- `layout/sidebar/sidebar.component.ts` — added Support nav item to Studio Admin "Help" section and Employee "Account" section

**Security**: `/support-tickets/**` covered by `anyRequest().authenticated()`; admin mutations use `@PreAuthorize("hasRole('SYSTEM_ADMIN')")`.

### 2026-05-30 — Initial scan + CLAUDE.md creation
- First session. CLAUDE.md did not exist.
- Scanned entire project: all 19 entities, 18 controllers, 17 services, all 70+ Angular source files.
- Read entity source code directly to document all fields, enums, and relationships.
- Read `SecurityConfig`, `AuthService`, `ScheduledTasks`, `AppConfig`, `auth.models.ts`, `application.yml`, `docker-compose.yml`, `schema.sql`.
- Identified MySQL/PostgreSQL dual-deployment pattern and documented it as a known watch-out.
- Identified `Expense.studioId` inconsistency.
- IDE had `Asset.java` open — documented fully in entity table.
- Created this comprehensive CLAUDE.md from scratch.
