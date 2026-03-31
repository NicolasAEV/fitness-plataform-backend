import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation, ConversationTopic } from '../entities/conversation.entity';

@Injectable()
export class ConversationRepository {
  private readonly logger = new Logger(ConversationRepository.name);

  constructor(
    @InjectRepository(Conversation)
    private readonly repository: Repository<Conversation>,
  ) {}

  async create(
    userId: string,
    topic: ConversationTopic,
    title: string,
  ): Promise<Conversation> {
    this.logger.debug(`Creating conversation for user ${userId}`);
    const conversation = this.repository.create({
      userId,
      topic,
      title,
      isActive: true,
      messages: [],
    });
    return this.repository.save(conversation);
  }

  async findById(id: string): Promise<Conversation | null> {
    this.logger.debug(`Finding conversation by id: ${id}`);
    return this.repository.findOne({
      where: { id },
      relations: ['messages'],
      order: { messages: { createdAt: 'ASC' } },
    });
  }

  async findByIdAndUser(id: string, userId: string): Promise<Conversation | null> {
    this.logger.debug(`Finding conversation ${id} for user ${userId}`);
    return this.repository.findOne({
      where: { id, userId },
      relations: ['messages'],
      order: { messages: { createdAt: 'ASC' } },
    });
  }

  async findAllByUser(
    userId: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ conversations: Conversation[]; total: number }> {
    this.logger.debug(`Finding conversations for user ${userId}`);
    const [conversations, total] = await this.repository.findAndCount({
      where: { userId },
      relations: ['messages'],
      order: { updatedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { conversations, total };
  }

  async update(conversation: Conversation): Promise<Conversation> {
    this.logger.debug(`Updating conversation ${conversation.id}`);
    return this.repository.save(conversation);
  }

  async delete(id: string, userId: string): Promise<boolean> {
    this.logger.debug(`Deleting conversation ${id} for user ${userId}`);
    const result = await this.repository.delete({ id, userId });
    return (result.affected ?? 0) > 0;
  }

  async updateTitle(id: string, title: string): Promise<void> {
    this.logger.debug(`Updating title for conversation ${id}`);
    await this.repository.update(id, { title });
  }
}
