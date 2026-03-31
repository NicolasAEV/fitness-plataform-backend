import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { ClientsModule } from '@modules/clients/clients.module';
import { RoutinesModule } from '@modules/routines/routines.module';
import { NutritionModule } from '@modules/nutrition/nutrition.module';
import { ClientPortalModule } from '../client-portal/client-portal.module';
import { ClientChatMessage } from '../client-portal/entities/client-chat-message.entity';
import { Client } from '../clients/entities/client.entity';

@Module({
  imports: [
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
    TypeOrmModule.forFeature([ClientChatMessage, Client]),
    ClientsModule,
    ClientPortalModule,
    forwardRef(() => RoutinesModule),
    forwardRef(() => NutritionModule),
  ],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway],
  exports: [ChatService, ChatGateway],
})
export class ChatModule {}
