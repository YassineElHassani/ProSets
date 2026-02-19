'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, ShoppingBag, AlertCircle, Package } from 'lucide-react';
import { useApi } from '@/lib/api';
import type { Order, PaginatedResponse } from '@/types';
import Link from 'next/link';
import Image from 'next/image';
import { toast } from 'sonner';

export default function BuyerDashboard() {
  const { user, isLoading: authLoading } = useUser();
  const isAuthenticated = !!user;
  const api = useApi();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState({ totalPurchases: 0, totalSpent: 0 });
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = '/auth/login?returnTo=/dashboard/buyer';
    } else if (isAuthenticated) {
      fetchOrders();
      fetchStats();
    }
  }, [isAuthenticated, authLoading]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get('/orders/buyer/me');
      const data: PaginatedResponse<Order> = await response.json();
      setOrders(data.data);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      toast.error('Failed to load your purchases');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/orders/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleDownload = async (orderId: string) => {
    try {
      setDownloading(orderId);
      const response = await api.get(`/orders/${orderId}/download`);
      const data = await response.json();
      
      // Open download URL in new tab
      window.open(data.downloadUrl, '_blank');
      toast.success('Download started successfully');
    } catch (error) {
      console.error('Download failed:', error);
      toast.error('Failed to generate download link. Please try again.');
    } finally {
      setDownloading(null);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-8">
          <Skeleton className="h-8 w-64 mb-4" />
          <Skeleton className="h-32 w-full" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Buyer Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your purchases and download your assets
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Purchases</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalPurchases}</div>
              <p className="text-xs text-muted-foreground">Assets you own</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalSpent}</div>
              <p className="text-xs text-muted-foreground">Lifetime spending</p>
            </CardContent>
          </Card>
        </div>

        {/* Orders */}
        <Card>
          <CardHeader>
            <CardTitle>My Purchases</CardTitle>
            <CardDescription>
              Download and manage your purchased assets
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No purchases yet</h3>
                <p className="text-muted-foreground mb-4">
                  Start exploring our marketplace
                </p>
                <Button asChild>
                  <Link href="/assets">Browse Assets</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <Card key={order.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        {/* Preview Image */}
                        <div className="relative w-24 h-24 bg-muted rounded-lg overflow-hidden shrink-0">
                          {order.asset?.previewUrls?.[0] ? (
                            <Image
                              src={order.asset.previewUrls[0]}
                              alt={order.asset.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                        </div>

                        {/* Order Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <div>
                              <h3 className="font-semibold text-lg mb-1">
                                {order.asset?.title}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                Purchased on {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <Badge
                              variant={order.status === 'COMPLETED' ? 'default' : 'secondary'}
                            >
                              {order.status}
                            </Badge>
                          </div>

                          <div className="flex items-center justify-between mt-4">
                            <span className="font-semibold">
                              ${order.payment?.amount}
                            </span>
                            {order.status === 'COMPLETED' && (
                              <Button
                                onClick={() => handleDownload(order.id)}
                                disabled={downloading === order.id}
                              >
                                {downloading === order.id ? (
                                  'Generating...'
                                ) : (
                                  <>
                                    <Download className="mr-2 h-4 w-4" />
                                    Download
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <footer className="border-t py-8 mt-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; 2026 ProSets. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
