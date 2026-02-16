import { Controller, Get, Post, Body, Param, Query, UseGuards, Headers, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { RawBodyRequest } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PaymentsService } from './payments.service';
import { CreatePaymentIntentDto, ConfirmPaymentDto, PaymentQueryDto } from './dto/payment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

interface JwtUser {
  userId: string;
  email: string;
  role: UserRole;
}

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /**
   * Create payment intent
   * POST /payments/create-intent
   * Rate limit: 10 payment attempts per minute
   */
  @Post('create-intent')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Roles(UserRole.BUYER, UserRole.ADMIN)
  createIntent(@Body() dto: CreatePaymentIntentDto, @CurrentUser() user: JwtUser) {
    return this.paymentsService.createPaymentIntent(dto, user.userId);
  }

  /**
   * Confirm payment and create order
   * POST /payments/confirm
   */
  @Post('confirm')
  @Roles(UserRole.BUYER, UserRole.ADMIN)
  confirmPayment(@Body() dto: ConfirmPaymentDto, @CurrentUser() user: JwtUser) {
    return this.paymentsService.confirmPayment(dto, user.userId);
  }

  /**
   * Get user's payment history
   * GET /payments/me
   */
  @Get('me')
  getUserPayments(@CurrentUser() user: JwtUser, @Query() query: PaymentQueryDto) {
    return this.paymentsService.getUserPayments(user.userId, query);
  }

  /**
   * Get seller earnings
   * GET /payments/seller/earnings
   */
  @Get('seller/earnings')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  getSellerEarnings(@CurrentUser() user: JwtUser) {
    return this.paymentsService.getSellerEarnings(user.userId);
  }

  /**
   * Get payment by ID
   * GET /payments/:id
   */
  @Get(':id')
  getPaymentById(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.paymentsService.getPaymentById(id, user.userId);
  }

  /**
   * Stripe webhook endpoint
   * POST /payments/webhook
   */
  @Public()
  @Post('webhook')
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() request: RawBodyRequest<Request>,
  ) {
    if (!request.rawBody) {
      throw new Error('Raw body is required for webhook verification');
    }
    return this.paymentsService.handleWebhook(signature, request.rawBody);
  }
}
