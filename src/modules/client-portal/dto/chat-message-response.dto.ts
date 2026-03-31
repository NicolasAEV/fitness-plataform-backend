import { ApiProperty } from '@nestjs/swagger';
import { MessageSender } from '../entities/client-chat-message.entity';

export class ChatMessageResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  sender: MessageSender;

  @ApiProperty()
  content: string;

  @ApiProperty()
  isRead: boolean;

  @ApiProperty()
  readAt: string | null;

  @ApiProperty()
  createdAt: string;

  @ApiProperty({ required: false })
  coachId?: string;

  @ApiProperty({ required: false })
  clientId?: string;
}
