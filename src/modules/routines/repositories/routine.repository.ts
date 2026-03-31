import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Routine } from '../entities/routine.entity';

@Injectable()
export class RoutineRepository {
  constructor(
    @InjectRepository(Routine)
    private readonly repository: Repository<Routine>,
  ) {}

  async create(routineData: Partial<Routine>): Promise<Routine> {
    const routine = this.repository.create(routineData);
    return this.repository.save(routine);
  }

  async findById(id: string, relations: string[] = []): Promise<Routine | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async findByIdAndCoach(
    id: string,
    coachId: string,
    relations: string[] = [],
  ): Promise<Routine | null> {
    return this.repository.findOne({
      where: { id, createdById: coachId },
      relations,
    });
  }

  async findAll(
    coachId: string,
    page: number = 1,
    limit: number = 10,
    archiveFilter: 'all' | 'active' | 'archived' = 'active',
  ): Promise<[Routine[], number]> {
    // Use queryBuilder to handle NULL values properly
    const queryBuilder = this.repository
      .createQueryBuilder('routine')
      .leftJoinAndSelect('routine.exercises', 'exercises')
      .leftJoinAndSelect('routine.client', 'client')
      .where('routine.createdById = :coachId', { coachId })
      .orderBy('routine.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    // Apply archive filter - treat NULL as false (not archived)
    if (archiveFilter === 'active') {
      queryBuilder.andWhere('(routine.isArchived = false OR routine.isArchived IS NULL)');
    } else if (archiveFilter === 'archived') {
      queryBuilder.andWhere('routine.isArchived = true');
    }
    // 'all' doesn't add isArchived filter

    return queryBuilder.getManyAndCount();
  }

  async update(id: string, routineData: Partial<Routine>): Promise<Routine> {
    await this.repository.update(id, routineData);
    return this.findById(id, ['exercises']);
  }

  async save(routine: Routine): Promise<Routine> {
    return this.repository.save(routine);
  }

  async remove(routine: Routine): Promise<void> {
    await this.repository.remove(routine);
  }

  async countByCoach(coachId: string): Promise<number> {
    return this.repository.count({
      where: { createdById: coachId, isArchived: false },
    });
  }
}
