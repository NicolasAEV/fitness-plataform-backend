import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Meal } from '../entities/meal.entity';

@Injectable()
export class MealRepository {
  constructor(
    @InjectRepository(Meal)
    private readonly repository: Repository<Meal>,
  ) {}

  async create(mealData: Partial<Meal>): Promise<Meal> {
    const meal = this.repository.create(mealData);
    return this.repository.save(meal);
  }

  async createMany(mealsData: Partial<Meal>[]): Promise<Meal[]> {
    const meals = this.repository.create(mealsData);
    return this.repository.save(meals);
  }

  async findById(id: string, relations: string[] = []): Promise<Meal | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async findByNutritionPlanId(planId: string): Promise<Meal[]> {
    return this.repository.find({
      where: { nutritionPlanId: planId },
      relations: ['foods'],
      order: { orderIndex: 'ASC' },
    });
  }

  async deleteByNutritionPlanId(planId: string): Promise<void> {
    await this.repository.delete({ nutritionPlanId: planId });
  }

  async update(id: string, mealData: Partial<Meal>): Promise<Meal> {
    await this.repository.update(id, mealData);
    return this.findById(id, ['foods']);
  }

  async save(meal: Meal): Promise<Meal> {
    return this.repository.save(meal);
  }

  async remove(meal: Meal): Promise<void> {
    await this.repository.remove(meal);
  }
}
