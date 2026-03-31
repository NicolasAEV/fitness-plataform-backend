import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { NutritionPlan } from '../entities/nutrition-plan.entity';

@Injectable()
export class NutritionPlanRepository {
  constructor(
    @InjectRepository(NutritionPlan)
    private readonly repository: Repository<NutritionPlan>,
  ) {}

  async create(planData: Partial<NutritionPlan>): Promise<NutritionPlan> {
    const plan = this.repository.create(planData);
    return this.repository.save(plan);
  }

  async findById(
    id: string,
    relations: string[] = [],
  ): Promise<NutritionPlan | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async findByIdAndCoach(
    id: string,
    coachId: string,
    relations: string[] = [],
  ): Promise<NutritionPlan | null> {
    return this.repository.findOne({
      where: { id, createdById: coachId },
      relations,
    });
  }

  async findAll(
    coachId: string,
    page: number = 1,
    limit: number = 10,
    includeArchived: boolean = false,
  ): Promise<[NutritionPlan[], number]> {
    const where: FindOptionsWhere<NutritionPlan> = { createdById: coachId };

    if (!includeArchived) {
      where.isArchived = false;
    }

    return this.repository.findAndCount({
      where,
      relations: ['meals', 'meals.foods'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async update(
    id: string,
    planData: Partial<NutritionPlan>,
  ): Promise<NutritionPlan> {
    await this.repository.update(id, planData);
    return this.findById(id, ['meals', 'meals.foods']);
  }

  async save(plan: NutritionPlan): Promise<NutritionPlan> {
    return this.repository.save(plan);
  }

  async remove(plan: NutritionPlan): Promise<void> {
    await this.repository.remove(plan);
  }

  async countByCoach(coachId: string): Promise<number> {
    return this.repository.count({
      where: { createdById: coachId, isArchived: false },
    });
  }
}
