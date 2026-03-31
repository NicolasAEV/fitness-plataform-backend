import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ClientChangePasswordDto {
  @ApiProperty({
    example: 'PasswordActual123',
    description: 'Contraseña actual',
  })
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @ApiProperty({
    example: 'NuevaPassword123',
    description: 'Nueva contraseña (mínimo 8 caracteres)',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  newPassword: string;

  @ApiProperty({
    example: 'NuevaPassword123',
    description: 'Confirmar nueva contraseña',
  })
  @IsString()
  @IsNotEmpty()
  confirmPassword: string;
}
