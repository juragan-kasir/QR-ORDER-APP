# Bisa Makan - QR Order App

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)

Customer-facing QR code ordering app for restaurants and food businesses. Scan QR code at table → browse menu → place order → track status in real-time.

> **Checkpoint:** reconciled against `master` `7874bb4` on 2026-12-05. 33 Vitest files; UI copy is Indonesian (no i18n framework yet).

## Tech Stack

| Category | Technology |
|----------|-----------|
| **Framework** | React 19, Vite 8 |
| **Language** | TypeScript 6 |
| **Styling** | Tailwind CSS 4 |
| **State Management** | Zustand 5 |
| **Routing** | React Router v7 |
| **HTTP** | Axios |
| **Animation** | Framer Motion |
| **Icons** | Lucide React |
| **Tests** | Vitest 4 + Testing Library (jsdom) |

---

## Getting Started

### Prerequisites

- Node.js v20+
- npm or yarn

### Installation

```bash
git clone https://github.com/juragan-kasir/QR-ORDER-APP.git
cd QR-ORDER-APP
npm install
```

### Environment Variables

Create `.env` file:

```env
VITE_API_BASE_URL=https://api-bisa-nota.vercel.app
```

`VITE_API_BASE_URL` is required in production builds (a missing value throws at load; dev falls back to `http://localhost:5001`). Vite inlines it at build time.

### Development

```bash
npm run dev
```

### Build

```bash
npm run build      # tsc -b && vite build
npm run preview
npm run lint
npm test           # vitest run (33 files)
```

---

## Project Structure

```
src/
├── components/          # Reusable UI components
├── pages/               # Page components
├── services/            # API service layer
├── store/               # Zustand stores
├── hooks/               # Custom React hooks
├── test/                # Vitest setup
├── types/               # TypeScript type definitions
├── utils/               # Utility functions
├── App.tsx              # Root component
└── main.tsx             # Entry point
```

---

## Features

- **QR Code Scanning** - Instant menu access via QR code at table
- **Real-time Order Tracking** - Live status updates via polling
- **Product Browsing** - Category-based menu with search
- **Cart Management** - Add, edit, remove items
- **Order History** - View past orders and reorder; orders show the outlet's daily sequence number, not the raw order id
- **Pesan Lagi** - Adds another round to the table's unpaid order instead of opening a new bill
- **Backend-quoted totals** - Payment shows the backend quote (campaign discount and charged total), so the app never computes a price of its own
- **Grosir pricing** - The cart follows wholesale quantity breaks
- **Stock-aware menu** - Recipe dishes show *Habis* only when their ingredients run out; finished goods linked to an inventory item show that item's stock
- **Table label** - Shows the table's label from the QR
- **Friendly states** - Customer-facing error and empty screens, automatic waiter-call status, remembers the diner's name, character counters on customer inputs
- **Diner session privacy** - Order history is keyed to a per-device diner session (`bisamakan-diner-session:<store>`), not the printed table QR, so diners at one table do not see each other's orders
- **Waiter call** - Request a waiter from the table (`/waiter`)
- **Closed-store handling** - Shows closed state from `isOpen`/`nextOpenAt`; ordering a closed/archived store returns `STORE_CLOSED`/`STORE_ARCHIVED`
- **Responsive Design** - Mobile-first UI
- **Error Boundaries** - Graceful error handling with retry

---

## Routes

`/` (menu) · `/product/:id` · `/detail-product/:id` (redirect) · `/cart` · `/checkout` · `/payment` · `/orders` · `/waiter` · `/history` · `*` (not found) — `src/App.tsx`.

## Deployment

- **Production**: https://order-app-dun.vercel.app (Vercel, from `master`; there is no `development` branch here)
- **CI**: `.github/workflows/ci.yml` runs lint + test + build + a localhost-leak guard, but it has not run since 2026-10-19 (GitHub Actions disabled at the organisation level) — run `npm run lint && npm test && npm run build` locally before pushing.

---

## Related

- [API Reference](./docs/API.md) — every backend endpoint this app calls (public customer endpoints, payloads, error codes, caching)
- [Backend API](https://github.com/juragan-kasir/BE-POS-App)
- [Frontend App](https://github.com/juragan-kasir/FE-POS-App)
