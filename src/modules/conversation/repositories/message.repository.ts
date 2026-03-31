import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message, MessageRole } from '../entities/message.entity';

@Injectable()
export class MessageRepository {
  private readonly logger = new Logger(MessageRepository.name);

  constructor(
    @InjectRepository(Message)
    private readonly repository: Repository<Message>,
  ) {}

  async create(
    conversationId: string,
    role: MessageRole,
    content: string,
    metadata?: Message['metadata'],
  ): Promise<Message> {
    this.logger.debug(`Creating message for conversation ${conversationId}`);
    const message = this.repository.create({
      conversationId,
      role,
      content,
      metadata,
    });
    return this.repository.save(message);
  }

  async findByConversationId(conversationId: string): Promise<Message[]> {
    this.logger.debug(`Finding messages for conversation ${conversationId}`);
    return this.repository.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
    });
  }

  async countByConversationId(conversationId: string): Promise<number> {
    return this.repository.count({ where: { conversationId } });
  }
}
