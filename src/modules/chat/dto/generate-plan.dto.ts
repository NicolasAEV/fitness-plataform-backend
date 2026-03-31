import { IsString, IsNotEmpty, IsOptional, IsEnum, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum PlanType {
  ROUTINE = 'routine',
  NUTRITION = 'nutrition',
}

export enum TrainingGoal {
  VOLUME = 'volume',
  DEFINITION = 'definition',
  MAINTENANCE = 'maintenance',
  RECOMPOSITION = 'recomposition',
}

export enum NutritionPace {
  SLOW = 'slow',
  MODERATE = 'moderate',
  INTENSE = 'intense',
}

export interface GeneratePlanOptions {
  prompt: string;
  planType?: PlanType;
  fileBuffer?: Buffer;
  fileMimeType?: string;
  clientId?: string;
  userId?: string;
  nutritionPace?: string;
  trainingGoal?: string;
}

export interface ModifyPlanOptions {
  currentPlan: any;
  modificationPrompt: string;
  planType: PlanType;
  clientId?: string;
  userId?: string;
}

export class GeneratePlanDto {
  @ApiProperty({
    description: 'Prompt text describing what kind of plan to generate',
    example: 'Genera una rutina de hipertrofia para 4 días a la semana, enfocada en pecho y espalda',
  })
  @IsString()
  @IsNotEmpty()
  prompt: string;

  @ApiPropertyOptional({
    description: 'Type of plan to generate',
    enum: PlanType,
    default: PlanType.ROUTINE,
  })
  @IsOptional()
  @IsEnum(PlanType)
  planType?: PlanType;

  @ApiPropertyOptional({
    description: 'Client ID to personalize the plan for a specific client',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional({
    description: 'Training goal for routine plans',
    enum: TrainingGoal,
    default: TrainingGoal.VOLUME,
  })
  @IsOptional()
  @IsEnum(TrainingGoal)
  trainingGoal?: TrainingGoal;
}

export class ModifyPlanDto {
  @ApiProperty({
    description: 'ID of the plan to modify (routine or nutrition plan)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  planId: string;

  @ApiProperty({
    description: 'Type of plan to modify',
    enum: PlanType,
  })
  @IsEnum(PlanType)
  @IsNotEmpty()
  planType: PlanType;

  @ApiProperty({
    description: 'Modification instructions describing what changes to make',
    example: 'Aumenta las series de ejercicios de pecho a 5 y reduce el descanso a 60 segundos',
  })
  @IsString()
  @IsNotEmpty()
  modificationPrompt: string;
}

// Response schemas for Gemini
export const RoutineResponseSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Título del plan de entrenamiento' },
    description: { type: 'string', description: 'Descripción general del plan' },
    type: { 
      type: 'string', 
      enum: ['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'FLEXIBILITY', 'MIXED'],
      description: 'Tipo de rutina'
    },
    durationWeeks: { type: 'number', description: 'Duración en semanas' },
    summary: { type: 'string', description: 'Resumen del plan generado' },
    days: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dayName: { type: 'string', description: 'Nombre del día (ej: Día 1 - Pecho)' },
          exercises: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Nombre del ejercicio' },
                sets: { type: 'number', description: 'Número de series' },
                repsScheme: { type: 'string', description: 'Esquema de repeticiones (ej: 8-12)' },
                restSeconds: { type: 'number', description: 'Segundos de descanso' },
                notes: { type: 'string', description: 'Notas adicionales' },
                muscleGroups: { 
                  type: 'array', 
                  items: { type: 'string' },
                  description: 'Grupos musculares trabajados' 
                },
              },
              required: ['name', 'sets', 'repsScheme'],
            },
          },
        },
        required: ['dayName', 'exercises'],
      },
    },
  },
  required: ['title', 'description', 'days'],
};

export const NutritionResponseSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Título del plan nutricional' },
    description: { type: 'string', description: 'Descripción del plan' },
    targetCalories: { type: 'number', description: 'Calorías objetivo diarias' },
    macros: {
      type: 'object',
      properties: {
        protein: { type: 'number', description: 'Gramos de proteína' },
        carbs: { type: 'number', description: 'Gramos de carbohidratos' },
        fats: { type: 'number', description: 'Gramos de grasas' },
      },
      required: ['protein', 'carbs', 'fats'],
    },
    summary: { type: 'string', description: 'Resumen del plan nutricional' },
    meals: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Nombre de la comida' },
          type: { 
            type: 'string', 
            enum: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'],
            description: 'Tipo de comida' 
          },
          foods: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Nombre del alimento' },
                quantity: { type: 'string', description: 'Cantidad' },
                unit: { type: 'string', description: 'Unidad de medida' },
              },
              required: ['name', 'quantity', 'unit'],
            },
          },
        },
        required: ['name', 'type', 'foods'],
      },
    },
  },
  required: ['title', 'description', 'targetCalories', 'macros', 'meals'],
};
