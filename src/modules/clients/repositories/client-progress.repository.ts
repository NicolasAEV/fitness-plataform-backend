import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { ClientProgress } from '../entities/client-progress.entity';

@Injectable()
export class ClientProgressRepository {
  constructor(
    @InjectRepository(ClientProgress)
    private readonly repository: Repository<ClientProgress>,
  ) {}

  async create(progressData: Partial<ClientProgress>): Promise<ClientProgress> {
    const progress = this.repository.create(progressData);
    return this.repository.save(progress);
  }

  async findById(
    id: string,
    relations: string[] = [],
  ): Promise<ClientProgress | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async findByClientId(clientId: string): Promise<ClientProgress[]> {
    return this.repository.find({
      where: { clientId },
      order: { recordDate: 'DESC' },
    });
  }

  async findByClientIdPaginated(
    clientId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<[ClientProgress[], number]> {
    return this.repository.findAndCount({
      where: { clientId },
      order: { recordDate: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findByDateRange(
    clientId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<ClientProgress[]> {
    return this.repository.find({
      where: {
        clientId,
        recordDate: Between(startDate, endDate),
      },
      order: { recordDate: 'ASC' },
    });
  }

  async findLatestByClientId(clientId: string): Promise<ClientProgress | null> {
    return this.repository.findOne({
      where: { clientId },
      order: { recordDate: 'DESC' },
    });
  }

  async update(
    id: string,
    progressData: Partial<ClientProgress>,
  ): Promise<ClientProgress> {
    await this.repository.update(id, progressData);
    return this.findById(id);
  }

  async save(progress: ClientProgress): Promise<ClientProgress> {
    return this.repository.save(progress);
  }

  async remove(progress: ClientProgress): Promise<void> {
    await this.repository.remove(progress);
  }

  async countByClientId(clientId: string): Promise<number> {
    return this.repository.count({ where: { clientId } });
  }
}
