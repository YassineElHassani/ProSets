import useSWR from 'swr';
import type { Asset } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface UseAssetsOptions {
  page?: number;
  category?: string;
  search?: string;
}

interface AssetsResponse {
  assets: Asset[];
  total: number;
  page: number;
  totalPages: number;
}

const fetcher = (url: string) => fetch(url).then(res => res.json());

export function useAssets({ page = 1, category, search }: UseAssetsOptions = {}) {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  if (category) params.append('category', category);
  if (search) params.append('search', search);

  const { data, error, isLoading, mutate } = useSWR<AssetsResponse>(
    `${API_URL}/assets?${params.toString()}`,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 30000, // 30 seconds
    }
  );

  return {
    assets: data?.assets ?? [],
    total: data?.total ?? 0,
    totalPages: data?.totalPages ?? 1,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useAsset(id: string) {
  const { data, error, isLoading, mutate } = useSWR<Asset>(
    id ? `${API_URL}/assets/${id}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000, // 1 minute
    }
  );

  return {
    asset: data ?? null,
    isLoading,
    isError: error,
    mutate,
  };
}
