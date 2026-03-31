import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { Client } from './client.entity';

@Entity('client_progress', { schema: 'clients' })
export class ClientProgress extends BaseEntity {
  @ManyToOne(() => Client, (client) => client.progressRecords, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column()
  clientId: string;

  @Column({ type: 'date' })
  recordDate: Date;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  weight: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  bodyFatPercentage: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  muscleMass: number;

  @Column({ type: 'json', nullable: true })
  measurements: {
    chest?: number;
    biceps?: number;
    waist?: number;
    hips?: number;
    quads?: number;
    calves?: number;
  };

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'simple-array', nullable: true })
  photos: string[];
}
