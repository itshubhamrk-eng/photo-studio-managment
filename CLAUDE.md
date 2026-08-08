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

## All 19 Entities

### Core Multi-tenancy

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **Studio** | `studios` | `studioName`, `ownerName`, `email`, `mobile`, `address`, `city`, `state`, `logoPath`; status: ACTIVE/SUSPENDED/INACTIVE; subscriptionPlan: FREE/BASIC/PROFESSIONAL/ENTERPRISE; `storageLimitGb`, `storageUsedGb` |
| **User** | `users` | `username`, `email`, `password`, `fullName`, `phone`, `profilePicture`, `enabled`; `studio` FK (null for SYSTEM_ADMIN); `isStudioAdmin`; `roles` (M2M); `refreshToken`, `passwordResetToken/Expiry` |
| **Role** | `roles` | `name` (ROLE_SYSTEM_ADMIN, ROLE_STUDIO_ADMIN, ROLE_ADMIN, ROLE_MANAGER, ROLE_PHOTOGRAPHER, ROLE_VIDEOGRAPHER, ROLE_EDITOR, ROLE_ALBUM_DESIGNER, ROLE_ACCOUNTANT, ROLE_FREELANCER, ROLE_CLIENT) |

### Studio Operations

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **Client** | `clients` | `name`, `mobile`, `email`, `address`, `city`, `state`, `pincode`, `notes`; optional `user` link for portal access; `orders` (1-M) |
| **Employee** | `employees` | `employeeCode`, `name`, `mobile`, `email`, `salary`, `joiningDate`, `profilePhoto`; role: MANAGER/PHOTOGRAPHER/VIDEOGRAPHER/EDITOR/ALBUM_DESIGNER/ACCOUNTANT/FREELANCER; status: ACTIVE/INACTIVE; linked 1-1 to `User` |
| **Order** | `orders` | `orderNumber` (unique), `eventType` (WEDDING/ENGAGEMENT/PRE_WEDDING/BIRTHDAY/MATERNITY/CORPORATE/PORTRAIT/OTHER), `eventDate`, `location`, `venue`, `packageName`, `totalAmount`/`advanceAmount`/`pendingAmount`; status: INQUIRY→CONFIRMED→SHOOT_COMPLETED→SELECTION_PENDING→EDITING→ALBUM_DESIGNING→PRINTING→DELIVERED/CANCELLED; `photographers` (M2M User); links: `payments`, `expenses`, `workflowStatus` (1-1), `album` (1-1) |
| **Payment** | `payments` | `amount`, `paymentDate`, `dueDate`; mode: CASH/UPI/BANK_TRANSFER/CARD/CHEQUE/ONLINE; status: PENDING/PAID/OVERDUE/PARTIAL/CANCELLED; `transactionId`, `receiptNumber` |
| **Expense** | `expenses` | `category` (TRAVEL/FOOD/PRINTING/EDITING/EQUIPMENT/SALARY/MARKETING/FUEL/STUDIO_RENT/UTILITIES/SOFTWARE/OTHER), `amount`, `expenseDate`, `receiptPath`; `order` nullable (studio-level expenses have no order) |
| **Photo** | `photos` | `fileName`, `filePath`, `previewPath`, `watermarkedPath`; type: RAW/PREVIEW/SELECTED/EDITED/ALBUM/THUMBNAIL; `fileSize`, `width`, `height`; `selectedByClient`, `markedForAlbum`, `selectionOrder`, `clientComment` |
| **Album** | `albums` | 1-1 with Order; `albumSize`, `totalSheets`, `totalPhotos`, `printingCost`, `vendorName/Contact`, `trackingNumber`, `albumType`; status: PENDING/DESIGNING/SENT_FOR_PRINTING/PRINTING/READY/DELIVERED |
| **WorkflowStatus** | `workflow_statuses` | 1-1 with Order; `currentStage` (10 steps, see below); per-stage timestamps; `shootNotes`, `editingNotes`, `albumNotes`, `deliveryNotes`; `assignedEditor` (User FK) |
| **WorkflowNote** | `workflow_notes` | Notes thread on a WorkflowStatus |
| **Notification** | `notifications` | Studio/user-scoped notifications |

### Workflow Stages (10 steps in order)
`BOOKING_CONFIRMED(1)` → `SHOOT_COMPLETED(2)` → `PHOTOS_COPIED(3)` → `UPLOADED_FOR_SELECTION(4)` → `CLIENT_SELECTED_PHOTOS(5)` → `SENT_FOR_EDITING(6)` → `EDITING_COMPLETED(7)` → `ALBUM_DESIGNING(8)` → `PRINTING(9)` → `DELIVERED(10)`

### Asset Management

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **Asset** | `assets` | `assetCode`, `assetName`; category: CAMERA/LENS/DRONE/GIMBAL/COMPUTER/STORAGE_DEVICE/LIGHTING_EQUIPMENT/AUDIO_EQUIPMENT/ACCESSORIES/OFFICE_EQUIPMENT/OTHER; `brand`, `model`, `serialNumber`, `purchaseDate/Price`, `warrantyExpiryDate`, `vendorName`, `qrCodeData`; assetStatus: AVAILABLE/ASSIGNED/UNDER_REPAIR/LOST/DAMAGED/RETIRED; assetCondition: EXCELLENT/GOOD/AVERAGE/POOR |
| **AssetAssignment** | `asset_assignments` | Links Asset → Employee |
| **AssetMaintenance** | `asset_maintenances` | Maintenance history per Asset |

