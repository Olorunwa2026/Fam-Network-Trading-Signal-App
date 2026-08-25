# Trading Signals Platform

Real-time trading signal platform with a web admin dashboard and mobile subscriber app.

## Project Structure

```
/
├── backend/          # Node.js + Express + TypeScript API
├── web-admin/        # React + Vite + Tailwind admin dashboard
├── mobile/           # React Native (Expo) subscriber app
└── README.md
```

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Expo CLI (`npm install -g expo-cli`)
- Firebase project with Cloud Messaging enabled

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your PostgreSQL credentials and JWT secrets
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Backend runs on `http://localhost:3001`.

**Default admin login:**
- Email: `admin@tradingsignals.com`
- Password: `Admin123!`

### 2. Web Admin Dashboard

```bash
cd web-admin
npm install
npm run dev
```

Dashboard runs on `http://localhost:5173`. API calls are proxied to the backend.

### 3. Mobile App

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go (iOS/Android).

## Firebase Setup (Push Notifications)

1. Create a Firebase project at https://console.firebase.google.com
2. Enable Cloud Messaging in Project Settings
3. For Android: Download `google-services.json` and place in `mobile/`
4. For iOS: Download `GoogleService-Info.plist` and add to your Xcode project
5. For the backend: Generate a service account key (JSON) and save as `backend/firebase-service-account.json`

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register subscriber |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/profile` | Get profile (auth required) |
| PUT | `/api/auth/profile` | Update profile (auth required) |

### Signals (auth required)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/signals` | List signals (paginated, filterable) |
| GET | `/api/signals/stats` | Dashboard stats (admin only) |
| GET | `/api/signals/assets` | Available asset list |
| GET | `/api/signals/:id` | Get signal detail + feedback |
| POST | `/api/signals` | Create signal (admin only) |
| PUT | `/api/signals/:id` | Update signal/status (admin only) |
| DELETE | `/api/signals/:id` | Delete signal (admin only) |

### Feedback (auth required)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/feedback/signal/:signalId` | Get feedback for signal |
| POST | `/api/feedback/signal/:signalId` | Leave feedback |
| PUT | `/api/feedback/:id` | Update own feedback |
| DELETE | `/api/feedback/:id` | Delete feedback |

### Notifications (auth required)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/notifications/fcm-token` | Register FCM token |
| GET | `/api/notifications/delivery/:signalId` | Delivery stats (admin) |
| POST | `/api/notifications/read/:signalId` | Mark signal as read |

## Query Parameters for GET /api/signals

- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20)
- `status` (string): Filter by status (ACTIVE, HIT_TP, HIT_SL, CANCELLED, EXPIRED)
- `asset` (string): Filter by asset name
- `dateFrom` (string): ISO date string
- `dateTo` (string): ISO date string

## Real-Time Updates

The backend uses Socket.IO for live feed updates:
- Subscribers join the "subscribers" room on connection
- New signals broadcast as `new_signal` events
- Status changes broadcast as `signal_status_update` events
- Authenticate socket connection with JWT in `auth.token`

## Deployment

### Backend (Docker)

```bash
cd backend
docker build -t trading-signals-api .
docker run -p 3001:3001 --env-file .env trading-signals-api
```

### Web Admin

```bash
cd web-admin
npm run build
# Deploy the dist/ folder to any static host (Vercel, Netlify, etc.)
```

### Mobile

```bash
cd mobile
npx expo build:android  # or build:ios
# Or use EAS Build: eas build --platform all
```

## Environment Variables

See `.env.example` files in each directory for required variables.

## Architecture Notes

- Admin creates signals from the web dashboard
- Signals trigger push notifications (FCM) to all subscribers
- Open mobile apps receive live updates via WebSocket
- Notification delivery is retried up to 3 times with logging
- Rate limiting on auth, signal creation, and feedback endpoints
- Role-based access: admin endpoints are strictly separated
