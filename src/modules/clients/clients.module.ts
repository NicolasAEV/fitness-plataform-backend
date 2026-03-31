import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsController } from './clients.controller';
import { ClientsService } from './clients.service';
import { Client } from './entities/client.entity';
import { ClientProgress } from './entities/client-progress.entity';
import { RoutineAssignment } from '@modules/routines/entities/routine-assignment.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';
import { ClientChatMessage } from '@modules/client-portal/entities/client-chat-message.entity';
import { AuthModule } from '@modules/auth/auth.module';
import { EmailModule } from '@modules/email/email.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Client,
      ClientProgress,
      RoutineAssignment,
      NutritionPlanAssignment,
      ClientChatMessage,
    ]),
    AuthModule,
    EmailModule,
  ],
  controllers: [ClientsController],
  providers: [ClientsService],
  exports: [ClientsService],
})
export class ClientsModule {}
