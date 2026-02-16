import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateAssetDto, UpdateAssetDto, AssetQueryDto } from './dto/asset.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class AssetsService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  /**
   * Create new asset (seller only)
   */
  async createAsset(createAssetDto: CreateAssetDto, sellerId: string, sellerRole: UserRole) {
    // Verify seller role
    if (sellerRole !== UserRole.SELLER && sellerRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Only sellers can create assets');
    }

    const asset = await this.prisma.asset.create({
      data: {
        ...createAssetDto,
        sellerId,
      },
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return asset;
  }

  /**
   * Get all published assets with filters (public)
   */
  async getPublishedAssets(query: AssetQueryDto) {
    const { page = 1, limit = 12, search, category, minPrice, maxPrice, sortBy = 'newest' } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      published: true,
    };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    // Build orderBy clause
    let orderBy: any = { createdAt: 'desc' }; // default: newest
    if (sortBy === 'oldest') orderBy = { createdAt: 'asc' };
    if (sortBy === 'price-asc') orderBy = { price: 'asc' };
    if (sortBy === 'price-desc') orderBy = { price: 'desc' };

    const [assets, total] = await Promise.all([
      this.prisma.asset.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          seller: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              orders: true,
            },
          },
        },
      }),
      this.prisma.asset.count({ where }),
    ]);

    return {
      data: assets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get asset by ID (public for published, owner/admin for unpublished)
   */
  async getAssetById(id: string, userId?: string, userRole?: UserRole) {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            orders: true,
          },
        },
      },
    });

    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    // Check access permissions for unpublished assets
    if (!asset.published) {
      if (!userId) {
        throw new ForbiddenException('This asset is not published');
      }
      if (asset.sellerId !== userId && userRole !== UserRole.ADMIN) {
        throw new ForbiddenException('You do not have access to this asset');
      }
    }

    return asset;
  }

  /**
   * Get seller's own assets
   */
  async getSellerAssets(sellerId: string, page: number = 1, limit: number = 12) {
    const skip = (page - 1) * limit;

    const [assets, total] = await Promise.all([
      this.prisma.asset.findMany({
        where: { sellerId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              orders: true,
            },
          },
        },
      }),
      this.prisma.asset.count({ where: { sellerId } }),
    ]);

    return {
      data: assets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update asset (seller owner or admin)
   */
  async updateAsset(
    id: string,
    updateAssetDto: UpdateAssetDto,
    userId: string,
    userRole: UserRole,
  ) {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
    });

    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    // Check permissions
    if (asset.sellerId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('You can only update your own assets');
    }

    // Delete old preview images if new ones are provided
    if (updateAssetDto.previewUrls && updateAssetDto.previewUrls.length > 0) {
      for (const url of asset.previewUrls) {
        try {
          await this.storageService.deletePublicFile(url);
        } catch (error) {
          console.error('Failed to delete old preview:', error);
        }
      }
    }

    // Delete old source file if new one is provided
    if (updateAssetDto.sourceKey && updateAssetDto.sourceKey !== asset.sourceKey) {
      try {
        await this.storageService.deletePrivateFile(asset.sourceKey);
      } catch (error) {
        console.error('Failed to delete old source file:', error);
      }
    }

    const updatedAsset = await this.prisma.asset.update({
      where: { id },
      data: updateAssetDto,
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return updatedAsset;
  }

  /**
   * Delete asset (seller owner or admin)
   */
  async deleteAsset(id: string, userId: string, userRole: UserRole) {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
    });

    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    // Check permissions
    if (asset.sellerId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('You can only delete your own assets');
    }

    // Delete preview images from S3
    for (const url of asset.previewUrls) {
      try {
        await this.storageService.deletePublicFile(url);
      } catch (error) {
        console.error('Failed to delete preview:', error);
      }
    }

    // Delete source file from S3
    try {
      await this.storageService.deletePrivateFile(asset.sourceKey);
    } catch (error) {
      console.error('Failed to delete source file:', error);
    }

    // Delete from database
    await this.prisma.asset.delete({
      where: { id },
    });

    return { message: 'Asset deleted successfully' };
  }

  /**
   * Toggle asset published status (seller owner or admin)
   */
  async togglePublished(id: string, userId: string, userRole: UserRole) {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
    });

    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    // Check permissions
    if (asset.sellerId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('You can only modify your own assets');
    }

    const updatedAsset = await this.prisma.asset.update({
      where: { id },
      data: { published: !asset.published },
    });

    return updatedAsset;
  }

  /**
   * Get all assets (admin only - including unpublished)
   */
  async getAllAssets(query: AssetQueryDto) {
    const { page = 1, limit = 12, search, category } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.category = category;
    }

    const [assets, total] = await Promise.all([
      this.prisma.asset.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          seller: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              orders: true,
            },
          },
        },
      }),
      this.prisma.asset.count({ where }),
    ]);

    return {
      data: assets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
