import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { Routine } from './routine.entity';
import { Client } from '@modules/clients/entities/client.entity';

export enum AssignmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  PAUSED = 'PAUSED',
}

@Entity('routine_assignments', { schema: 'training' })
export class RoutineAssignment extends BaseEntity {
  @ManyToOne(() => Routine, (routine) => routine.assignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'routineId' })
  routine: Routine;

  @Column()
  routineId: string;

  @ManyToOne(() => Client, (client) => client.routineAssignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column()
  clientId: string;

  @Column({ type: 'date' })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  endDate: Date;

  @Column({
    type: 'enum',
    enum: AssignmentStatus,
    default: AssignmentStatus.ACTIVE,
  })
  status: AssignmentStatus;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'int', nullable: true, default: 3 })
  weeklyFrequency: number; // Cuántas veces por semana debe hacerse (ej: 2, 3, 4)

  @Column({ type: 'jsonb', nullable: true })
  recommendedDays: number[]; // Días recomendados (opcional): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
}
