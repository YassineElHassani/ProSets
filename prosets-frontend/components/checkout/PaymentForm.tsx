'use client';

import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { getAccessToken } from '@/lib/api';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

interface PaymentFormProps {
  assetId: string;
  assetTitle: string;
  price: number;
  onSuccess: () => void;
}

export default function PaymentForm({ assetId, assetTitle, price, onSuccess }: PaymentFormProps) {
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    try {
      setLoading(true);

      // Get access token from the session-managed /auth/access-token endpoint
      const token = await getAccessToken();

      if (!token) {
        toast.error('Please log in to continue');
        return;
      }

      // Create payment intent
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/create-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ assetId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create payment');
      }

      const { clientSecret, paymentId } = await response.json();

      // Load Stripe
      const stripe = await stripePromise;
      if (!stripe) {
        throw new Error('Failed to load Stripe');
      }

      // Redirect to Stripe Checkout
      const { error } = await stripe.confirmPayment({
        clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/payment/success?paymentId=${paymentId}`,
        },
      });

      if (error) {
        toast.error(error.message || 'Payment failed');
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error(error instanceof Error ? error.message : 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Complete Purchase</CardTitle>
        <CardDescription>
          You are purchasing: <span className="font-semibold">{assetTitle}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-secondary p-4">
          <span className="text-lg font-semibold">Total Amount:</span>
          <span className="text-2xl font-bold">${(price / 100).toFixed(2)}</span>
        </div>

        <div className="space-y-2 text-sm text-muted-foreground">
          <p>✓ Instant access after purchase</p>
          <p>✓ Download source files anytime</p>
          <p>✓ Secure payment via Stripe</p>
        </div>

        <Button 
          onClick={handlePayment} 
          disabled={loading} 
          className="w-full"
          size="lg"
        >
          {loading ? 'Processing...' : `Pay $${(price / 100).toFixed(2)}`}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Powered by Stripe. Your payment information is secure.
        </p>
      </CardContent>
    </Card>
  );
}
