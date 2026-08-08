# Project Structure

```
photos-management-system/
│
├── backend/                            ← Spring Boot Application
│   ├── src/main/java/com/studio/photomgmt/
│   │   ├── PhotoStudioApplication.java
│   │   ├── config/
│   │   │   ├── SecurityConfig.java     ← JWT security, CORS, method-level security
│   │   │   ├── CorsConfig.java
│   │   │   ├── OpenApiConfig.java      ← Swagger/OpenAPI 3 setup
│   │   │   └── ScheduledTasks.java     ← Email reminders (event, payment)
│   │   ├── controller/
│   │   │   ├── AuthController.java
│   │   │   ├── ClientController.java
│   │   │   ├── OrderController.java
│   │   │   ├── PaymentController.java
│   │   │   ├── ExpenseController.java
│   │   │   ├── PhotoController.java
│   │   │   ├── WorkflowController.java
│   │   │   └── DashboardController.java
│   │   ├── dto/
│   │   │   ├── AuthDto.java            ← Login, Register, Refresh, Reset
│   │   │   ├── ClientDto.java
│   │   │   ├── OrderDto.java
│   │   │   ├── PaymentDto.java
│   │   │   ├── ExpenseDto.java
│   │   │   ├── PhotoDto.java
│   │   │   ├── WorkflowDto.java
│   │   │   ├── UserDto.java
│   │   │   └── DashboardDto.java
│   │   ├── entity/
│   │   │   ├── User.java
│   │   │   ├── Role.java
│   │   │   ├── Client.java
│   │   │   ├── Order.java              ← Event types + Order statuses
│   │   │   ├── Payment.java
│   │   │   ├── Expense.java
│   │   │   ├── Photo.java
│   │   │   ├── WorkflowStatus.java     ← 10-stage pipeline
│   │   │   ├── WorkflowNote.java
│   │   │   ├── Album.java
│   │   │   └── Notification.java
│   │   ├── exception/
│   │   │   ├── GlobalExceptionHandler.java
│   │   │   ├── ResourceNotFoundException.java
│   │   │   ├── BusinessException.java
│   │   │   └── DuplicateResourceException.java
│   │   ├── repository/
│   │   │   ├── UserRepository.java
│   │   │   ├── RoleRepository.java
│   │   │   ├── ClientRepository.java
│   │   │   ├── OrderRepository.java
│   │   │   ├── PaymentRepository.java
│   │   │   ├── ExpenseRepository.java
│   │   │   ├── PhotoRepository.java
│   │   │   ├── WorkflowStatusRepository.java
│   │   │   ├── WorkflowNoteRepository.java
│   │   │   ├── AlbumRepository.java
│   │   │   └── NotificationRepository.java
│   │   ├── security/
│   │   │   ├── JwtTokenProvider.java   ← JWT generation & validation
│   │   │   ├── JwtAuthenticationFilter.java
│   │   │   └── UserDetailsServiceImpl.java
│   │   ├── service/
│   │   │   ├── AuthService.java
│   │   │   ├── ClientService.java
│   │   │   ├── OrderService.java
│   │   │   ├── PaymentService.java
│   │   │   ├── ExpenseService.java
│   │   │   ├── PhotoService.java       ← Upload, thumbnail, watermark
│   │   │   ├── WorkflowService.java
│   │   │   ├── DashboardService.java
│   │   │   └── EmailService.java       ← Async email notifications
│   │   └── util/
│   │       ├── ApiResponse.java        ← Global response wrapper
│   │       └── PageResponse.java       ← Paginated response wrapper
│   ├── src/main/resources/
│   │   └── application.yml
│   └── pom.xml
│
├── frontend/                           ← Angular 18 Application
│   ├── src/
│   │   ├── app/
│   │   │   ├── app.component.ts        ← Root with theme binding
│   │   │   ├── app.config.ts           ← App providers (HTTP, routes, toastr)
│   │   │   ├── app.routes.ts           ← Lazy-loaded routes
│   │   │   ├── core/
│   │   │   │   ├── guards/
│   │   │   │   │   ├── auth.guard.ts
│   │   │   │   │   └── role.guard.ts
│   │   │   │   ├── interceptors/
│   │   │   │   │   ├── auth.interceptor.ts    ← Attach JWT, auto-refresh
│   │   │   │   │   ├── error.interceptor.ts   ← Global error toasts
│   │   │   │   │   └── loading.interceptor.ts ← Show/hide progress bar
│   │   │   │   └── services/
│   │   │   │       ├── auth.service.ts        ← Login, register, JWT management
│   │   │   │       ├── api.service.ts         ← All REST API calls
│   │   │   │       ├── theme.service.ts       ← Dark/light toggle
│   │   │   │       └── loading.service.ts
│   │   │   ├── layout/
│   │   │   │   ├── shell/shell.component.ts   ← App shell with sidenav
│   │   │   │   ├── navbar/navbar.component.ts ← Top bar
│   │   │   │   └── sidebar/sidebar.component.ts ← Navigation menu
│   │   │   ├── modules/
│   │   │   │   ├── auth/               ← Login, Register, Forgot Password
│   │   │   │   ├── dashboard/          ← Stats, charts, upcoming events
│   │   │   │   ├── clients/            ← List, Form, Detail
│   │   │   │   ├── orders/             ← List, Form (autocomplete client), Detail+Tabs
│   │   │   │   ├── payments/           ← Overdue payment tracking
│   │   │   │   ├── expenses/           ← CRUD + category breakdown
│   │   │   │   ├── photos/             ← Gallery, upload, client selection
│   │   │   │   ├── workflow/           ← 10-stage visual pipeline
│   │   │   │   ├── calendar/           ← FullCalendar with event color-coding
│   │   │   │   ├── albums/             ← Album status tracking
│   │   │   │   ├── reports/            ← Revenue charts, export
│   │   │   │   ├── settings/           ← Theme, account, system info
│   │   │   │   └── client-portal/      ← External client photo selection portal
│   │   │   └── shared/
│   │   │       └── models/
│   │   │           ├── api.models.ts
│   │   │           ├── auth.models.ts
│   │   │           └── order.models.ts
│   │   ├── environments/
│   │   │   ├── environment.ts
│   │   │   └── environment.prod.ts
│   │   ├── styles/styles.scss          ← Material themes + global classes
│   │   └── index.html
│   ├── angular.json
│   ├── package.json
│   ├── proxy.conf.json                 ← Dev proxy to backend
│   └── tsconfig.json
│
├── database/
│   ├── schema.sql                      ← Full PostgreSQL schema with ENUMs, indexes
│   └── seed.sql                        ← Sample data + default users
│
├── docker/
│   ├── Dockerfile.backend              ← Multi-stage Maven + JRE build
│   ├── Dockerfile.frontend             ← Multi-stage Node + Nginx build
│   └── nginx.conf                      ← Angular routing + API proxy
│
├── docs/
│   ├── DEPLOYMENT.md
│   ├── ER_DIAGRAM.md
│   └── PROJECT_STRUCTURE.md
│
├── docker-compose.yml                  ← postgres + backend + frontend + pgadmin
├── .env.example                        ← Environment variable template
└── .gitignore
```
