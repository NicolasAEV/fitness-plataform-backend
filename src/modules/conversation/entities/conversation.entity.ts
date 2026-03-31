import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Message } from './message.entity';

export type ConversationTopic = 'rutinas' | 'clientes' | 'nutricion' | 'general';

@Entity({ name: 'conversations', schema: 'chat' })
export class Conversation extends BaseEntity {
  @Column({ length: 255 })
  title: string;

  @Column({
    type: 'varchar',
    length: 50,
    default: 'general',
  })
  topic: ConversationTopic;

  @Column({ default: true })
  isActive: boolean;

  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => Message, (message) => message.conversation, {
    cascade: true,
    eager: true,
  })
  messages: Message[];
}
