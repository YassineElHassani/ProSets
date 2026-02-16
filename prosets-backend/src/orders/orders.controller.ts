import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderQueryDto } from './dto/order.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

interface JwtUser {
  userId: string;
  email: string;
  role: UserRole;
}

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  /**
   * Get buyer's orders
   * GET /orders/buyer/me
   */
  @Get('buyer/me')
  @Roles(UserRole.BUYER, UserRole.ADMIN)
  getBuyerOrders(@CurrentUser() user: JwtUser, @Query() query: OrderQueryDto) {
    return this.ordersService.getBuyerOrders(user.userId, query);
  }

  /**
   * Get seller's orders (sales)
   * GET /orders/seller/me
   */
  @Get('seller/me')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  getSellerOrders(@CurrentUser() user: JwtUser, @Query() query: OrderQueryDto) {
    return this.ordersService.getSellerOrders(user.userId, query);
  }

  /**
   * Get order statistics
   * GET /orders/stats
   */
  @Get('stats')
  getStats(@CurrentUser() user: JwtUser) {
    return this.ordersService.getOrderStats(user.userId, user.role);
  }

  /**
   * Get all orders (admin only)
   * GET /orders/admin/all
   */
  @Get('admin/all')
  @Roles(UserRole.ADMIN)
  getAllOrders(@Query() query: OrderQueryDto) {
    return this.ordersService.getAllOrders(query);
  }

  /**
   * Check if user purchased an asset
   * GET /orders/check-purchase/:assetId
   */
  @Get('check-purchase/:assetId')
  @Roles(UserRole.BUYER, UserRole.ADMIN)
  async checkPurchase(@Param('assetId') assetId: string, @CurrentUser() user: JwtUser) {
    const hasPurchased = await this.ordersService.hasPurchased(user.userId, assetId);
    return { hasPurchased };
  }

  /**
   * Get order by ID
   * GET /orders/:id
   */
  @Get(':id')
  getOrderById(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.ordersService.getOrderById(id, user.userId, user.role);
  }

  /**
   * Get download link for purchased asset
   * GET /orders/:id/download
   */
  @Get(':id/download')
  @Roles(UserRole.BUYER, UserRole.ADMIN)
  getDownloadLink(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.ordersService.getDownloadLink(id, user.userId);
  }
}
