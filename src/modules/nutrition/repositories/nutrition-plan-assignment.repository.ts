import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NutritionPlanAssignment } from '../entities/nutrition-plan-assignment.entity';

@Injectable()
export class NutritionPlanAssignmentRepository {
  constructor(
    @InjectRepository(NutritionPlanAssignment)
    private readonly repository: Repository<NutritionPlanAssignment>,
  ) {}

  async create(
    assignmentData: Partial<NutritionPlanAssignment>,
  ): Promise<NutritionPlanAssignment> {
    const assignment = this.repository.create(assignmentData);
    return this.repository.save(assignment);
  }

  async findById(
    id: string,
    relations: string[] = [],
  ): Promise<NutritionPlanAssignment | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async findByClientId(
    clientId: string,
    relations: string[] = [],
  ): Promise<NutritionPlanAssignment[]> {
    return this.repository.find({
      where: { clientId },
      relations,
      order: { createdAt: 'DESC' },
    });
  }

  async findByPlanId(
    planId: string,
    relations: string[] = [],
  ): Promise<NutritionPlanAssignment[]> {
    return this.repository.find({
      where: { planId },
      relations,
      order: { createdAt: 'DESC' },
    });
  }

  async update(
    id: string,
    assignmentData: Partial<NutritionPlanAssignment>,
  ): Promise<NutritionPlanAssignment> {
    await this.repository.update(id, assignmentData);
    return this.findById(id, ['plan', 'client']);
  }

  async save(
    assignment: NutritionPlanAssignment,
  ): Promise<NutritionPlanAssignment> {
    return this.repository.save(assignment);
  }

  async remove(assignment: NutritionPlanAssignment): Promise<void> {
    await this.repository.remove(assignment);
  }
}
