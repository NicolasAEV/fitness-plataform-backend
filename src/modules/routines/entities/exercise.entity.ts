import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { Routine } from './routine.entity';

@Entity('exercises', { schema: 'training' })
export class Exercise extends BaseEntity {
  @Column()
  name: string;

  @Column({ type: 'int' })
  sets: number;

  @Column()
  repsScheme: string;

  @Column({ nullable: true })
  weight: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  restSeconds: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  videoUrl: string;

  @Column({ type: 'int', default: 0 })
  orderIndex: number;

  @ManyToOne(() => Routine, (routine) => routine.exercises, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'routineId' })
  routine: Routine;

  @Column()
  routineId: string;

  @Column({ type: 'simple-array', nullable: true })
  muscleGroups: string[];
}
