import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  /**
   * Find or create user from Auth0 JWT payload
   */
  async findOrCreateUser(auth0Id: string, email: string, name?: string) {
    let user = await this.prisma.user.findUnique({
      where: { auth0Id },
    });

    if (!user) {
      // Check if email already exists with different auth0Id
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new ConflictException('Email already registered with different account');
      }

      // Create new user
      user = await this.prisma.user.create({
        data: {
          auth0Id,
          email,
          name: name || email.split('@')[0],
          role: UserRole.BUYER, // Default role
        },
      });
    }

    return user;
  }

  /**
   * Get user by Auth0 ID
   */
  async getUserByAuth0Id(auth0Id: string) {
    const user = await this.prisma.user.findUnique({
      where: { auth0Id },
      select: {
        id: true,
        auth0Id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  /**
   * Get user profile with JWT payload
   * This also ensures the user object has the full database fields
   */
  async getProfile(jwtPayload: any) {
    const user = await this.findOrCreateUser(jwtPayload.userId, jwtPayload.email, jwtPayload.name);

    // Update the JWT payload with full user data
    return {
      ...jwtPayload,
      id: user.id,
      role: user.role,
      dbUser: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }

  /**
   * Validate user exists and return full data
   */
  async validateUser(auth0Id: string) {
    return this.getUserByAuth0Id(auth0Id);
  }
}
