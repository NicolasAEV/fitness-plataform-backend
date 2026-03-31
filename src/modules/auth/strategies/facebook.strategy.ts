import { Injectable, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-facebook';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  private readonly logger = new Logger(FacebookStrategy.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      clientID: configService.get<string>('FACEBOOK_APP_ID'),
      clientSecret: configService.get<string>('FACEBOOK_APP_SECRET'),
      callbackURL: configService.get<string>(
        'FACEBOOK_CALLBACK_URL',
        'http://localhost:3000/api/auth/facebook/callback',
      ),
      scope: ['email', 'public_profile'],
      profileFields: ['id', 'emails', 'name', 'displayName'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: Profile,
    done: (error: Error | null, user?: any) => void,
  ): Promise<void> {
    try {
      this.logger.log(`Facebook login attempt for profile ID: ${profile.id}`);

      const email = profile.emails?.[0]?.value;
      const firstName =
        profile.name?.givenName || profile.displayName?.split(' ')[0] || 'User';
      const lastName =
        profile.name?.familyName ||
        profile.displayName?.split(' ').slice(1).join(' ') ||
        '';

      const user = await this.authService.validateOrCreateFacebookUser({
        facebookId: profile.id,
        email,
        firstName,
        lastName,
      });

      done(null, user);
    } catch (error) {
      this.logger.error(`Facebook authentication failed: ${error.message}`);
      done(error, null);
    }
  }
}
