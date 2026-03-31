import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

@Injectable()
export class UserRepository {
  private readonly logger = new Logger(UserRepository.name);

  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async create(userData: Partial<User>): Promise<User> {
    this.logger.debug(`Creating new user with email: ${userData.email}`);
    const user = this.repository.create(userData);
    const savedUser = await this.repository.save(user);
    this.logger.debug(`User created with ID: ${savedUser.id}`);
    return savedUser;
  }

  async findByEmail(email: string): Promise<User | null> {
    this.logger.debug(`Finding user by email: ${email}`);
    return this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = LOWER(:email)', { email })
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    this.logger.debug(`Finding user by ID: ${id}`);
    return this.repository.findOne({ where: { id } });
  }

  async findByIdWithRelations(
    id: string,
    relations: string[] = [],
  ): Promise<User | null> {
    return this.repository.findOne({
      where: { id },
      relations,
    });
  }

  async update(id: string, userData: Partial<User>): Promise<User> {
    await this.repository.update(id, userData);
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = LOWER(:email)', { email })
      .getCount();
    return count > 0;
  }

  async findByFacebookId(facebookId: string): Promise<User | null> {
    this.logger.debug(`Finding user by Facebook ID: ${facebookId}`);
    return this.repository.findOne({ where: { facebookId } });
  }
}
