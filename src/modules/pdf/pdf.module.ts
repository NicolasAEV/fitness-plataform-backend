import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PdfService } from './pdf.service';
import { PdfController } from './pdf.controller';
import { Client } from '@modules/clients/entities/client.entity';
import { User } from '@modules/auth/entities/user.entity';
import { RoutineAssignment } from '@modules/routines/entities/routine-assignment.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Client, User, RoutineAssignment, NutritionPlanAssignment]),
  ],
  controllers: [PdfController],
  providers: [PdfService],
  exports: [PdfService],
})
export class PdfModule {}
