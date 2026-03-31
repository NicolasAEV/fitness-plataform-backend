import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Client } from '@modules/clients/entities/client.entity';
import { Exercise } from './exercise.entity';
import { RoutineAssignment } from './routine-assignment.entity';

export enum RoutineType {
  TEMPLATE = 'Template',
  ASSIGNED = 'Assigned',
}

@Entity('routines', { schema: 'training' })
export class Routine extends BaseEntity {
  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: RoutineType,
    default: RoutineType.TEMPLATE,
  })
  type: RoutineType;

  @Column({ type: 'int', nullable: true })
  durationWeeks: number;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @ManyToOne(() => User, (user) => user.routines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  createdById: string;

  @ManyToOne(() => Client, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column({ nullable: true })
  clientId: string;

  @OneToMany(() => Exercise, (exercise) => exercise.routine, {
    cascade: true,
    eager: true,
  })
  exercises: Exercise[];

  @OneToMany(() => RoutineAssignment, (assignment) => assignment.routine)
  assignments: RoutineAssignment[];

  @Column({ default: false })
  isArchived: boolean;
}
