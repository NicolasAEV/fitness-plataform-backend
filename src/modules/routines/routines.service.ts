import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { RoutineRepository } from './repositories/routine.repository';
import { ExerciseRepository } from './repositories/exercise.repository';
import { RoutineAssignmentRepository } from './repositories/routine-assignment.repository';
import { CreateRoutineDto } from './dto/create-routine.dto';
import { UpdateRoutineDto } from './dto/update-routine.dto';
import { AssignRoutineDto } from './dto/assign-routine.dto';
import { PaginatedResponseDto } from '@common/dto/pagination.dto';
import { Routine } from './entities/routine.entity';
import { RoutineAssignment } from './entities/routine-assignment.entity';

@Injectable()
export class RoutinesService {
  constructor(
    private readonly routineRepository: RoutineRepository,
    private readonly exerciseRepository: ExerciseRepository,
    private readonly assignmentRepository: RoutineAssignmentRepository,
  ) {}

  async create(
    createRoutineDto: CreateRoutineDto,
    userId: string,
  ): Promise<Routine> {
    const { exercises, ...routineData } = createRoutineDto;

    const savedRoutine = await this.routineRepository.create({
      ...routineData,
      createdById: userId,
    });

    if (exercises && exercises.length > 0) {
      const exercisesData = exercises.map((exerciseDto, index) => ({
        ...exerciseDto,
        routineId: savedRoutine.id,
        orderIndex: exerciseDto.orderIndex ?? index,
      }));

      await this.exerciseRepository.createMany(exercisesData);
    }

    return this.findOne(savedRoutine.id, userId);
  }

  async findAll(
    userId: string,
    page: number = 1,
    limit: number = 10,
    archiveFilter: 'all' | 'active' | 'archived' = 'active',
  ): Promise<PaginatedResponseDto<Routine>> {
    const [routines, total] = await this.routineRepository.findAll(
      userId,
      page,
      limit,
      archiveFilter,
    );

    return new PaginatedResponseDto(routines, total, page, limit);
  }

  async findOne(id: string, userId: string): Promise<Routine> {
    const routine = await this.routineRepository.findByIdAndCoach(id, userId, [
      'exercises',
      'client',
    ]);

    if (!routine) {
      throw new NotFoundException(`Routine with ID ${id} not found`);
    }

    return routine;
  }

  async update(
    id: string,
    updateRoutineDto: UpdateRoutineDto,
    userId: string,
  ): Promise<Routine> {
    const routine = await this.findOne(id, userId);

    const { exercises, ...routineData } = updateRoutineDto;

    Object.assign(routine, routineData);
    await this.routineRepository.save(routine);

    if (exercises) {
      await this.exerciseRepository.deleteByRoutineId(id);

      const exercisesData = exercises.map((exerciseDto, index) => ({
        ...exerciseDto,
        routineId: id,
        orderIndex: exerciseDto.orderIndex ?? index,
      }));

      await this.exerciseRepository.createMany(exercisesData);
    }

    return this.findOne(id, userId);
  }

  async remove(id: string, userId: string): Promise<void> {
    const routine = await this.findOne(id, userId);
    await this.routineRepository.remove(routine);
  }

  async archive(id: string, userId: string): Promise<Routine> {
    const routine = await this.findOne(id, userId);
    routine.isArchived = true;
    return this.routineRepository.save(routine);
  }

  async unarchive(id: string, userId: string): Promise<Routine> {
    const routine = await this.findOne(id, userId);
    routine.isArchived = false;
    return this.routineRepository.save(routine);
  }

  async assignToClient(
    assignRoutineDto: AssignRoutineDto,
    userId: string,
  ): Promise<RoutineAssignment> {
    const routine = await this.findOne(assignRoutineDto.routineId, userId);

    if (!routine) {
      throw new NotFoundException('Routine not found');
    }

    const assignmentData = {
      ...assignRoutineDto,
      startDate: new Date(assignRoutineDto.startDate),
      endDate: assignRoutineDto.endDate
        ? new Date(assignRoutineDto.endDate)
        : undefined,
    };

    return this.assignmentRepository.create(assignmentData);
  }

  async getClientAssignments(
    clientId: string,
    userId: string,
  ): Promise<RoutineAssignment[]> {
    const assignments = await this.assignmentRepository.findByClientId(clientId, [
      'routine',
      'routine.exercises',
    ]);
    // Solo retornar asignaciones activas
    return assignments.filter(a => a.status === 'ACTIVE');
  }

  async removeAssignment(assignmentId: string, userId: string): Promise<void> {
    const assignment = await this.assignmentRepository.findById(assignmentId, [
      'routine',
    ]);

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    if (assignment.routine.createdById !== userId) {
      throw new ForbiddenException('You do not have access to this assignment');
    }

    // En lugar de eliminar, marcamos como COMPLETED para mantener el historial
    (assignment as any).status = 'COMPLETED';
    assignment.endDate = new Date();
    await this.assignmentRepository.save(assignment);
  }

  async updateAssignment(
    assignmentId: string,
    updateData: Partial<AssignRoutineDto>,
    userId: string,
  ): Promise<RoutineAssignment> {
    const assignment = await this.assignmentRepository.findById(assignmentId, [
      'routine',
    ]);

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }

    if (assignment.routine.createdById !== userId) {
      throw new ForbiddenException('You do not have access to this assignment');
    }

    Object.assign(assignment, updateData);
    return this.assignmentRepository.save(assignment);
  }
}
