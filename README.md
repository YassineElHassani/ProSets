# ProSets - Digital Assets Marketplace

A marketplace for selling digital assets (3D models, code snippets, Notion templates) with secure file delivery and payment processing.

## Project Structure
```
prosets/
├── prosets-frontend/    # Next.js 14+ with App Router
└── prosets-backend/     # NestJS REST API
```

## Tech Stack

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + Shadcn/ui
- **Authentication**: Auth0
- **State Management**: React Hooks

### Backend
- **Framework**: NestJS
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma / TypeORM
- **Authentication**: Auth0 + JWT
- **Storage**: AWS S3
- **Payments**: Stripe

## Prerequisites

- Node.js 18+ 
- npm/yarn/pnpm
- PostgreSQL 14+
- AWS Account (for S3)
- Stripe Account
- Auth0 Account

## Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/YassineElHassani/ProSets.git
cd ProSets
```

### 2. Frontend Setup
```bash
cd prosets-frontend
npm install
cp .env.example .env.local
# Edit .env.local with your credentials
npm run dev
```

Frontend runs on: http://localhost:3000

### 3. Backend Setup
```bash
cd prosets-backend
npm install
cp .env.example .env
# Edit .env with your credentials
npm run start:dev
```

Backend runs on: http://localhost:3001

## Environment Variables

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_AUTH0_DOMAIN=your-auth0-domain
NEXT_PUBLIC_AUTH0_CLIENT_ID=your-client-id
AUTH0_SECRET=your-auth0-secret
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your-stripe-key
```

### Backend (.env)
```
DATABASE_URL=postgresql://user:password@localhost:5432/prosets
AUTH0_DOMAIN=your-auth0-domain
AUTH0_AUDIENCE=your-api-identifier
JWT_SECRET=your-jwt-secret
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET_PUBLIC=prosets-previews
AWS_S3_BUCKET_PRIVATE=prosets-assets
STRIPE_SECRET_KEY=your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=your-webhook-secret
```

## Development

### Run linting
```bash
# Frontend
cd prosets-frontend && npm run lint

# Backend
cd prosets-backend && npm run lint
```

### Format code
```bash
# Frontend
cd prosets-frontend && npm run format

# Backend
cd prosets-backend && npm run format
```

### Run tests
```bash
# Backend
cd prosets-backend && npm run test
```

## API Documentation

Once the backend is running, visit:
- Swagger UI: http://localhost:3001/api/docs

