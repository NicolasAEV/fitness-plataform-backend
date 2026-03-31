import {
  IsNotEmpty,
  IsString,
  IsDateString,
  IsOptional,
  IsEnum,
  IsInt,
  IsArray,
  Min,
  Max,
} from 'class-validator';
import { AssignmentStatus } from '../entities/routine-assignment.entity';

export class AssignRoutineDto {
  @IsString()
  @IsNotEmpty()
  routineId: string;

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
  @IsEnum(AssignmentStatus)
  status?: AssignmentStatus;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  weeklyFrequency?: number; // Cuántas veces por semana (1-7)

  @IsOptional()
  @IsArray()
  recommendedDays?: number[]; // Días recomendados [0-6], opcional
}

