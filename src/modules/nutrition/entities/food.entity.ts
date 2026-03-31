import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { Meal } from './meal.entity';

@Entity('foods', { schema: 'nutrition' })
export class Food extends BaseEntity {
  @Column()
  name: string;

  @Column({ type: 'decimal', precision: 7, scale: 2 })
  quantity: number;

  @Column()
  unit: string;

  @Column({ type: 'int', nullable: true })
  calories: number;

  @Column({ type: 'json', nullable: true })
  macros: {
    protein: number;
    carbs: number;
    fats: number;
  };

  @Column({ type: 'text', nullable: true })
  preparationNotes: string;

  @ManyToOne(() => Meal, (meal) => meal.foods, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'mealId' })
  meal: Meal;

  @Column()
  mealId: string;

  @Column({ type: 'int', default: 0 })
  orderIndex: number;
}
