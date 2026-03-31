import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoutineAssignment } from '../entities/routine-assignment.entity';

@Injectable()
export class RoutineAssignmentRepository {
  constructor(
    @InjectRepository(RoutineAssignment)
    private readonly repository: Repository<RoutineAssignment>,
  ) {}

  async create(
    assignmentData: Partial<RoutineAssignment>,
  ): Promise<RoutineAssignment> {
    const assignment = this.repository.create(assignmentData);
    return this.repository.save(assignment);
  }

  async findById(
    id: string,
    relations: string[] = [],
  ): Promise<RoutineAssignment | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async findByClientId(
    clientId: string,
    relations: string[] = [],
  ): Promise<RoutineAssignment[]> {
    return this.repository.find({
      where: { clientId },
      relations,
      order: { createdAt: 'DESC' },
    });
  }

  async findByRoutineId(
    routineId: string,
    relations: string[] = [],
  ): Promise<RoutineAssignment[]> {
    return this.repository.find({
      where: { routineId },
      relations,
      order: { createdAt: 'DESC' },
    });
  }

  async update(
    id: string,
    assignmentData: Partial<RoutineAssignment>,
  ): Promise<RoutineAssignment> {
    await this.repository.update(id, assignmentData);
    return this.findById(id, ['routine', 'client']);
  }

  async save(assignment: RoutineAssignment): Promise<RoutineAssignment> {
    return this.repository.save(assignment);
  }

  async remove(assignment: RoutineAssignment): Promise<void> {
    await this.repository.remove(assignment);
  }
}
