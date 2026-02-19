'use client';

import { useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Filter } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import type { AssetCategory } from '@/types';
import { useAssets } from '@/hooks/useAssets';

const categoryLabels: Record<AssetCategory, string> = {
  MODELS_3D: '3D Models',
  CODE_SNIPPETS: 'Code Snippets',
  NOTION_TEMPLATES: 'Notion Templates',
  OTHER: 'Other',
};

export default function AssetsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [page, setPage] = useState(1);
  
  const { assets, totalPages, isLoading } = useAssets({
    page,
    category: category === 'all' ? undefined : category,
    search: search || undefined,
  });

  const handleSearch = () => {
    setPage(1);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Browse Assets</h1>
          <p className="text-muted-foreground">
            Discover high-quality digital assets from talented creators
          </p>
        </div>

        {/* Filters */}
        <div className="mb-8 flex flex-col md:flex-row gap-4">
          <div className="flex-1 flex gap-2">
            <Input
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} size="icon">
              <Search className="h-4 w-4" />
            </Button>
          </div>

          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full md:w-50">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="MODELS_3D">3D Models</SelectItem>
              <SelectItem value="CODE_SNIPPETS">Code Snippets</SelectItem>
              <SelectItem value="NOTION_TEMPLATES">Notion Templates</SelectItem>
              <SelectItem value="OTHER">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Assets Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(12)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-48 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : assets.length === 0 ? (
          <div className="text-center py-16">
            <Filter className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No assets found</h3>
            <p className="text-muted-foreground">Try adjusting your filters</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {assets.map((asset, index) => (
                <Link key={asset.id} href={`/assets/${asset.id}`}>
                  <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                    <CardHeader className="p-0">
                      <div className="relative aspect-video bg-muted">
                        {asset.previewUrls && asset.previewUrls[0] ? (
                          <Image
                            src={asset.previewUrls[0]}
                            alt={asset.title}
                            fill
                            className="object-cover rounded-t-lg"
                            priority={index < 4}
                            loading={index < 4 ? 'eager' : 'lazy'}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-muted-foreground">No preview</span>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="p-4">
                      <div className="mb-2">
                        <Badge variant="secondary">
                          {categoryLabels[asset.category]}
                        </Badge>
                      </div>
                      <CardTitle className="text-lg mb-2 line-clamp-1">
                        {asset.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-2">
                        {asset.description}
                      </CardDescription>
                    </CardContent>
                    <CardFooter className="p-4 pt-0 flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        by {asset.seller?.name || 'Unknown'}
                      </span>
                      <span className="text-lg font-bold">${asset.price}</span>
                    </CardFooter>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <div className="flex items-center px-4">
                  Page {page} of {totalPages}
                </div>
                <Button
                  variant="outline"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; 2026 ProSets. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
