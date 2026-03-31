import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoutinesController } from './routines.controller';
import { RoutinesService } from './routines.service';
import { Routine } from './entities/routine.entity';
import { Exercise } from './entities/exercise.entity';
import { RoutineAssignment } from './entities/routine-assignment.entity';
import { RoutineRepository } from './repositories/routine.repository';
import { ExerciseRepository } from './repositories/exercise.repository';
import { RoutineAssignmentRepository } from './repositories/routine-assignment.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Routine, Exercise, RoutineAssignment])],
  controllers: [RoutinesController],
  providers: [
    RoutinesService,
    RoutineRepository,
    ExerciseRepository,
    RoutineAssignmentRepository,
  ],
  exports: [RoutinesService],
})
export class RoutinesModule {}
