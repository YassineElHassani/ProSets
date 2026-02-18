'use client';

import Link from 'next/link';
import { useUser } from '@auth0/nextjs-auth0/client';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, ShoppingCart, Upload, DollarSign } from 'lucide-react';

export default function HomePage() {
  const { user } = useUser();

  const handleGetStarted = () => {
    if (user) {
      window.location.href = '/assets';
    } else {
      window.location.href = '/auth/login?returnTo=/assets';
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      {/* Hero Section */}
      <section className="flex-1 container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-4xl mx-auto text-center space-y-6 md:space-y-8">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
            Your Marketplace for
            <span className="text-primary block mt-2">Premium Digital Assets</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Buy and sell high-quality 3D models, code snippets, Notion templates, and more.
            Join our community of creators and buyers.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4">
            <Button size="lg" onClick={handleGetStarted} className="w-full sm:w-auto">
              Browse Assets
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
              <Link href="/dashboard/seller">Start Selling</Link>
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="mt-16 md:mt-24 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-5xl mx-auto">
          <Card>
            <CardHeader>
              <ShoppingCart className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Easy Purchasing</CardTitle>
              <CardDescription>
                Secure checkout with Stripe. Instant access to purchased assets.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• One-click downloads</li>
                <li>• Lifetime access</li>
                <li>• Secure payments</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Upload className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Sell Your Work</CardTitle>
              <CardDescription>
                Upload your digital assets and start earning money instantly.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• Easy upload process</li>
                <li>• Set your own prices</li>
                <li>• Real-time analytics</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <DollarSign className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Fair Pricing</CardTitle>
              <CardDescription>
                Competitive fees and transparent pricing for all transactions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>• No hidden fees</li>
                <li>• Fast payouts</li>
                <li>• Seller protection</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
