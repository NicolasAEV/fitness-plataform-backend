import {
  IsNotEmpty,
  IsString,
  IsDateString,
  IsOptional,
  IsEnum,
} from 'class-validator';
import { NutritionAssignmentStatus } from '../entities/nutrition-plan-assignment.entity';

export class AssignNutritionPlanDto {
  @IsString()
  @IsNotEmpty()
  planId: string;

  @IsString()
  @IsNotEmpty()
  clientId: string;

  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsEnum(NutritionAssignmentStatus)
  status?: NutritionAssignmentStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}
