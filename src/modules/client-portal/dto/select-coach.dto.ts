import { IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SelectCoachDto {
  @ApiProperty({
    description: 'ID del coach a seleccionar',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsNotEmpty({ message: 'El ID del coach es requerido' })
  @IsUUID('4', { message: 'El ID del coach debe ser un UUID válido' })
  coachId: string;
}
