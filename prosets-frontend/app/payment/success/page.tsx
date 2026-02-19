'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, Download, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useApi } from '@/lib/api';
import { toast } from 'sonner';

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { post } = useApi();
  const [confirming, setConfirming] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const paymentId = searchParams.get('paymentId');

  useEffect(() => {
    const confirmPayment = async () => {
      if (!paymentId) {
        setError('Payment ID not found');
        setConfirming(false);
        return;
      }

      try {
        await post(`/payments/${paymentId}/confirm`, {});
        toast.success('Payment confirmed successfully!');
        setConfirming(false);
      } catch (err) {
        console.error('Payment confirmation error:', err);
        setError('Failed to confirm payment');
        toast.error('Payment confirmation failed');
        setConfirming(false);
      }
    };

    confirmPayment();
  }, [paymentId, post]);

  if (confirming) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <CardTitle>Confirming Payment</CardTitle>
            <CardDescription>Please wait while we process your payment...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
              <span className="text-3xl">❌</span>
            </div>
            <CardTitle className="text-destructive">Payment Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={() => router.push('/assets')} className="w-full">
              <Home className="mr-2 h-4 w-4" />
              Back to Assets
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
            <CheckCircle className="h-10 w-10 text-green-500" />
          </div>
          <CardTitle>Payment Successful!</CardTitle>
          <CardDescription>
            Thank you for your purchase. Your digital asset is now available.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border bg-secondary/50 p-4">
            <p className="text-sm text-muted-foreground">
              You can now access your purchased asset and download the source files from your
              dashboard.
            </p>
          </div>

          <div className="flex gap-2">
            <Button asChild className="flex-1">
              <Link href="/dashboard/buyer">
                <Download className="mr-2 h-4 w-4" />
                My Purchases
              </Link>
            </Button>
            <Button asChild variant="outline" className="flex-1">
              <Link href="/assets">
                <Home className="mr-2 h-4 w-4" />
                Browse More
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
