import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsInt,
  IsArray,
  ValidateNested,
  IsEnum,
  IsObject,
  IsNumber,
  Min,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MealType } from '../entities/meal.entity';

export class MacrosDto {
  @IsNumber()
  @Min(0)
  protein: number;

  @IsNumber()
  @Min(0)
  carbs: number;

  @IsNumber()
  @Min(0)
  fats: number;
}

export class CreateFoodDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @Min(0)
  quantity: number;

  @IsString()
  @IsNotEmpty()
  unit: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  calories?: number;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => MacrosDto)
  macros?: MacrosDto;

  @IsOptional()
  @IsString()
  preparationNotes?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;
}

export class CreateMealDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEnum(MealType)
  type: MealType;

  @IsOptional()
  @IsString()
  suggestedTime?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFoodDto)
  foods: CreateFoodDto[];

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateNutritionPlanDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  targetCalories?: number;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => MacrosDto)
  macros?: MacrosDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dietaryRestrictions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsUUID()
  clientId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateMealDto)
  meals: CreateMealDto[];
}
