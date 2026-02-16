import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { OrderQueryDto } from './dto/order.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  /**
   * Get buyer's orders
   */
  async getBuyerOrders(buyerId: string, query: OrderQueryDto) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const where: any = { buyerId };
    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          asset: {
            select: {
              id: true,
              title: true,
              description: true,
              category: true,
              previewUrls: true,
              price: true,
              seller: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          payment: {
            select: {
              id: true,
              amount: true,
              status: true,
              createdAt: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get seller's orders (sales)
   */
  async getSellerOrders(sellerId: string, query: OrderQueryDto) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      asset: {
        sellerId,
      },
    };
    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          asset: {
            select: {
              id: true,
              title: true,
              category: true,
              price: true,
            },
          },
          buyer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          payment: {
            select: {
              id: true,
              amount: true,
              status: true,
              createdAt: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get order by ID
   */
  async getOrderById(id: string, userId: string, userRole: UserRole) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        asset: {
          include: {
            seller: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        buyer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        payment: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check access permissions
    if (
      order.buyerId !== userId &&
      order.asset.sellerId !== userId &&
      userRole !== UserRole.ADMIN
    ) {
      throw new ForbiddenException('You do not have access to this order');
    }

    return order;
  }

  /**
   * Get download link for purchased asset
   */
  async getDownloadLink(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        asset: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.buyerId !== userId) {
      throw new ForbiddenException('You can only download your own purchases');
    }

    if (order.status !== 'COMPLETED') {
      throw new ForbiddenException('Order must be completed to download');
    }

    // Generate presigned URL for download (valid for 5 minutes)
    const downloadUrl = await this.storageService.getPresignedDownloadUrl(
      order.asset.sourceKey,
      300, // 5 minutes
    );

    return {
      downloadUrl,
      fileName: order.asset.fileName || 'download',
      expiresIn: 300, // 5 minutes in seconds
    };
  }

  /**
   * Check if user has purchased an asset
   */
  async hasPurchased(userId: string, assetId: string): Promise<boolean> {
    const order = await this.prisma.order.findFirst({
      where: {
        buyerId: userId,
        assetId,
        status: 'COMPLETED',
      },
    });

    return !!order;
  }

  /**
   * Get all orders (admin only)
   */
  async getAllOrders(query: OrderQueryDto) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          asset: {
            select: {
              id: true,
              title: true,
              category: true,
              price: true,
            },
          },
          buyer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          payment: {
            select: {
              id: true,
              amount: true,
              status: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get order statistics
   */
  async getOrderStats(userId: string, userRole: UserRole) {
    if (userRole === UserRole.BUYER) {
      const totalPurchases = await this.prisma.order.count({
        where: {
          buyerId: userId,
          status: 'COMPLETED',
        },
      });

      const totalSpent = await this.prisma.payment.aggregate({
        where: {
          buyerId: userId,
          status: 'COMPLETED',
        },
        _sum: {
          amount: true,
        },
      });

      return {
        totalPurchases,
        totalSpent: totalSpent._sum.amount || 0,
      };
    }

    if (userRole === UserRole.SELLER) {
      const totalSales = await this.prisma.order.count({
        where: {
          asset: {
            sellerId: userId,
          },
          status: 'COMPLETED',
        },
      });

      const totalEarnings = await this.prisma.payment.aggregate({
        where: {
          sellerId: userId,
          status: 'COMPLETED',
        },
        _sum: {
          amount: true,
        },
      });

      return {
        totalSales,
        totalEarnings: totalEarnings._sum.amount || 0,
      };
    }

    // Admin stats
    const totalOrders = await this.prisma.order.count();
    const completedOrders = await this.prisma.order.count({
      where: { status: 'COMPLETED' },
    });
    const totalRevenue = await this.prisma.payment.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
    });

    return {
      totalOrders,
      completedOrders,
      totalRevenue: totalRevenue._sum.amount || 0,
    };
  }
}
