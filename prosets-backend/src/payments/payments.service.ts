import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentStatus } from '@prisma/client';
import Stripe from 'stripe';
import { CreatePaymentIntentDto, ConfirmPaymentDto, PaymentQueryDto } from './dto/payment.dto';

@Injectable()
export class PaymentsService implements OnModuleInit {
  private stripe: Stripe;
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  onModuleInit() {
    const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!stripeSecretKey) {
      throw new Error('STRIPE_SECRET_KEY is not configured');
    }
    this.stripe = new Stripe(stripeSecretKey, {
      // Pin to a stable API version — update deliberately when Stripe releases breaking changes.
      // Cast needed because the SDK types only expose its own bundled latest version.
      apiVersion: '2024-06-20' as Stripe.LatestApiVersion,
    });
    this.logger.log('Stripe client initialised');
  }

  /**
   * Create payment intent for asset purchase
   */
  async createPaymentIntent(dto: CreatePaymentIntentDto, buyerId: string) {
    // Get asset details
    const asset = await this.prisma.asset.findUnique({
      where: { id: dto.assetId },
      include: {
        seller: true,
      },
    });

    if (!asset) {
      throw new NotFoundException('Asset not found');
    }

    if (!asset.published) {
      throw new BadRequestException('Asset is not available for purchase');
    }

    if (asset.sellerId === buyerId) {
      throw new BadRequestException('You cannot purchase your own asset');
    }

    // Check if user already purchased this asset
    const existingPurchase = await this.prisma.order.findFirst({
      where: {
        buyerId,
        assetId: dto.assetId,
        status: 'COMPLETED',
      },
    });

    if (existingPurchase) {
      throw new BadRequestException('You have already purchased this asset');
    }

    // Convert price to cents for Stripe
    const amountInCents = Math.round(Number(asset.price) * 100);

    // Create Stripe payment intent
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: amountInCents,
      currency: 'usd',
      metadata: {
        assetId: asset.id,
        buyerId,
        sellerId: asset.sellerId,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    // Create payment record
    const payment = await this.prisma.payment.create({
      data: {
        amount: asset.price,
        status: PaymentStatus.PENDING,
        stripePaymentIntentId: paymentIntent.id,
        buyerId,
        sellerId: asset.sellerId,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret,
      paymentId: payment.id,
      amount: asset.price,
    };
  }

  /**
   * Confirm payment and create order
   */
  async confirmPayment(dto: ConfirmPaymentDto, buyerId: string) {
    // Verify payment intent with Stripe
    const paymentIntent = await this.stripe.paymentIntents.retrieve(dto.paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      throw new BadRequestException('Payment has not been completed');
    }

    const assetId = paymentIntent.metadata.assetId;

    // Use findUnique via the unique stripePaymentIntentId index for correctness
    const payment = await this.prisma.payment.findUnique({
      where: { stripePaymentIntentId: dto.paymentIntentId },
      include: { order: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }

    // Verify ownership — prevent one buyer from confirming another's payment
    if (payment.buyerId !== buyerId) {
      throw new BadRequestException('Payment does not belong to this user');
    }

    // Idempotency: if both the client confirm and the webhook already completed
    // this payment, return the existing order instead of trying to create a duplicate.
    if (payment.status === PaymentStatus.COMPLETED && payment.order) {
      return { payment, order: payment.order };
    }

    // Update payment and create order in transaction
    const result = await this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.COMPLETED },
      });

      const order = await tx.order.create({
        data: {
          buyerId,
          assetId,
          paymentId: updatedPayment.id,
          status: 'COMPLETED',
        },
        include: {
          asset: {
            select: {
              id: true,
              title: true,
              sourceKey: true,
            },
          },
        },
      });

      return { payment: updatedPayment, order };
    });

    return result;
  }

  /**
   * Get user's payment history
   */
  async getUserPayments(userId: string, query: PaymentQueryDto) {
    const { page = 1, limit = 10, status } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      OR: [{ buyerId: userId }, { sellerId: userId }],
    };

    if (status) {
      where.status = status;
    }

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          buyer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          seller: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          order: {
            include: {
              asset: {
                select: {
                  id: true,
                  title: true,
                  category: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return {
      data: payments,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get payment by ID
   */
  async getPaymentById(id: string, userId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        buyer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        seller: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        order: {
          include: {
            asset: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // Check access permissions
    if (payment.buyerId !== userId && payment.sellerId !== userId) {
      throw new BadRequestException('You do not have access to this payment');
    }

    return payment;
  }

  /**
   * Handle Stripe webhooks
   */
  async handleWebhook(signature: string, payload: Buffer) {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');

    if (!webhookSecret) {
      this.logger.warn('STRIPE_WEBHOOK_SECRET not configured, skipping signature verification');
      return { received: true };
    }

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${err.message}`);
      throw new BadRequestException('Invalid webhook signature');
    }

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSuccess(event.data.object);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailure(event.data.object);
        break;
      default:
        this.logger.log(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  }

  private async handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent) {
    this.logger.log(`Payment succeeded: ${paymentIntent.id}`);

    const payment = await this.prisma.payment.findFirst({
      where: { stripePaymentIntentId: paymentIntent.id },
      include: { order: true },
    });

    if (!payment) {
      this.logger.warn(`Webhook received for unknown payment intent: ${paymentIntent.id}`);
      return;
    }

    if (payment.status !== PaymentStatus.PENDING) {
      // Already processed (e.g. by the client-side /confirm endpoint) — nothing to do
      return;
    }

    const assetId = paymentIntent.metadata.assetId;

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.COMPLETED },
      });

      // Create the order if the client-side confirm hasn't done so yet
      if (!payment.order && assetId) {
        await tx.order.create({
          data: {
            buyerId: payment.buyerId,
            assetId,
            paymentId: payment.id,
            status: 'COMPLETED',
          },
        });
      }
    });
  }

  private async handlePaymentFailure(paymentIntent: Stripe.PaymentIntent) {
    this.logger.log(`Payment failed: ${paymentIntent.id}`);

    const payment = await this.prisma.payment.findFirst({
      where: { stripePaymentIntentId: paymentIntent.id },
    });

    if (payment) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED },
      });
    }
  }

  /**
   * Get seller earnings summary
   */
  async getSellerEarnings(sellerId: string) {
    const earnings = await this.prisma.payment.aggregate({
      where: {
        sellerId,
        status: PaymentStatus.COMPLETED,
      },
      _sum: {
        amount: true,
      },
      _count: true,
    });

    const totalEarnings = earnings._sum.amount || 0;
    const totalSales = earnings._count;

    return {
      totalEarnings,
      totalSales,
    };
  }
}
