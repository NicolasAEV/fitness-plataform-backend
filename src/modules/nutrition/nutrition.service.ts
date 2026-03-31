import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NutritionPlan } from './entities/nutrition-plan.entity';
import { Meal } from './entities/meal.entity';
import { Food } from './entities/food.entity';
import { NutritionPlanAssignment } from './entities/nutrition-plan-assignment.entity';
import { CreateNutritionPlanDto } from './dto/create-nutrition-plan.dto';
import { UpdateNutritionPlanDto } from './dto/update-nutrition-plan.dto';
import { AssignNutritionPlanDto } from './dto/assign-nutrition-plan.dto';
import { PaginatedResponseDto } from '@common/dto/pagination.dto';

@Injectable()
export class NutritionService {
  constructor(
    @InjectRepository(NutritionPlan)
    private readonly planRepository: Repository<NutritionPlan>,
    @InjectRepository(Meal)
    private readonly mealRepository: Repository<Meal>,
    @InjectRepository(Food)
    private readonly foodRepository: Repository<Food>,
    @InjectRepository(NutritionPlanAssignment)
    private readonly assignmentRepository: Repository<NutritionPlanAssignment>,
  ) {}

  async create(
    createPlanDto: CreateNutritionPlanDto,
    userId: string,
  ): Promise<NutritionPlan> {
    const { meals, ...planData } = createPlanDto;

    const plan = this.planRepository.create({
      ...planData,
      createdById: userId,
    });

    const savedPlan = await this.planRepository.save(plan);

    if (meals && meals.length > 0) {
      for (const mealDto of meals) {
        const { foods, ...mealData } = mealDto;

        const meal = this.mealRepository.create({
          ...mealData,
          nutritionPlanId: savedPlan.id,
        });

        const savedMeal = await this.mealRepository.save(meal);

        if (foods && foods.length > 0) {
          const foodEntities = foods.map((foodDto, index) =>
            this.foodRepository.create({
              ...foodDto,
              mealId: savedMeal.id,
              orderIndex: foodDto.orderIndex ?? index,
            }),
          );

          await this.foodRepository.save(foodEntities);
        }
      }
    }

    return this.findOne(savedPlan.id, userId);
  }

  async findAll(
    userId: string,
    page: number = 1,
    limit: number = 10,
    archiveFilter: 'all' | 'active' | 'archived' = 'active',
  ): Promise<PaginatedResponseDto<NutritionPlan>> {
    // Use queryBuilder to handle NULL values properly
    const queryBuilder = this.planRepository
      .createQueryBuilder('plan')
      .leftJoinAndSelect('plan.meals', 'meals')
      .leftJoinAndSelect('meals.foods', 'foods')
      .leftJoinAndSelect('plan.client', 'client')
      .where('plan.createdById = :userId', { userId })
      .orderBy('plan.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    // Apply archive filter - treat NULL as false (not archived)
    if (archiveFilter === 'active') {
      queryBuilder.andWhere(
        '(plan.isArchived = false OR plan.isArchived IS NULL)',
      );
    } else if (archiveFilter === 'archived') {
      queryBuilder.andWhere('plan.isArchived = true');
    }
    // 'all' doesn't add isArchived filter

    const [plans, total] = await queryBuilder.getManyAndCount();

    return new PaginatedResponseDto(plans, total, page, limit);
  }

  async findOne(id: string, userId: string): Promise<NutritionPlan> {
    const plan = await this.planRepository.findOne({
      where: { id, createdById: userId },
      relations: ['meals', 'meals.foods', 'client'],
    });

    if (!plan) {
      throw new NotFoundException(`Nutrition plan with ID ${id} not found`);
    }

    return plan;
  }

  async update(
    id: string,
    updatePlanDto: UpdateNutritionPlanDto,
    userId: string,
  ): Promise<NutritionPlan> {
    const plan = await this.findOne(id, userId);

    const { meals, ...planData } = updatePlanDto;

    Object.assign(plan, planData);
    await this.planRepository.save(plan);

    if (meals) {
      await this.mealRepository.delete({ nutritionPlanId: id });

      for (const mealDto of meals) {
        const { foods, ...mealData } = mealDto;

        const meal = this.mealRepository.create({
          ...mealData,
          nutritionPlanId: id,
        });

        const savedMeal = await this.mealRepository.save(meal);

        if (foods && foods.length > 0) {
          const foodEntities = foods.map((foodDto, index) =>
            this.foodRepository.create({
              ...foodDto,
              mealId: savedMeal.id,
              orderIndex: foodDto.orderIndex ?? index,
            }),
          );

          await this.foodRepository.save(foodEntities);
        }
      }
    }

    return this.findOne(id, userId);
  }

  async remove(id: string, userId: string): Promise<void> {
    const plan = await this.findOne(id, userId);
    await this.planRepository.remove(plan);
  }

  async archive(id: string, userId: string): Promise<NutritionPlan> {
    const plan = await this.findOne(id, userId);
    plan.isArchived = true;
    return this.planRepository.save(plan);
  }

  async unarchive(id: string, userId: string): Promise<NutritionPlan> {
    const plan = await this.findOne(id, userId);
    plan.isArchived = false;
    return this.planRepository.save(plan);
  }

  async assignToClient(
    assignPlanDto: AssignNutritionPlanDto,
    userId: string,
  ): Promise<NutritionPlanAssignment> {
    const plan = await this.findOne(assignPlanDto.planId, userId);

    if (!plan) {
      throw new NotFoundException('Nutrition plan not found');
    }

    const assignment = this.assignmentRepository.create(assignPlanDto);
    return this.assignmentRepository.save(assignment);
  }

  async getClientAssignments(
    clientId: string,
  ): Promise<NutritionPlanAssignment[]> {
    const assignments = await this.assignmentRepository.find({
      where: { clientId },
      relations: ['plan', 'plan.meals', 'plan.meals.foods'],
      order: { createdAt: 'DESC' },
    });
    // Solo retornar asignaciones activas
    return assignments.filter((a) => a.status === 'ACTIVE');
  }

  async removeAssignment(assignmentId: string, userId: string): Promise<void> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id: assignmentId },
      relations: ['plan'],
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    if (assignment.plan.createdById !== userId) {
      throw new ForbiddenException('You do not have access to this assignment');
    }

    // En lugar de eliminar, marcamos como COMPLETED para mantener el historial
    (assignment as any).status = 'COMPLETED';
    assignment.endDate = new Date();
    await this.assignmentRepository.save(assignment);
  }

  async updateAssignment(
    assignmentId: string,
    updateData: Partial<AssignNutritionPlanDto>,
    userId: string,
  ): Promise<NutritionPlanAssignment> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id: assignmentId },
      relations: ['plan'],
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    if (assignment.plan.createdById !== userId) {
      throw new ForbiddenException('You do not have access to this assignment');
    }

    Object.assign(assignment, updateData);
    return this.assignmentRepository.save(assignment);
  }
}
