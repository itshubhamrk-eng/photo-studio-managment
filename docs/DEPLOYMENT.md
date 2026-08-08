# Photography Studio Management System — Deployment Guide

## Prerequisites

| Tool         | Version  |
|--------------|----------|
| Java JDK     | 21+      |
| Maven        | 3.9+     |
| Node.js      | 20+      |
| Angular CLI  | 18+      |
| PostgreSQL   | 15+      |
| Docker       | 24+      |
| Docker Compose | 2.20+  |

---

## Quick Start with Docker (Recommended)

```bash
# 1. Clone / navigate to project root
cd photos-management-system

# 2. Create environment file
cp .env.example .env
# Edit .env with your values (DB_PASSWORD, MAIL_*, etc.)

# 3. Start all services
docker-compose up -d

# 4. Check health
docker-compose ps
docker-compose logs -f backend

# Access points:
# Frontend:   http://localhost:80
# Backend API: http://localhost:8080/api
# Swagger UI:  http://localhost:8080/api/swagger-ui.html
# pgAdmin:     http://localhost:5050  (dev profile only)
```

### Start with pgAdmin (dev)
```bash
docker-compose --profile dev up -d
```

---

## Manual Setup

### 1. PostgreSQL Database

```sql
-- Connect as postgres superuser
CREATE DATABASE photostudio_db;
CREATE USER studio_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE photostudio_db TO studio_user;

-- Run schema and seed
psql -U studio_user -d photostudio_db -f database/schema.sql
psql -U studio_user -d photostudio_db -f database/seed.sql
```

### 2. Backend Setup

```bash
cd backend

# Configure environment
export DB_USERNAME=studio_user
export DB_PASSWORD=your_password
export JWT_SECRET=your_64_char_base64_secret

# Run in development
mvn spring-boot:run

# Build for production
mvn clean package -DskipTests
java -jar target/photomgmt-1.0.0.jar
```

The API starts on `http://localhost:8080/api`
Swagger UI: `http://localhost:8080/api/swagger-ui.html`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install --legacy-peer-deps

# Development (with proxy to backend)
ng serve
# Opens at http://localhost:4200

# Production build
ng build --configuration production
# Output in dist/photography-studio-frontend/
```

---

## Default Login Credentials

| Role          | Username       | Password    |
|---------------|----------------|-------------|
| Admin         | admin          | admin@123   |
| Photographer  | photographer1  | photo@123   |
| Editor        | editor1        | edit@123    |

> **Change all passwords immediately after first login!**

---

## Environment Variables Reference

| Variable              | Description                          | Default        |
|-----------------------|--------------------------------------|----------------|
| `DB_USERNAME`         | PostgreSQL username                  | postgres       |
| `DB_PASSWORD`         | PostgreSQL password                  | postgres       |
| `JWT_SECRET`          | JWT signing secret (base64, 64 chars)| (see .env.example) |
| `JWT_EXPIRATION`      | Access token expiry (ms)             | 86400000 (24h) |
| `JWT_REFRESH_EXPIRATION` | Refresh token expiry (ms)         | 604800000 (7d) |
| `MAIL_HOST`           | SMTP host                            | smtp.gmail.com |
| `MAIL_USERNAME`       | SMTP email                           | (required)     |
| `MAIL_PASSWORD`       | SMTP app password                    | (required)     |
| `STORAGE_TYPE`        | local or aws                         | local          |
| `LOCAL_STORAGE_PATH`  | Upload directory                     | ./uploads      |
| `AWS_ACCESS_KEY`      | AWS access key (if using S3)         |                |
| `AWS_SECRET_KEY`      | AWS secret (if using S3)             |                |
| `AWS_BUCKET`          | S3 bucket name                       | photography-studio |
| `AWS_REGION`          | AWS region                           | ap-south-1     |
| `CORS_ORIGINS`        | Allowed origins (comma-separated)    | http://localhost:4200 |
| `WATERMARK_TEXT`      | Watermark text on preview photos     | © Studio       |

---

## API Endpoints Overview

| Module       | Base URL           | Key Endpoints                    |
|--------------|--------------------|----------------------------------|
| Auth         | /api/auth          | POST /login, /register, /refresh |
| Clients      | /api/clients       | CRUD + search                    |
| Orders       | /api/orders        | CRUD + filters + upcoming        |
| Payments     | /api/payments      | CRUD + overdue + upcoming due    |
| Expenses     | /api/expenses      | CRUD + category breakdown        |
| Photos       | /api/photos        | Upload + gallery + selection     |
| Workflow     | /api/workflow      | Get + advance stage              |
| Dashboard    | /api/dashboard     | Stats + charts + events          |

Full API documentation: `http://localhost:8080/api/swagger-ui.html`

---

## Storage Setup

### Local Storage
Photos are stored in `./uploads/` organized as:
```
uploads/
  2025/
    ClientName_WEDDING/
      RAW/
      PREVIEW/
      SELECTED/
      EDITED/
      ALBUM/
      THUMBNAIL/
```

### AWS S3
Set `STORAGE_TYPE=aws` and configure AWS credentials.
The bucket will use the same folder structure as local storage.

---

## Production Checklist

- [ ] Change all default passwords
- [ ] Set strong JWT_SECRET (64+ char random Base64)
- [ ] Configure real SMTP credentials
- [ ] Set up SSL/TLS (HTTPS) — use nginx or Cloudflare
- [ ] Configure proper CORS origins (remove localhost)
- [ ] Set up database backups (pg_dump cron)
- [ ] Configure log aggregation
- [ ] Set up monitoring (Grafana + Prometheus via Actuator)
- [ ] Configure upload storage (S3 for scalable production)
- [ ] Review and harden firewall rules
- [ ] Enable rate limiting on auth endpoints

---

## Backup

```bash
# Database backup
pg_dump -U postgres photostudio_db > backup_$(date +%Y%m%d).sql

# Restore
psql -U postgres photostudio_db < backup_20250528.sql

# Upload backup (with Docker)
docker exec studio_postgres pg_dump -U postgres photostudio_db > backup.sql
```
