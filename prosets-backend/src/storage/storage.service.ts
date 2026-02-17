import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class StorageService implements OnModuleInit {
  private s3Client: S3Client;
  private publicBucket: string;
  private privateBucket: string;
  private readonly logger = new Logger(StorageService.name);

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const region = this.configService.get<string>('AWS_REGION');
    const accessKeyId = this.configService.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>('AWS_SECRET_ACCESS_KEY');

    if (!region || !accessKeyId || !secretAccessKey) {
      throw new Error(
        'AWS credentials not configured: AWS_REGION, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY are required.',
      );
    }

    this.s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    this.publicBucket = this.configService.get<string>('AWS_S3_BUCKET_PUBLIC') || '';
    this.privateBucket = this.configService.get<string>('AWS_S3_BUCKET_PRIVATE') || '';

    this.logger.log('S3 storage service initialised');
  }

  /**
   * Upload file to S3 (public bucket for previews)
   */
  async uploadPublicFile(file: Express.Multer.File, folder: string = 'previews'): Promise<string> {
    try {
      const key = `${folder}/${Date.now()}-${file.originalname}`;

      const command = new PutObjectCommand({
        Bucket: this.publicBucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        // Make file publicly accessible
        ACL: 'public-read',
      });

      await this.s3Client.send(command);

      // Return public URL
      return `https://${this.publicBucket}.s3.${this.configService.get('AWS_REGION')}.amazonaws.com/${key}`;
    } catch (error) {
      console.error('Error uploading public file to S3:', error);
      throw new InternalServerErrorException('Failed to upload file');
    }
  }

  /**
   * Upload file to S3 (private bucket for source files)
   */
  async uploadPrivateFile(file: Express.Multer.File, folder: string = 'assets'): Promise<string> {
    try {
      const key = `${folder}/${Date.now()}-${file.originalname}`;

      const command = new PutObjectCommand({
        Bucket: this.privateBucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        // Keep file private
      });

      await this.s3Client.send(command);

      // Return the S3 key (not a public URL)
      return key;
    } catch (error) {
      console.error('Error uploading private file to S3:', error);
      throw new InternalServerErrorException('Failed to upload file');
    }
  }

  /**
   * Upload multiple files to public bucket
   */
  async uploadMultiplePublicFiles(
    files: Express.Multer.File[],
    folder: string = 'previews',
  ): Promise<string[]> {
    const uploadPromises = files.map((file) => this.uploadPublicFile(file, folder));
    return Promise.all(uploadPromises);
  }

  /**
   * Generate presigned URL for private file download (expires in 5 minutes)
   */
  async getPresignedDownloadUrl(key: string, expiresIn: number = 300): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.privateBucket,
        Key: key,
      });

      const url = await getSignedUrl(this.s3Client, command, { expiresIn });
      return url;
    } catch (error) {
      console.error('Error generating presigned URL:', error);
      throw new InternalServerErrorException('Failed to generate download link');
    }
  }

  /**
   * Delete file from public bucket
   */
  async deletePublicFile(url: string): Promise<void> {
    try {
      // Extract key from URL
      const key = url.split('.amazonaws.com/')[1];
      if (!key) {
        throw new BadRequestException('Invalid S3 URL');
      }

      const command = new DeleteObjectCommand({
        Bucket: this.publicBucket,
        Key: key,
      });

      await this.s3Client.send(command);
    } catch (error) {
      console.error('Error deleting public file from S3:', error);
      throw new InternalServerErrorException('Failed to delete file');
    }
  }

  /**
   * Delete file from private bucket
   */
  async deletePrivateFile(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.privateBucket,
        Key: key,
      });

      await this.s3Client.send(command);
    } catch (error) {
      console.error('Error deleting private file from S3:', error);
      throw new InternalServerErrorException('Failed to delete file');
    }
  }

  /**
   * Validate file type and size
   */
  validateFile(
    file: Express.Multer.File,
    maxSizeInMB: number = 100,
    allowedMimeTypes?: string[],
  ): void {
    // Check file size (convert MB to bytes)
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
    if (file.size > maxSizeInBytes) {
      throw new BadRequestException(`File size exceeds ${maxSizeInMB}MB limit`);
    }

    // Check mime type if specified
    if (allowedMimeTypes && !allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(`File type ${file.mimetype} is not allowed`);
    }
  }

  /**
   * Validate preview image files
   */
  validatePreviewImage(file: Express.Multer.File): void {
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    this.validateFile(file, 10, allowedImageTypes); // 10MB max for images
  }
}
