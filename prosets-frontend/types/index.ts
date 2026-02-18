export enum UserRole {
  BUYER = 'BUYER',
  SELLER = 'SELLER',
  ADMIN = 'ADMIN',
}

export enum AssetCategory {
  MODELS_3D = 'MODELS_3D',
  CODE_SNIPPETS = 'CODE_SNIPPETS',
  NOTION_TEMPLATES = 'NOTION_TEMPLATES',
  OTHER = 'OTHER',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export interface User {
  id: string;
  auth0Id: string;
  email: string;
  name?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
  _count?: {
    soldAssets: number;
    orders: number;
  };
}

export interface Asset {
  id: string;
  title: string;
  description: string;
  price: number;
  category: AssetCategory;
  previewUrls: string[];
  sourceKey: string;
  fileSize?: number;
  fileName?: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  sellerId: string;
  seller?: {
    id: string;
    name?: string;
    email?: string;
  };
  _count?: {
    orders: number;
  };
}

export interface Order {
  id: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  buyerId: string;
  assetId: string;
  paymentId: string;
  buyer?: {
    id: string;
    name?: string;
    email?: string;
  };
  asset?: Asset;
  payment?: Payment;
}

export interface Payment {
  id: string;
  amount: number;
  status: PaymentStatus;
  stripePaymentIntentId: string;
  createdAt: string;
  updatedAt: string;
  buyerId: string;
  sellerId: string;
  buyer?: {
    id: string;
    name?: string;
    email?: string;
  };
  seller?: {
    id: string;
    name?: string;
    email?: string;
  };
  order?: Order;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AssetFilters {
  page?: number;
  limit?: number;
  search?: string;
  category?: AssetCategory;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'newest' | 'oldest' | 'price-asc' | 'price-desc';
}
