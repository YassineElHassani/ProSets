import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsEnum,
  IsArray,
  IsOptional,
  Min,
  IsBoolean,
} from 'class-validator';
import { AssetCategory } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateAssetDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number;

  @IsEnum(AssetCategory)
  category: AssetCategory;

  @IsArray()
  @IsString({ each: true })
  previewUrls: string[];

  @IsString()
  @IsNotEmpty()
  sourceKey: string;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  fileSize?: number;

  @IsString()
  @IsOptional()
  fileName?: string;

  @IsBoolean()
  @IsOptional()
  published?: boolean = false;
}

export class UpdateAssetDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  price?: number;

  @IsEnum(AssetCategory)
  @IsOptional()
  category?: AssetCategory;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  previewUrls?: string[];

  @IsString()
  @IsOptional()
  sourceKey?: string;

  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  fileSize?: number;

  @IsString()
  @IsOptional()
  fileName?: string;

  @IsBoolean()
  @IsOptional()
  published?: boolean;
}

export class AssetQueryDto {
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @Min(1)
  limit?: number = 12;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(AssetCategory)
  category?: AssetCategory;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @IsString()
  sortBy?: 'newest' | 'oldest' | 'price-asc' | 'price-desc' = 'newest';
}
