# BONGORA — Multi-Vendor Clothing E-Commerce Marketplace

BONGORA is a full-stack multi-vendor clothing marketplace built with the **MERN stack + TypeScript** (`MongoDB`, `Express.js`, `React`, `Node.js`, `Tailwind CSS`). It supports three role-isolated user experiences: **Customer**, **Seller**, and **Administrator**.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, React Router DOM, Tailwind CSS v4
- **Backend:** Node.js, Express 5, TypeScript, Mongoose 9, Zod, JWT (`HTTP-only` cookies), bcryptjs, Multer, Cloudinary
- **Database:** MongoDB Atlas / Local MongoDB

---

## Project Structure

```text
BONGORA/
├── backend/
│   ├── src/
│   │   ├── config/         # DB, Cloudinary, Multer
│   │   ├── controllers/    # Route handlers
│   │   ├── middlewares/    # Auth, RBAC, Validation, Upload, ErrorHandler
│   │   ├── models/         # Mongoose schemas (15+ collections)
│   │   ├── routes/         # Express REST API routes
│   │   ├── scripts/        # Verification & reconciliation scripts
│   │   ├── seeds/          # Admin seed script
│   │   ├── services/       # Transactional business logic
│   │   ├── utils/          # JWT & Cloudinary helpers
│   │   └── validations/    # Zod request schemas
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # Layout, Navbar, Footer, ProtectedRoute, Storefront widgets
│   │   ├── context/        # AuthContext
│   │   └── pages/          # Customer, Seller, Admin, and Common pages
│   └── .env.example
├── Bongora_Postman_Collection.json
└── package.json            # Monorepo scripts
```

---

## Setup & Installation

### 1. Install Dependencies
```bash
cd BONGORA
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Variables
Copy the example files and fill in your credentials:
- `backend/.env` (from `backend/.env.example`):
  - `PORT`, `NODE_ENV`, `FRONTEND_URL`
  - `MONGODB_URI`, `JWT_SECRET`
  - `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `ENABLE_SIMULATED_PAYMENTS=true` (for dev/test mode)
- `frontend/.env` (from `frontend/.env.example`):
  - `VITE_API_URL=http://localhost:5000/api`

### 3. Seed Initial Admin Account
```bash
npm run seed:admin
```

### 4. Run in Development
Start backend and frontend in separate terminals:
```bash
npm run dev:backend
npm run dev:frontend
```

---

## Available Scripts (from `BONGORA/`)

| Script | Description |
| --- | --- |
| `npm run dev:backend` | Run Express API in watch mode (`http://localhost:5000`) |
| `npm run dev:frontend` | Run Vite React app (`http://localhost:5173`) |
| `npm run build` | Compile backend (`tsc`) and build frontend (`vite build`) |
| `npm run lint:frontend` | Run `oxlint` across frontend source files |
| `npm run seed:admin` | Seed initial administrator user |
| `npm --prefix backend run test:api` | Run baseline API & security verification script |

---

## Key Features Implemented

- **Authentication & RBAC:** HTTP-only JWT cookie auth, bcrypt password hashing, Customer / Seller / Admin route protection.
- **Seller Onboarding & Store Management:** Customer seller application, duplicate pending check, transactional store creation + role upgrade on approval, store suspension & reactivation, slug-based public store pages (`/stores/:storeSlug`).
- **Catalog & Variants:** Categories & subcategories, Cloudinary product images, size/color variants with auto-generated SKUs and variant-level stock.
- **Shopping & Multi-Vendor Checkout:** Wishlist, Cart with price/availability revalidation, Addresses, Seller-wise sub-order splitting, atomic stock deduction & cancellation stock restoration.
- **Payments & Coupons:** COD (with admin verification) & Simulated payments (with retry attempts), percentage/fixed coupons with proportional per-seller & per-item discount allocation.
- **Reviews, Returns, Notifications & Commissions:** Verified-purchase reviews with moderation, transactional return/refund workflow, global commission rate & automatic seller earnings/refund adjustments, and in-app notifications.

---

## Production Build & Deployment

1. Build both apps:
   ```bash
   npm run build
   ```
2. **Backend Hosting (Render / Railway / VPS):**
   - Set all production environment variables (`NODE_ENV=production`, `FRONTEND_URL=https://your-frontend-domain`, `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`).
   - Start command: `npm --prefix backend run start`
3. **Frontend Hosting (Vercel / Netlify):**
   - Build command: `npm run build` (inside `frontend/`)
   - Output directory: `dist`
   - Set `VITE_API_URL` to your deployed backend `/api` URL.
