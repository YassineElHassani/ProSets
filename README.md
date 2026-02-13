# ProSets - Digital Assets Marketplace

A fully functional marketplace for buying and selling digital assets (3D models, code snippets, Notion templates, UI kits) with secure file delivery, payment processing, and comprehensive admin controls.

## Project Status: **Complete - Production Ready!**

### Completed Features
- Complete authentication system with Auth0 JWT
- Full asset management (upload, browse, search, purchase)
- Stripe payment integration with webhooks
- Secure file downloads with AWS S3 presigned URLs
- Modern UI with Shadcn/ui components
- Toast notification system (Sonner)
- Mobile-responsive design across all pages
- Role-based access control (BUYER, SELLER, ADMIN)
- Admin dashboard with platform controls
- Comprehensive error handling (404, 500, unauthorized pages)

---

## Project Structure
```
prosets/
├── prosets-frontend/    # Next.js 14+ with App Router
└── prosets-backend/     # NestJS REST API
```

## Tech Stack

### Frontend
- **Framework**: Next.js 16.1.5 (App Router with React Server Components)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4 + Shadcn/ui (22 components)
- **Authentication**: Auth0 React SDK
- **Payments**: Stripe.js (@stripe/stripe-js)
- **Notifications**: Sonner (toast library)
- **Icons**: Lucide React

### Backend
- **Framework**: NestJS with TypeScript
- **Database**: PostgreSQL 14 with Prisma 7
- **Authentication**: Auth0 JWT + passport-jwt
- **Storage**: AWS S3 (presigned URLs)
- **Payments**: Stripe SDK (API v2026-01-28.clover)
- **Validation**: class-validator, class-transformer

### Infrastructure
- **Database**: Docker PostgreSQL container
- **File Storage**: AWS S3 (two buckets: public/private)
- **API Endpoints**: 29 RESTful routes

---

## Prerequisites

- Node.js 18+ 
- npm/yarn/pnpm
- PostgreSQL 14+ (or Docker)
- AWS Account (S3 buckets)
- Stripe Account (test mode)
- Auth0 Account (application configured)

---

## Quick Start

### 1. Database Setup
```bash
# Start PostgreSQL with Docker
docker-compose up -d

# Run migrations
cd prosets-backend
npx prisma migrate dev
```

### 2. Backend Setup
```bash
cd prosets-backend
npm install
cp .env.example .env
# Edit .env with your credentials (see below)
npm run start:dev
```
**Backend runs on:** http://localhost:3001

### 3. Frontend Setup
```bash
cd prosets-frontend
npm install
cp .env.local.example .env.local
# Edit .env.local with your credentials (see below)
npm run dev
```
**Frontend runs on:** http://localhost:3000

---

## Environment Variables

### Frontend (.env.local)
```env
# Auth0
NEXT_PUBLIC_AUTH0_DOMAIN=your-domain.auth0.com
NEXT_PUBLIC_AUTH0_CLIENT_ID=your-client-id
NEXT_PUBLIC_AUTH0_AUDIENCE=https://prosets-api.example.com

# API
NEXT_PUBLIC_API_URL=http://localhost:3001

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_key
```

### Backend (.env)
```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/prosets

# Auth0
AUTH0_DOMAIN=your-domain.auth0.com
AUTH0_AUDIENCE=your-api-audience
JWKS_URI=https://your-domain.auth0.com/.well-known/jwks.json

# AWS S3
AWS_REGION=eu-north-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_PREVIEW_BUCKET=prosets-previews-dev
S3_ASSET_BUCKET=prosets-assets-dev

# Stripe
STRIPE_SECRET_KEY=sk_test_your_key
STRIPE_WEBHOOK_SECRET=whsec_your_secret

# Server
PORT=3001
NODE_ENV=development
```

---

## API Endpoints

### Authentication & Users
- `GET /auth/health` - Health check
- `GET /users/me` - Get current user profile
- `GET /users` - List all users (admin only)
- `GET /users/:id` - Get user by ID
- `PATCH /users/:id` - Update user profile
- `PATCH /users/:id/role` - Update user role (admin only)
- `DELETE /users/:id` - Delete user (admin only)

### Assets
- `POST /assets` - Upload new asset (seller/admin)
- `GET /assets` - Browse assets with pagination/search/filters
- `GET /assets/:id` - Get asset details
- `PATCH /assets/:id` - Update asset (owner/admin)
- `PATCH /assets/:id/publish` - Publish asset (admin)
- `DELETE /assets/:id` - Delete asset (owner/admin)

