import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientPortalController } from './client-portal.controller';
import { ClientPortalService } from './client-portal.service';
import { AuthModule } from '@modules/auth/auth.module';
import { Client } from '@modules/clients/entities/client.entity';
import { ClientProgress } from '@modules/clients/entities/client-progress.entity';
import { RoutineAssignment } from '@modules/routines/entities/routine-assignment.entity';
import { RoutineCompletion } from '@modules/routines/entities/routine-completion.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';
import { User } from '@modules/auth/entities/user.entity';
import { ClientCredential } from '@modules/auth/entities/client-credential.entity';
import { ClientChatMessage } from './entities/client-chat-message.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Client,
      ClientProgress,
      RoutineAssignment,
      RoutineCompletion,
      NutritionPlanAssignment,
      User,
      ClientCredential,
      ClientChatMessage,
    ]),
    AuthModule,
  ],
  controllers: [ClientPortalController],
  providers: [ClientPortalService],
  exports: [ClientPortalService],
})
export class ClientPortalModule {}
