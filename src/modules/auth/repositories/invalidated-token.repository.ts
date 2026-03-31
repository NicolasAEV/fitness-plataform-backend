import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { InvalidatedToken } from '../entities/invalidated-token.entity';

@Injectable()
export class InvalidatedTokenRepository {
  private readonly logger = new Logger(InvalidatedTokenRepository.name);

  constructor(
    @InjectRepository(InvalidatedToken)
    private readonly repository: Repository<InvalidatedToken>,
  ) {}

  async invalidateToken(
    token: string,
    userId: string,
    expiresAt: Date,
  ): Promise<InvalidatedToken> {
    this.logger.debug(`Invalidating token for user: ${userId}`);
    const invalidatedToken = this.repository.create({
      token,
      userId,
      expiresAt,
    });
    return this.repository.save(invalidatedToken);
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    const count = await this.repository.count({ where: { token } });
    return count > 0;
  }

  async cleanupExpiredTokens(): Promise<number> {
    const result = await this.repository.delete({
      expiresAt: LessThan(new Date()),
    });
    this.logger.debug(`Cleaned up ${result.affected} expired tokens`);
    return result.affected || 0;
  }

  async invalidateAllUserTokens(userId: string): Promise<void> {
    this.logger.debug(`Invalidating all tokens for user: ${userId}`);
  }
}