### Orders & Payments
- `POST /payments/create-payment-intent` - Initiate payment
- `POST /payments/webhook` - Stripe webhook handler
- `GET /orders` - List user's orders
- `GET /orders/:id` - Get order details
- `GET /orders/:id/download` - Download purchased asset

### Storage
- `POST /storage/upload-preview` - Upload preview image
- `POST /storage/upload-asset` - Upload asset file
- `POST /storage/download-url` - Generate presigned URL

**For complete API documentation, see [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)**

---

## Testing

### Stripe Test Cards
Use these cards for testing payments:
- **Success:** `4242 4242 4242 4242`
- **Decline:** `4000 0000 0000 0002`
- **3D Secure:** `4000 0025 0000 3155`

Expiry: Any future date | CVC: Any 3 digits

---

## Key Features

### For Buyers
- Browse digital assets with search, filters, and sorting
- View detailed asset information with previews
- Purchase assets securely with Stripe
- Download purchased files anytime (presigned URLs)
- Track purchase history and spending

### For Sellers
- Upload digital assets with preview images
- Set pricing and categories
- Publish/unpublish assets
- View earnings and sales statistics
- Manage asset inventory

### For Admins
- Manage all users and roles
- Moderate all assets (publish/delete)
- View all orders and transactions
- Monitor platform statistics and revenue

---

## Architecture

### Security
- JWT authentication with Auth0
- Role-based authorization (BUYER/SELLER/ADMIN)
- Private file storage with presigned URLs (5-min expiry)
- Input validation on all endpoints
- CORS protection
- SQL injection prevention via Prisma

### Scalability
- Pagination on all list endpoints
- Efficient database queries with Prisma
- S3 for scalable file storage
- Stateless authentication with JWT
- Modular NestJS architecture
- Horizontal scaling ready

---

## Screenshots

### Homepage
Landing page with hero section, feature highlights, and call-to-action buttons.

### Asset Catalog
Browse digital assets with search, category filters, and pagination.

### Asset Details
Detailed view with preview image, description, pricing, and purchase button.

### Buyer Dashboard
View purchase history, track spending, and download purchased assets.

### Seller Dashboard
Manage uploaded assets, view earnings, and track sales statistics.

### Admin Dashboard
Platform controls for managing users, assets, orders, and viewing analytics.

### Payment Flow
Secure Stripe checkout with multiple payment methods and real-time validation.

*Screenshots to be added after deployment*

---

## Deployment

### Prerequisites
- Production Auth0 account
- Production Stripe account (live mode)
- AWS S3 buckets (production)
- PostgreSQL database (managed or self-hosted)
- Domain name with SSL certificate

### Deployment Options

#### Backend
- **VPS/EC2**: Deploy with PM2 + Nginx
- **Docker**: Container-based deployment
- **Platform Services**: Heroku, Railway, Render

#### Frontend
- **Vercel** (Recommended): Native Next.js support
- **Netlify**: Alternative deployment platform
- **Docker**: Self-hosted option

**For complete deployment guide, see [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md)**

---

## Development

### Project Structure
```
prosets/
├── prosets-backend/
│   ├── src/
│   │   ├── auth/          # Authentication module
│   │   ├── users/         # User management
│   │   ├── assets/        # Asset management
│   │   ├── orders/        # Order processing
│   │   ├── payments/      # Stripe integration
│   │   ├── storage/       # AWS S3 integration
│   │   ├── common/        # Guards, decorators, filters
│   │   └── prisma/        # Database service
│   └── prisma/
│       └── schema.prisma  # Database schema
│
└── prosets-frontend/
    ├── app/
    │   ├── page.tsx              # Homepage
    │   ├── assets/               # Asset pages
    │   ├── dashboard/            # User dashboards
    │   ├── admin/                # Admin panel
    │   ├── auth/                 # Auth pages
    │   ├── payment/              # Payment pages
    │   ├── not-found.tsx         # 404 page
    │   ├── error.tsx             # Error boundary
    │   └── unauthorized/         # Access denied
    └── components/
        ├── ui/                   # Shadcn components
        ├── Footer.tsx            # Site footer
        └── checkout/             # Payment components
```

### Running Tests
```bash
# Backend unit tests
cd prosets-backend
npm run test

# Backend E2E tests
npm run test:e2e

# Frontend tests (if configured)
cd prosets-frontend
npm run test
```

### Code Quality
```bash
# Run ESLint
npm run lint

# Format with Prettier
npm run format

# Type checking
npm run type-check
```