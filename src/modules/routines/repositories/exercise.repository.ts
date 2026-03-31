import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Exercise } from '../entities/exercise.entity';

@Injectable()
export class ExerciseRepository {
  constructor(
    @InjectRepository(Exercise)
    private readonly repository: Repository<Exercise>,
  ) {}

  async create(exerciseData: Partial<Exercise>): Promise<Exercise> {
    const exercise = this.repository.create(exerciseData);
    return this.repository.save(exercise);
  }

  async createMany(exercisesData: Partial<Exercise>[]): Promise<Exercise[]> {
    const exercises = this.repository.create(exercisesData);
    return this.repository.save(exercises);
  }

  async findByRoutineId(routineId: string): Promise<Exercise[]> {
    return this.repository.find({
      where: { routineId },
      order: { orderIndex: 'ASC' },
    });
  }

  async deleteByRoutineId(routineId: string): Promise<void> {
    await this.repository.delete({ routineId });
  }

  async findById(id: string): Promise<Exercise | null> {
    return this.repository.findOne({ where: { id } });
  }

  async update(id: string, exerciseData: Partial<Exercise>): Promise<Exercise> {
    await this.repository.update(id, exerciseData);
    return this.findById(id);
  }

  async remove(exercise: Exercise): Promise<void> {
    await this.repository.remove(exercise);
  }
}
