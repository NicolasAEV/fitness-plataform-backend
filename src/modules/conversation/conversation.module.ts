import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ConversationController } from './conversation.controller';
import { ConversationService } from './conversation.service';
import { ConversationRepository } from './repositories/conversation.repository';
import { MessageRepository } from './repositories/message.repository';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import { ClientsModule } from '../clients/clients.module';
import { RoutinesModule } from '../routines/routines.module';
import { NutritionModule } from '../nutrition/nutrition.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation, Message]),
    ConfigModule,
    ClientsModule,
    RoutinesModule,
    NutritionModule,
  ],
  controllers: [ConversationController],
  providers: [ConversationService, ConversationRepository, MessageRepository],
  exports: [ConversationService],
})
export class ConversationModule {}
