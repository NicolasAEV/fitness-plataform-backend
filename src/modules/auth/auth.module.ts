import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { User } from './entities/user.entity';
import { InvalidatedToken } from './entities/invalidated-token.entity';
import { ClientCredential } from './entities/client-credential.entity';
import { UserRepository } from './repositories/user.repository';
import { InvalidatedTokenRepository } from './repositories/invalidated-token.repository';
import { ClientCredentialRepository } from './repositories/client-credential.repository';
import { JwtStrategy } from './strategies/jwt.strategy';
import { FacebookStrategy } from './strategies/facebook.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, InvalidatedToken, ClientCredential]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRATION', '7d'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UserRepository,
    InvalidatedTokenRepository,
    ClientCredentialRepository,
    JwtStrategy,
    FacebookStrategy,
  ],
  exports: [
    AuthService,
    InvalidatedTokenRepository,
    ClientCredentialRepository,
    UserRepository,
    JwtModule,
  ],
})
export class AuthModule {}
