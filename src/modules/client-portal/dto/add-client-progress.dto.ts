import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ClientMeasurementsDto {
  @ApiPropertyOptional({ example: 100, description: 'Pecho en cm' })
  @IsOptional()
  @IsNumber()
  chest?: number;

  @ApiPropertyOptional({ example: 35, description: 'Bíceps en cm' })
  @IsOptional()
  @IsNumber()
  biceps?: number;

  @ApiPropertyOptional({ example: 80, description: 'Cintura en cm' })
  @IsOptional()
  @IsNumber()
  waist?: number;

  @ApiPropertyOptional({ example: 95, description: 'Cadera en cm' })
  @IsOptional()
  @IsNumber()
  hips?: number;

  @ApiPropertyOptional({ example: 55, description: 'Muslos en cm' })
  @IsOptional()
  @IsNumber()
  quads?: number;

  @ApiPropertyOptional({ example: 38, description: 'Pantorrillas en cm' })
  @IsOptional()
  @IsNumber()
  calves?: number;
}

export class AddClientProgressDto {
  @ApiProperty({
    example: '2024-01-15',
    description: 'Fecha del registro',
  })
  @IsDateString()
  @IsNotEmpty()
  recordDate: string;

  @ApiPropertyOptional({ example: 75.5, description: 'Peso en kg' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;

  @ApiPropertyOptional({
    example: 18.5,
    description: 'Porcentaje de grasa corporal',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  bodyFatPercentage?: number;

  @ApiPropertyOptional({ example: 35.2, description: 'Masa muscular en kg' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  muscleMass?: number;

  @ApiPropertyOptional({
    type: ClientMeasurementsDto,
    description: 'Medidas corporales',
  })
  @IsOptional()
  @IsObject()
  measurements?: ClientMeasurementsDto;

  @ApiPropertyOptional({
    example: 'Me siento con más energía esta semana',
    description: 'Notas adicionales',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
