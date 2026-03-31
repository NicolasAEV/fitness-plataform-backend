import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Client } from '@modules/clients/entities/client.entity';
import { Meal } from './meal.entity';
import { NutritionPlanAssignment } from './nutrition-plan-assignment.entity';

@Entity('nutrition_plans', { schema: 'nutrition' })
export class NutritionPlan extends BaseEntity {
  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', nullable: true })
  targetCalories: number;

  @Column({ type: 'json', nullable: true })
  macros: {
    protein: number;
    carbs: number;
    fats: number;
  };

  @Column({ type: 'simple-array', nullable: true })
  dietaryRestrictions: string[];

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @ManyToOne(() => User, (user) => user.nutritionPlans, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  createdById: string;

  @ManyToOne(() => Client, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column({ nullable: true })
  clientId: string;

  @OneToMany(() => Meal, (meal) => meal.nutritionPlan, {
    cascade: true,
    eager: true,
  })
  meals: Meal[];

  @OneToMany(() => NutritionPlanAssignment, (assignment) => assignment.plan)
  assignments: NutritionPlanAssignment[];

  @Column({ default: false })
  isArchived: boolean;
}
