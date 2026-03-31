import { Entity, Column, OneToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { Client } from '@modules/clients/entities/client.entity';

@Entity('client_credentials', { schema: 'auth' })
export class ClientCredential extends BaseEntity {
  @OneToOne(() => Client, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column({ unique: true })
  clientId: string;

  @Column()
  password: string;

  @Column({ default: true })
  isTemporaryPassword: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastPasswordChangeAt: Date;

  @Column({ default: true })
  isActive: boolean;
}
