# VOLTGO — Your Power. Your Journey.

A full-stack 3D EV Charging Discovery, Slot Booking, Smart Navigation, and Emergency Low-Battery Rescue platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Three.js / React Three Fiber**, **OpenStreetMap + Leaflet + OSRM**, **PostgreSQL**, **Prisma ORM**, and **Razorpay Checkout**.

---

## Core Features

1. **Futuristic 3D Brand & Homepage**: Interactive Three.js / React Three Fiber 3D VOLTGO wordmark with rotating electric rings, glassmorphism dark navy/cyan/neon-green UI, animated EV car & scooter visuals, English & Tamil (`EN` / `தமிழ்`) localization, and smart Cost & Range calculators.
2. **Authentication & Role-Based Security**: Registration, Login, Logout, Email Verification, Forgot/Reset Password, HTTP-only signed JWT sessions (`jose`), bcrypt password hashing, rate limiting, and Zod validation for `EV_USER`, `STATION_OWNER`, and `ADMIN` roles.
3. **Live Location & Nearby Stations (`/explore`)**: Browser Geolocation API with city/area/PIN search fallback, OpenStreetMap + Leaflet markers, filtering by vehicle type, connector type, distance, price, and availability.
4. **VOLTGO Emergency Mode (`/emergency`)**: Low-battery rescue UI accepting battery %, EV type, and user-entered estimated remaining range (clearly marked as approximate) to prioritize the nearest reachable charging station, draw range circles, and launch OSRM / Google Maps navigation or Emergency Assistance SOS.
5. **Smart OSRM Navigation**: Server-proxied OpenStreetMap OSRM route geometry, road distance, and travel time (with transparent Haversine fallback and explicit notice that live traffic is not included) plus Google Maps deep links.
6. **Atomic Booking & Double-Book Guard (`/stations/[id]`)**: Port-level hourly reservations inside PostgreSQL transactions using a unique active lock key (`connectorId:slotDate:startTime:portNumber`) so concurrent double-bookings are rejected at the database level.
7. **Razorpay Test Checkout & Backend Verification (`/bookings/[id]`)**: Order creation via Razorpay API + HMAC-SHA256 signature verification on the backend before marking payments `PAID`. Includes a clearly labeled local test-mode fallback when Razorpay keys are not set in `.env`.
8. **Role Dashboards**:
   - **EV Rider (`/dashboard`)**: Vehicles CRUD, bookings, favorites, notifications, payment receipts, profile & language settings.
   - **Station Owner (`/owner`)**: Interactive map coordinate picker, station registration (queued for Admin approval), port/price management, booking confirmation/completion, earnings & reviews.
   - **Admin (`/admin`)**: Station approval/rejection queue, user suspension, bookings & payment logs, and support/emergency/reported-station triage.

---

## Local Setup

### 1. Prerequisites
- Node.js 20+ (v22 LTS recommended)
- PostgreSQL 15+ (via local PostgreSQL or Docker `docker compose up -d`)

### 2. Configure Environment
```bash
cp .env.example .env
```
Update `DATABASE_URL` and `JWT_SECRET` in `.env`. Optionally add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, and `SMTP_*` variables.

### 3. Install, Migrate & Seed Demo Data
```bash
npm install
npx prisma migrate dev
npm run db:seed
```
> **Note:** Seeded stations are explicitly flagged `isDemo = true` and render a **Demo Station** badge in the UI.

### 4. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`.

### Seeded Demo Accounts (Password: `Voltgo@123`)
| Role | Email | Portal |
| :--- | :--- | :--- |
| EV Rider | `rider@voltgo.demo` | `/dashboard` |
| Station Owner | `owner@voltgo.demo` | `/owner` |
| Admin | `admin@voltgo.demo` | `/admin` |