### Subscription & Audit

| Entity | Table | Key Fields / Enums |
|---|---|---|
| **SubscriptionPlanEntity** | `subscription_plans` | `planName`, `planKey` (FREE_TRIAL/BASIC/PROFESSIONAL/ENTERPRISE), `price`, `durationDays`, `maxEmployees`, `maxOrders`, `maxStorageGb`, `activeStatus`, `trial`, `highlight`, `featuresText`, `sortOrder` |
| **StudioSubscription** | `studio_subscriptions` | `studio` FK, `plan` FK (eager), `startDate`, `endDate`; status: ACTIVE/EXPIRED/TRIAL/SUSPENDED/CANCELLED; paymentStatus: PENDING/PAID/FAILED/REFUNDED; `amount`, `transactionReference`, `adminNotes` |
| **ImpersonationAuditLog** | `impersonation_audit_logs` | Tracks every System Admin → Studio impersonation session |

---

## All 18 Controllers (base path `/api`)

| Controller | Endpoint Prefix | Notes |
|---|---|---|
| AuthController | `/auth` | login, register, refresh, forgot/reset password |
| ClientController | `/clients` | CRUD + search |
| OrderController | `/orders` | CRUD + status transitions |
| PaymentController | `/payments` | CRUD + overdue query |
| ExpenseController | `/expenses` | CRUD + category filter |
| PhotoController | `/photos` | Upload, preview, select, delete; `/photos/preview/**` is public |
| WorkflowController | `/workflow` | Stage advancement, notes, editor assignment |
| AlbumController | *(via OrderController or separate)* | Album lifecycle |
| EmployeeController | `/employees` | CRUD; role-gated per HTTP verb |
| DashboardController | `/dashboard` | KPI aggregates (role-aware) |
| FileController | `/files` | Static file serving (public) |
| AssetController | `/assets` | Equipment CRUD |
| AssetAssignmentController | `/assets/assignments` | Assign/return |
| AssetMaintenanceController | `/assets/maintenance` | Log maintenance |
| StudioController | `/studios` | Admin studio management |
| SubscriptionPlanController | `/subscription-plans` | Plan CRUD (mutations need SYSTEM_ADMIN via `@PreAuthorize`) |
| StudioSubscriptionController | `/subscriptions` | Status, usage, history, admin mutations |
| SystemAdminController | `/system-admin` | Platform-level stats, impersonation |
| ImpersonationController | *(part of system-admin)* | Start/exit impersonation |

---

## Security Rules (`SecurityConfig.java`)

```
PUBLIC (no auth):
  /auth/**
  /files/**
  /v3/api-docs/**  /swagger-ui/**  /swagger-ui.html
  /actuator/health
  GET /photos/preview/**      ← client photo preview link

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

Session policy: **STATELESS** (no HTTP session, JWT only).  
Password encoder: `BCryptPasswordEncoder`.

---

## Frontend Module Map

| Route | Module / Component | Guard(s) |
|---|---|---|
| `/auth/*` | auth module (login, register, forgot-password) | — |
| `/dashboard` | dashboard.component | authGuard |
| `/clients/*` | clients module | authGuard + subscriptionGuard |
| `/orders/*` | orders module | authGuard + subscriptionGuard |
| `/payments` | payments.component | authGuard + subscriptionGuard |
| `/expenses` | expenses.component | authGuard + subscriptionGuard |
| `/workflow` | workflow-list.component | authGuard + subscriptionGuard |
| `/photos/*` | photos module | authGuard + subscriptionGuard |
| `/albums` | albums.component | authGuard + subscriptionGuard |
| `/calendar` | calendar.component (FullCalendar) | authGuard + subscriptionGuard |
| `/reports` | reports.component | authGuard + roleGuard(ADMIN/STUDIO_ADMIN/SYSTEM_ADMIN) + subscriptionGuard |
| `/employees/*` | employees module | authGuard |
| `/vendors` | vendors.component | authGuard |
| `/tasks` | tasks.component | authGuard |
| `/assets/*` | assets module | authGuard |
| `/settings` | settings.component | authGuard |
| `/subscription` | subscription.component | authGuard (no subscriptionGuard — always reachable) |
| `/system-admin/*` | system-admin module | authGuard + roleGuard(SYSTEM_ADMIN) |
| `/client-portal/*` | client-portal module | — (public) |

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
| `0 9 * * * *` | 09:00 daily | Event reminder emails to clients whose shoot is tomorrow |
| `0 10 * * * *` | 10:00 daily | Mark overdue payments; send reminder emails |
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
- Revenue chart + Team Overview sidebar + Calendar Snapshot + Recent Activity Feed
- Subscription Widget in right column

### Employee roles → `/dashboard` (role-aware rendering)
- 4 KPIs: Assigned Projects, Upcoming Shoots, Pending Tasks, Deadlines This Week
- Role-appropriate Quick Actions (no admin/finance links)
- My Upcoming Shoots + Notifications panel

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

---

## Session Log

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
