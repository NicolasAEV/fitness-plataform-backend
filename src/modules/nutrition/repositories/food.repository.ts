import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Food } from '../entities/food.entity';

@Injectable()
export class FoodRepository {
  constructor(
    @InjectRepository(Food)
    private readonly repository: Repository<Food>,
  ) {}

  async create(foodData: Partial<Food>): Promise<Food> {
    const food = this.repository.create(foodData);
    return this.repository.save(food);
  }

  async createMany(foodsData: Partial<Food>[]): Promise<Food[]> {
    const foods = this.repository.create(foodsData);
    return this.repository.save(foods);
  }

  async findById(id: string): Promise<Food | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByMealId(mealId: string): Promise<Food[]> {
    return this.repository.find({
      where: { mealId },
      order: { orderIndex: 'ASC' },
    });
  }

  async deleteByMealId(mealId: string): Promise<void> {
    await this.repository.delete({ mealId });
  }

  async update(id: string, foodData: Partial<Food>): Promise<Food> {
    await this.repository.update(id, foodData);
    return this.findById(id);
  }

  async save(food: Food): Promise<Food> {
    return this.repository.save(food);
  }

  async remove(food: Food): Promise<void> {
    await this.repository.remove(food);
  }
}
