import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AssetsService } from './assets.service';
import { CreateAssetDto, UpdateAssetDto, AssetQueryDto } from './dto/asset.dto';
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

@Controller('assets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  /**
   * Create new asset (seller only)
   * POST /assets
   */
  @Post()
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  create(@Body() createAssetDto: CreateAssetDto, @CurrentUser() user: JwtUser) {
    return this.assetsService.createAsset(createAssetDto, user.userId, user.role);
  }

  /**
   * Get all published assets (public)
   * GET /assets
   */
  @Public()
  @Get()
  getPublished(@Query() query: AssetQueryDto) {
    return this.assetsService.getPublishedAssets(query);
  }

  /**
   * Get seller's own assets
   * GET /assets/seller/me
   */
  @Get('seller/me')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  getMyAssets(
    @CurrentUser() user: JwtUser,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 12;
    return this.assetsService.getSellerAssets(user.userId, pageNum, limitNum);
  }

  /**
   * Get all assets including unpublished (admin only)
   * GET /assets/admin/all
   */
  @Get('admin/all')
  @Roles(UserRole.ADMIN)
  getAllAssets(@Query() query: AssetQueryDto) {
    return this.assetsService.getAllAssets(query);
  }

  /**
   * Get asset by ID (public for published, owner/admin for unpublished)
   * GET /assets/:id
   */
  @Public()
  @Get(':id')
  getById(@Param('id') id: string, @CurrentUser() user?: JwtUser) {
    return this.assetsService.getAssetById(id, user?.userId, user?.role);
  }

  /**
   * Update asset (seller owner or admin)
   * PATCH /assets/:id
   */
  @Patch(':id')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() updateAssetDto: UpdateAssetDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.assetsService.updateAsset(id, updateAssetDto, user.userId, user.role);
  }

  /**
   * Toggle published status
   * PATCH /assets/:id/toggle-publish
   */
  @Patch(':id/toggle-publish')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  togglePublish(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.assetsService.togglePublished(id, user.userId, user.role);
  }

  /**
   * Delete asset (seller owner or admin)
   * DELETE /assets/:id
   */
  @Delete(':id')
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  delete(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.assetsService.deleteAsset(id, user.userId, user.role);
  }
}
