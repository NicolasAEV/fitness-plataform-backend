import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { Client } from '../entities/client.entity';

@Injectable()
export class ClientRepository {
  constructor(
    @InjectRepository(Client)
    private readonly repository: Repository<Client>,
  ) {}

  async create(clientData: Partial<Client>): Promise<Client> {
    const client = this.repository.create(clientData);
    return this.repository.save(client);
  }

  async findById(
    id: string,
    relations: string[] = [],
  ): Promise<Client | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async findByIdAndCoach(
    id: string,
    coachId: string,
    relations: string[] = [],
  ): Promise<Client | null> {
    return this.repository.findOne({
      where: { id, coachId },
      relations,
    });
  }

  async findAll(
    coachId: string,
    page: number = 1,
    limit: number = 10,
    isActive?: boolean,
  ): Promise<[Client[], number]> {
    const where: FindOptionsWhere<Client> = { coachId };

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    return this.repository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async findByEmail(email: string): Promise<Client | null> {
    return this.repository.findOne({ where: { email } });
  }

  async update(id: string, clientData: Partial<Client>): Promise<Client> {
    await this.repository.update(id, clientData);
    return this.findById(id);
  }

  async save(client: Client): Promise<Client> {
    return this.repository.save(client);
  }

  async remove(client: Client): Promise<void> {
    await this.repository.remove(client);
  }

  async countByCoach(coachId: string, isActive?: boolean): Promise<number> {
    const where: FindOptionsWhere<Client> = { coachId };

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    return this.repository.count({ where });
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.repository.count({ where: { email } });
    return count > 0;
  }
}
