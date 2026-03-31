import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserRepository } from './repositories/user.repository';
import { InvalidatedTokenRepository } from './repositories/invalidated-token.repository';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly invalidatedTokenRepository: InvalidatedTokenRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, ...userData } = registerDto;

    this.logger.log(`Attempting to register user with email: ${email}`);

    const existingUser = await this.userRepository.existsByEmail(email);

    if (existingUser) {
      this.logger.warn(`Registration failed: Email ${email} already exists`);
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.userRepository.create({
      email,
      password: hashedPassword,
      ...userData,
    });

    this.logger.log(`User registered successfully: ${email}`);

    const { password: _, ...result } = user;
    return result;
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    this.logger.log(`Login attempt for email: ${email}`);

    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      this.logger.warn(`Login failed: User not found for email ${email}`);
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      this.logger.warn(`Login failed: Invalid password for email ${email}`);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      this.logger.warn(`Login failed: Account deactivated for email ${email}`);
      throw new UnauthorizedException('Account is deactivated');
    }

    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
    };

    this.logger.log(`User logged in successfully: ${email}`);

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  }

  async validateUser(userId: string) {
    const user = await this.userRepository.findById(userId);

    if (!user?.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    return user;
  }

  async getProfile(userId: string) {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const { password, ...result } = user;
    return result;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      this.logger.warn(
        `Password change failed: Invalid current password for user ${userId}`,
      );
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await this.userRepository.update(userId, { password: hashedNewPassword });

    this.logger.log(`Password changed successfully for user ${userId}`);

    return { message: 'Password changed successfully' };
  }

  async logout(token: string, userId: string) {
    try {
      const decoded = this.jwtService.decode(token);
      const expiresAt = new Date((decoded as { exp: number }).exp * 1000);

      await this.invalidatedTokenRepository.invalidateToken(
        token,
        userId,
        expiresAt,
      );

      this.logger.log(`User ${userId} logged out successfully`);
      return { message: 'Logged out successfully' };
    } catch (error) {
      this.logger.error(`Logout failed for user ${userId}:`, error);
      throw new UnauthorizedException('Invalid token');
    }
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    return this.invalidatedTokenRepository.isTokenInvalidated(token);
  }

  async cleanupExpiredTokens(): Promise<number> {
    return this.invalidatedTokenRepository.cleanupExpiredTokens();
  }

  async validateOrCreateFacebookUser(profile: {
    facebookId: string;
    email: string;
    firstName: string;
    lastName: string;
  }) {
    this.logger.log(`Facebook login attempt for: ${profile.email || profile.facebookId}`);

    // First try to find by Facebook ID
    let user = await this.userRepository.findByFacebookId(profile.facebookId);

    if (!user && profile.email) {
      // Check if user exists with this email
      user = await this.userRepository.findByEmail(profile.email);
      
      if (user) {
        // Link Facebook account to existing user
        await this.userRepository.update(user.id, { facebookId: profile.facebookId });
        user.facebookId = profile.facebookId;
        this.logger.log(`Linked Facebook account to existing user: ${profile.email}`);
      }
    }

    if (!user) {
      // Create new user with Facebook data
      user = await this.userRepository.create({
        facebookId: profile.facebookId,
        email: profile.email || `fb_${profile.facebookId}@facebook.placeholder`,
        firstName: profile.firstName,
        lastName: profile.lastName,
        password: null, // No password for OAuth users
      });
      this.logger.log(`Created new user via Facebook: ${user.email}`);
    }

    if (!user.isActive) {
      this.logger.warn(`Facebook login failed: Account deactivated for ${user.email}`);
      throw new UnauthorizedException('Account is deactivated');
    }

    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
    };

    this.logger.log(`Facebook user logged in successfully: ${user.email}`);

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  }
}
