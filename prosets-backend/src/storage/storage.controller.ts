import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { StorageService } from './storage.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('storage')
@UseGuards(JwtAuthGuard)
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  /**
   * Upload single preview image (public)
   * POST /storage/upload/preview
   * Rate limit: 20 uploads per minute
   */
  @Post('upload/preview')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('file'))
  async uploadPreview(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Validate preview image
    this.storageService.validatePreviewImage(file);

    const url = await this.storageService.uploadPublicFile(file, 'previews');

    return {
      url,
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    };
  }

  /**
   * Upload multiple preview images (public)
   * POST /storage/upload/previews
   */
  /**
   * Upload multiple preview images (public)
   * POST /storage/upload/previews
   * Rate limit: 10 batch uploads per minute
   */
  @Post('upload/previews')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @UseInterceptors(FilesInterceptor('files', 5)) // Max 5 preview images
  async uploadPreviews(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }

    // Validate each image
    files.forEach((file) => this.storageService.validatePreviewImage(file));

    const urls = await this.storageService.uploadMultiplePublicFiles(files, 'previews');

    return {
      urls,
      count: urls.length,
      files: files.map((file, index) => ({
        url: urls[index],
        filename: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
      })),
    };
  }

  /**
   * Upload asset source file (private)
   * POST /storage/upload/asset
   * Rate limit: 5 large file uploads per minute
   */
  @Post('upload/asset')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseInterceptors(FileInterceptor('file'))
  async uploadAsset(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Validate file size (max 100MB for assets)
    this.storageService.validateFile(file, 100);

    const key = await this.storageService.uploadPrivateFile(file, 'assets');

    return {
      key,
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      message: 'Asset uploaded successfully. File is stored privately.',
    };
  }
}
