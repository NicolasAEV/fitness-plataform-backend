import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsInt,
  Min,
} from 'class-validator';

export class CompleteRoutineDto {
  @IsString()
  @IsNotEmpty()
  assignmentId: string;

  @IsOptional()
  @IsString()
  notes?: string; // Notas del cliente sobre la sesión

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMinutes?: number; // Duración de la sesión
}
