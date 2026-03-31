import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  MaxLength,
  MinLength,
  IsUUID,
} from 'class-validator';
import { ConversationTopic } from '../entities/conversation.entity';

export class CreateConversationDto {
  @ApiProperty({
    enum: ['rutinas', 'clientes', 'nutricion', 'general'],
    example: 'general',
  })
  @IsEnum(['rutinas', 'clientes', 'nutricion', 'general'])
  topic: ConversationTopic;

  @ApiPropertyOptional({
    description: 'Initial message to start the conversation',
    example: 'Hola, necesito ayuda con una rutina de entrenamiento',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  initialMessage?: string;
}

export class SendMessageDto {
  @ApiProperty({
    description: 'Message content',
    example: 'Quiero una rutina para ganar masa muscular',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  content: string;

  @ApiPropertyOptional({
    description: 'Context information for the AI',
  })
  @IsOptional()
  context?: {
    currentPage?: string;
    currentClientId?: string;
    currentRoutineId?: string;
    currentNutritionPlanId?: string;
  };
}

export class MessageResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty({ enum: ['user', 'assistant', 'system'] })
  role: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  timestamp: string;

  @ApiPropertyOptional()
  metadata?: Record<string, any>;
}

export class ConversationResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ enum: ['rutinas', 'clientes', 'nutricion', 'general'] })
  topic: ConversationTopic;

  @ApiProperty({ type: [MessageResponseDto] })
  messages: MessageResponseDto[];

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;

  @ApiProperty()
  isActive: boolean;
}

export class ConversationListResponseDto {
  @ApiProperty({ type: [ConversationResponseDto] })
  conversations: ConversationResponseDto[];

  @ApiProperty()
  total: number;
}

export class SendMessageResponseDto {
  @ApiProperty({ type: MessageResponseDto })
  message: MessageResponseDto;

  @ApiProperty({ type: ConversationResponseDto })
  conversation: ConversationResponseDto;
}
