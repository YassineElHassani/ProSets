'use client';

import { useState } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import { useParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShoppingCart, CheckCircle, AlertCircle } from 'lucide-react';
import Image from 'next/image';
import type { AssetCategory } from '@/types';
import { toast } from 'sonner';
import PaymentForm from '@/components/checkout/PaymentForm';
import { useAsset } from '@/hooks/useAssets';
import { usePurchaseCheck } from '@/hooks/useOrders';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const categoryLabels: Record<AssetCategory, string> = {
  MODELS_3D: '3D Models',
  CODE_SNIPPETS: 'Code Snippets',
  NOTION_TEMPLATES: 'Notion Templates',
  OTHER: 'Other',
};

export default function AssetDetailPage() {
  const params = useParams();
  const { user } = useUser();
  const isAuthenticated = !!user;
  
  const { asset, isLoading, isError } = useAsset(params.id as string);
  const { hasPurchased } = usePurchaseCheck(isAuthenticated ? params.id as string : '');
  
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const handlePurchase = () => {
    if (!isAuthenticated) {
      window.location.href = `/auth/login?returnTo=/assets/${params.id}`;
      return;
    }

    setShowPaymentForm(true);
  };

  const handlePaymentSuccess = () => {
    toast.success('Purchase successful!');
    setShowPaymentForm(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="aspect-video w-full" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (isError || !asset) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-8">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Asset not found</AlertDescription>
          </Alert>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Preview Images */}
          <div className="space-y-4">
            <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
              {asset.previewUrls && asset.previewUrls[0] ? (
                <Image
                  src={asset.previewUrls[0]}
                  alt={asset.title}
                  fill
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-muted-foreground">No preview available</span>
                </div>
              )}
            </div>
            {asset.previewUrls && asset.previewUrls.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {asset.previewUrls.slice(1).map((url, i) => (
                  <div key={i} className="relative aspect-square bg-muted rounded-lg overflow-hidden">
                    <Image
                      src={url}
                      alt={`Preview ${i + 2}`}
                      fill
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Asset Info */}
          <div className="space-y-6">
            <div>
              <Badge variant="secondary" className="mb-2">
                {categoryLabels[asset.category]}
              </Badge>
              <h1 className="text-4xl font-bold mb-2">{asset.title}</h1>
              <p className="text-muted-foreground">
                by {asset.seller?.name || 'Unknown Seller'}
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-3xl">${asset.price}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {hasPurchased ? (
                  <Alert>
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>
                      You already own this asset. Check your purchases in the dashboard.
                    </AlertDescription>
                  </Alert>
                ) : showPaymentForm ? (
                  <PaymentForm
                    assetId={asset.id}
                    assetTitle={asset.title}
                    price={Math.round(Number(asset.price) * 100)}
                    onSuccess={handlePaymentSuccess}
                  />
                ) : (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handlePurchase}
                  >
                    <ShoppingCart className="mr-2 h-5 w-5" />
                    Purchase Now
                  </Button>
                )}

                {asset.fileSize && (
                  <div className="text-sm text-muted-foreground">
                    File size: {(asset.fileSize / 1024 / 1024).toFixed(2)} MB
                  </div>
                )}
              </CardContent>
            </Card>

            <div>
              <h2 className="text-xl font-semibold mb-2">Description</h2>
              <p className="text-muted-foreground whitespace-pre-wrap">
                {asset.description}
              </p>
            </div>

            {asset._count && asset._count.orders > 0 && (
              <div className="text-sm text-muted-foreground">
                {asset._count.orders} {asset._count.orders === 1 ? 'sale' : 'sales'}
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; 2026 ProSets. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
