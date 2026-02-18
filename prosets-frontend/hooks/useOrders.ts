import useSWR from 'swr';
import { useApi } from '@/lib/api';
import type { Asset } from '@/types';

interface Order {
  id: string;
  assetId: string;
  buyerId: string;
  sellerId: string;
  priceInCents: number;
  status: string;
  createdAt: string;
  asset?: Asset;
}

export function useOrders() {
  const api = useApi();
  
  const fetcher = async (url: string) => {
    const response = await api.get(url);
    if (!response.ok) throw new Error('Failed to fetch orders');
    return response.json();
  };

  const { data, error, isLoading, mutate } = useSWR<Order[]>(
    '/orders/my-purchases',
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 30000, // 30 seconds
    }
  );

  return {
    orders: data ?? [],
    isLoading,
    isError: error,
    mutate,
  };
}

export function usePurchaseCheck(assetId: string) {
  const api = useApi();
  
  const fetcher = async (url: string) => {
    const response = await api.get(url);
    if (!response.ok) return { hasPurchased: false };
    return response.json();
  };

  const { data, error, isLoading } = useSWR<{ hasPurchased: boolean }>(
    assetId ? `/orders/check-purchase/${assetId}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000, // 1 minute
    }
  );

  return {
    hasPurchased: data?.hasPurchased ?? false,
    isLoading,
    isError: error,
  };
}
