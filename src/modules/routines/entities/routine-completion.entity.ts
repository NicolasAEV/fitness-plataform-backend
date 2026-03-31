import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { RoutineAssignment } from './routine-assignment.entity';
import { Client } from '@modules/clients/entities/client.entity';

@Entity('routine_completions', { schema: 'training' })
@Index(['assignmentId', 'completedDate'])
@Index(['clientId', 'completedDate'])
export class RoutineCompletion extends BaseEntity {
  @ManyToOne(() => RoutineAssignment, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'assignmentId' })
  assignment: RoutineAssignment;

  @Column()
  assignmentId: string;

  @ManyToOne(() => Client, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column()
  clientId: string;

  @Column({ type: 'date' })
  completedDate: Date; // Fecha en que el cliente completó la rutina

  @Column({ type: 'text', nullable: true })
  notes: string; // Notas del cliente (cómo se sintió, etc.)

  @Column({ type: 'int', nullable: true })
  durationMinutes: number; // Duración de la sesión en minutos
}
