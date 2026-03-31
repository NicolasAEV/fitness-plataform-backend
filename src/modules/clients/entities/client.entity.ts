import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { User } from '@modules/auth/entities/user.entity';
import { ClientProgress } from './client-progress.entity';
import { RoutineAssignment } from '@modules/routines/entities/routine-assignment.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';

@Entity('clients', { schema: 'clients' })
export class Client extends BaseEntity {
  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: Date;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  height: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  weight: number;

  @Column({ type: 'text', nullable: true })
  goals: string;

  @Column({ type: 'text', nullable: true })
  medicalNotes: string;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => User, (user) => user.clients, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'coachId' })
  coach: User | null;

  @Column({ nullable: true })
  coachId: string | null;

  @OneToMany(() => ClientProgress, (progress) => progress.client)
  progressRecords: ClientProgress[];

  @OneToMany(() => RoutineAssignment, (assignment) => assignment.client)
  routineAssignments: RoutineAssignment[];

  @OneToMany(() => NutritionPlanAssignment, (assignment) => assignment.client)
  nutritionPlanAssignments: NutritionPlanAssignment[];
}
