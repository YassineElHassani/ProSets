import { Controller, Get, Post, Body, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Get current user profile
   * Protected route - requires JWT token
   */
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser() user: any) {
    return this.authService.getProfile(user);
  }

  /**
   * Validate token and sync user
   * This endpoint is called by frontend after Auth0 login
   */
  @Post('sync')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async syncUser(@CurrentUser() user: any) {
    return this.authService.findOrCreateUser(user.userId, user.email, user.name);
  }

  /**
   * Health check endpoint (public)
   */
  @Get('health')
  @Public()
  healthCheck() {
    return { status: 'ok', message: 'Auth service is running' };
  }
}
