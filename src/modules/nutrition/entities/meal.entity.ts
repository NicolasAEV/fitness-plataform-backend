import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { NutritionPlan } from './nutrition-plan.entity';
import { Food } from './food.entity';

export enum MealType {
  BREAKFAST = 'BREAKFAST',
  LUNCH = 'LUNCH',
  DINNER = 'DINNER',
  SNACK = 'SNACK',
}

@Entity('meals', { schema: 'nutrition' })
export class Meal extends BaseEntity {
  @Column()
  name: string;

  @Column({
    type: 'enum',
    enum: MealType,
  })
  type: MealType;

  @Column({ type: 'time', nullable: true })
  suggestedTime: string;

  @Column({ type: 'int', default: 0 })
  orderIndex: number;

  @ManyToOne(() => NutritionPlan, (plan) => plan.meals, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'nutritionPlanId' })
  nutritionPlan: NutritionPlan;

  @Column()
  nutritionPlanId: string;

  @OneToMany(() => Food, (food) => food.meal, {
    cascade: true,
    eager: true,
  })
  foods: Food[];

  @Column({ type: 'text', nullable: true })
  notes: string;
}
