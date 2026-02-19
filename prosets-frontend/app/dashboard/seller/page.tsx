'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Package, Upload, Edit, Trash2, Eye, EyeOff } from 'lucide-react';
import { useApi, getAccessToken } from '@/lib/api';
import { Asset, AssetCategory, PaginatedResponse } from '@/types';
import Image from 'next/image';
import { toast } from 'sonner';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function SellerDashboard() {
  const { user, isLoading: authLoading } = useUser();
  const isAuthenticated = !!user;
  const api = useApi();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [earnings, setEarnings] = useState({ totalEarnings: 0, totalSales: 0 });
  const [loading, setLoading] = useState(true);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Upload form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: AssetCategory.OTHER,
    published: false,
  });
  const [previewFiles, setPreviewFiles] = useState<File[]>([]);
  const [sourceFile, setSourceFile] = useState<File | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = '/auth/login?returnTo=/dashboard/seller';
    } else if (isAuthenticated) {
      fetchAssets();
      fetchEarnings();
    }
  }, [isAuthenticated, authLoading]);

  const fetchAssets = async () => {
    try {
      setLoading(true);
      const response = await api.get('/assets/seller/me');
      const data: PaginatedResponse<Asset> = await response.json();
      setAssets(data.data);
    } catch (error) {
      console.error('Failed to fetch assets:', error);
      toast.error('Failed to load your assets');
    } finally {
      setLoading(false);
    }
  };

  const fetchEarnings = async () => {
    try {
      const response = await api.get('/payments/seller/earnings');
      const data = await response.json();
      setEarnings(data);
    } catch (error) {
      console.error('Failed to fetch earnings:', error);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!previewFiles.length || !sourceFile) {
      toast.error('Please upload at least one preview image and the source file');
      return;
    }

    try {
      setUploading(true);
      // Get the access token once and reuse for all upload requests
      const token = await getAccessToken();

      // Upload preview images
      const previewUrls: string[] = [];
      for (const file of previewFiles) {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_URL}/storage/upload/preview`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        const data = await response.json();
        previewUrls.push(data.url);
      }

      // Upload source file
      const sourceFormData = new FormData();
      sourceFormData.append('file', sourceFile);

      const sourceResponse = await fetch(`${API_URL}/storage/upload/asset`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: sourceFormData,
      });

      const sourceData = await sourceResponse.json();

      // Create asset
      await api.post('/assets', {
        title: formData.title,
        description: formData.description,
        price: parseFloat(formData.price),
        category: formData.category,
        previewUrls,
        sourceKey: sourceData.key,
        fileSize: sourceFile.size,
        fileName: sourceFile.name,
        published: formData.published,
      });

      // Reset form and refresh
      setFormData({
        title: '',
        description: '',
        price: '',
        category: AssetCategory.OTHER,
        published: false,
      });
      setPreviewFiles([]);
      setSourceFile(null);
      setUploadDialogOpen(false);
      toast.success('Asset uploaded successfully!');
      fetchAssets();
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const togglePublished = async (assetId: string) => {
    try {
      await api.patch(`/assets/${assetId}/toggle-publish`);
      toast.success('Asset status updated');
      fetchAssets();
    } catch (error) {
      console.error('Failed to toggle published status:', error);
      toast.error('Failed to update asset status');
    }
  };

  const deleteAsset = async (assetId: string) => {
    if (!confirm('Are you sure you want to delete this asset?')) return;

    try {
      await api.delete(`/assets/${assetId}`);
      toast.success('Asset deleted successfully');
      fetchAssets();
    } catch (error) {
      console.error('Failed to delete asset:', error);
      toast.error('Failed to delete asset');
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Seller Dashboard</h1>
            <p className="text-muted-foreground">
              Manage your assets and track your earnings
            </p>
          </div>

          <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg">
                <Upload className="mr-2 h-5 w-5" />
                Upload Asset
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Upload New Asset</DialogTitle>
                <DialogDescription>
                  Fill in the details and upload your digital asset
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleUpload} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Professional 3D Character Model"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe your asset in detail..."
                    rows={4}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="price">Price (USD) *</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="29.99"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value as AssetCategory })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MODELS_3D">3D Models</SelectItem>
                        <SelectItem value="CODE_SNIPPETS">Code Snippets</SelectItem>
                        <SelectItem value="NOTION_TEMPLATES">Notion Templates</SelectItem>
                        <SelectItem value="OTHER">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="previews">Preview Images * (Max 5, up to 10MB each)</Label>
                  <Input
                    id="previews"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []).slice(0, 5);
                      setPreviewFiles(files);
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    {previewFiles.length} file(s) selected
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="source">Source File * (Max 100MB)</Label>
                  <Input
                    id="source"
                    type="file"
                    onChange={(e) => setSourceFile(e.target.files?.[0] || null)}
                  />
                  <p className="text-xs text-muted-foreground">
                    {sourceFile ? `${sourceFile.name} (${(sourceFile.size / 1024 / 1024).toFixed(2)} MB)` : 'No file selected'}
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="published"
                    checked={formData.published}
                    onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                    className="rounded"
                  />
                  <Label htmlFor="published" className="cursor-pointer">
                    Publish immediately
                  </Label>
                </div>

                <div className="flex justify-end gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setUploadDialogOpen(false)}
                    disabled={uploading}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={uploading}>
                    {uploading ? 'Uploading...' : 'Upload Asset'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${earnings.totalEarnings}</div>
              <p className="text-xs text-muted-foreground">Lifetime revenue</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{earnings.totalSales}</div>
              <p className="text-xs text-muted-foreground">Assets sold</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Your Assets</CardTitle>
              <Upload className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{assets.length}</div>
              <p className="text-xs text-muted-foreground">Listed assets</p>
            </CardContent>
          </Card>
        </div>

        {/* Assets List */}
        <Card>
          <CardHeader>
            <CardTitle>Your Assets</CardTitle>
            <CardDescription>
              Manage your uploaded digital assets
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : assets.length === 0 ? (
              <div className="text-center py-12">
                <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-xl font-semibold mb-2">No assets yet</h3>
                <p className="text-muted-foreground mb-4">
                  Upload your first digital asset to start selling
                </p>
                <Button onClick={() => setUploadDialogOpen(true)}>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Asset
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {assets.map((asset) => (
                  <Card key={asset.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="relative w-24 h-24 bg-muted rounded-lg overflow-hidden shrink-0">
                          {asset.previewUrls?.[0] ? (
                            <Image
                              src={asset.previewUrls[0]}
                              alt={asset.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <div>
                              <h3 className="font-semibold text-lg mb-1">{asset.title}</h3>
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {asset.description}
                              </p>
                            </div>
                            <Badge variant={asset.published ? 'default' : 'secondary'}>
                              {asset.published ? 'Published' : 'Draft'}
                            </Badge>
                          </div>

                          <div className="flex items-center justify-between mt-4">
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="font-semibold text-foreground">
                                ${asset.price}
                              </span>
                              <span>{asset._count?.orders || 0} sales</span>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => togglePublished(asset.id)}
                              >
                                {asset.published ? (
                                  <>
                                    <EyeOff className="mr-2 h-4 w-4" />
                                    Unpublish
                                  </>
                                ) : (
                                  <>
                                    <Eye className="mr-2 h-4 w-4" />
                                    Publish
                                  </>
                                )}
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deleteAsset(asset.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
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
