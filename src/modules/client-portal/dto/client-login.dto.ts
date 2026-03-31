import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ClientLoginDto {
  @ApiProperty({
    example: 'cliente@example.com',
    description: 'Email del cliente',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    example: 'ABC12345',
    description: 'Contraseña del cliente',
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}
