import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Client } from '../modules/clients/entities/client.entity';
import { ClientProgress } from '../modules/clients/entities/client-progress.entity';
import { User } from '../modules/auth/entities/user.entity';
import { Routine } from '../modules/routines/entities/routine.entity';
import { RoutineAssignment } from '../modules/routines/entities/routine-assignment.entity';
import { Exercise } from '../modules/routines/entities/exercise.entity';
import { NutritionPlan } from '../modules/nutrition/entities/nutrition-plan.entity';
import { NutritionPlanAssignment } from '../modules/nutrition/entities/nutrition-plan-assignment.entity';
import { Meal } from '../modules/nutrition/entities/meal.entity';
import { Food } from '../modules/nutrition/entities/food.entity';

export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const isProduction = configService.get<string>('NODE_ENV') === 'production';

  const entities = [
    Client,
    ClientProgress,
    User,
    Routine,
    RoutineAssignment,
    Exercise,
    NutritionPlan,
    NutritionPlanAssignment,
    Meal,
    Food,
  ];

  return {
    type: 'postgres',
    host: configService.get<string>('DATABASE_HOST', 'localhost'),
    port: configService.get<number>('DATABASE_PORT', 5432),
    username: configService.get<string>('DATABASE_USERNAME', 'postgres'),
    password: configService.get<string>('DATABASE_PASSWORD'),
    database: configService.get<string>('DATABASE_NAME', 'coach_platform'),
    entities,
    synchronize: !isProduction,
    logging: !isProduction,
    autoLoadEntities: true,
  };
};
