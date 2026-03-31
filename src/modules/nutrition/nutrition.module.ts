import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NutritionController } from './nutrition.controller';
import { NutritionService } from './nutrition.service';
import { NutritionPlan } from './entities/nutrition-plan.entity';
import { Meal } from './entities/meal.entity';
import { Food } from './entities/food.entity';
import { NutritionPlanAssignment } from './entities/nutrition-plan-assignment.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NutritionPlan,
      Meal,
      Food,
      NutritionPlanAssignment,
    ]),
  ],
  controllers: [NutritionController],
  providers: [NutritionService],
  exports: [NutritionService],
})
export class NutritionModule {}
