import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendChatMessageDto {
  @ApiProperty({
    example: 'Excelente progreso esta semana! Sigue así',
    description: 'Contenido del mensaje',
  })
  @IsString()
  @IsNotEmpty({ message: 'El mensaje no puede estar vacío' })
  @MaxLength(2000, { message: 'El mensaje no puede superar los 2000 caracteres' })
  content: string;
}
