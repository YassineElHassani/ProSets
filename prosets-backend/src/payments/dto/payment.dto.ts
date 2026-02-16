import { IsString, IsNumber, IsEnum, IsOptional } from 'class-validator';
import { PaymentStatus } from '@prisma/client';

export class CreatePaymentIntentDto {
  @IsString()
  assetId: string;
}

export class ConfirmPaymentDto {
  @IsString()
  paymentIntentId: string;

  @IsString()
  orderId: string;
}

export class PaymentQueryDto {
  @IsOptional()
  @IsNumber()
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  limit?: number = 10;

  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;
}

export class WebhookDto {
  @IsString()
  signature: string;

  @IsString()
  payload: string;
}
