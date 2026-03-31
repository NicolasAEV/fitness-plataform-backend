import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { AuthService } from '../auth.service';
import { ClientCredentialRepository } from '../repositories/client-credential.repository';
import { UserRole } from '../entities/user.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
    private readonly clientCredentialRepository: ClientCredentialRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: any) {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);

    // Verificar si el token ha sido invalidado (logout)
    const isInvalidated = await this.authService.isTokenInvalidated(token);
    if (isInvalidated) {
      throw new UnauthorizedException('Token has been invalidated');
    }

    // Si es un cliente, validar con ClientCredential
    if (payload.role === UserRole.CLIENT) {
      const credential = await this.clientCredentialRepository.findByClientId(
        payload.sub,
      );

      if (!credential || !credential.isActive) {
        throw new UnauthorizedException(
          'Client credentials not found or inactive',
        );
      }

      if (!credential.client || !credential.client.isActive) {
        throw new UnauthorizedException('Client account is inactive');
      }

      return {
        userId: payload.sub,
        clientId: payload.sub,
        email: payload.email,
        role: payload.role,
        isTemporaryPassword: credential.isTemporaryPassword,
      };
    }

    // Para coaches y admins, validar con UserRepository
    const user = await this.authService.validateUser(payload.sub);

    if (!user) {
      throw new UnauthorizedException();
    }

    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}
