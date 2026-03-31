import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { NutritionPlan } from './nutrition-plan.entity';
import { Client } from '@modules/clients/entities/client.entity';

export enum NutritionAssignmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  PAUSED = 'PAUSED',
}

@Entity('nutrition_plan_assignments', { schema: 'nutrition' })
export class NutritionPlanAssignment extends BaseEntity {
  @ManyToOne(() => NutritionPlan, (plan) => plan.assignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'planId' })
  plan: NutritionPlan;

  @Column()
  planId: string;

  @ManyToOne(() => Client, (client) => client.nutritionPlanAssignments, {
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
    enum: NutritionAssignmentStatus,
    default: NutritionAssignmentStatus.ACTIVE,
  })
  status: NutritionAssignmentStatus;

  @Column({ type: 'text', nullable: true })
  notes: string;
}
