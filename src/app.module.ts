import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { getDatabaseConfig } from './config/database.config';
import { AuthModule } from './modules/auth/auth.module';
import { RoutinesModule } from './modules/routines/routines.module';
import { ClientsModule } from './modules/clients/clients.module';
import { NutritionModule } from './modules/nutrition/nutrition.module';
import { ChatModule } from './modules/chat/chat.module';
import { ConversationModule } from './modules/conversation/conversation.module';
import { PdfModule } from './modules/pdf/pdf.module';
import { ClientPortalModule } from './modules/client-portal/client-portal.module';
import { EmailModule } from './modules/email/email.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: getDatabaseConfig,
      inject: [ConfigService],
    }),
    AuthModule,
    RoutinesModule,
    ClientsModule,
    NutritionModule,
    ChatModule,
    ConversationModule,
    PdfModule,
    ClientPortalModule,
    EmailModule,
  ],
})
export class AppModule {}
