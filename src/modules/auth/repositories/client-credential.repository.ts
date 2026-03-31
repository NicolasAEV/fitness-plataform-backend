import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientCredential } from '../entities/client-credential.entity';

@Injectable()
export class ClientCredentialRepository {
  private readonly logger = new Logger(ClientCredentialRepository.name);

  constructor(
    @InjectRepository(ClientCredential)
    private readonly repository: Repository<ClientCredential>,
  ) {}

  async create(data: Partial<ClientCredential>): Promise<ClientCredential> {
    this.logger.debug(`Creating credentials for client: ${data.clientId}`);
    const credential = this.repository.create(data);
    const saved = await this.repository.save(credential);
    this.logger.debug(`Credentials created with ID: ${saved.id}`);
    return saved;
  }

  async findByClientId(clientId: string): Promise<ClientCredential | null> {
    this.logger.debug(`Finding credentials for client: ${clientId}`);
    return this.repository.findOne({
      where: { clientId },
      relations: ['client'],
    });
  }

  async findByClientEmail(email: string): Promise<ClientCredential | null> {
    this.logger.debug(`Finding credentials by client email: ${email}`);
    return this.repository
      .createQueryBuilder('credential')
      .innerJoinAndSelect('credential.client', 'client')
      .where('LOWER(client.email) = LOWER(:email)', { email })
      .getOne();
  }

  async findByClientIdWithCoach(
    clientId: string,
  ): Promise<ClientCredential | null> {
    this.logger.debug(`Finding credentials with coach for client: ${clientId}`);
    return this.repository
      .createQueryBuilder('credential')
      .innerJoinAndSelect('credential.client', 'client')
      .innerJoinAndSelect('client.coach', 'coach')
      .where('credential.clientId = :clientId', { clientId })
      .getOne();
  }

  async update(
    clientId: string,
    data: Partial<ClientCredential>,
  ): Promise<ClientCredential> {
    this.logger.debug(`Updating credentials for client: ${clientId}`);
    await this.repository.update({ clientId }, data);
    return this.findByClientId(clientId);
  }

  async updatePassword(
    clientId: string,
    hashedPassword: string,
    isTemporary: boolean = false,
  ): Promise<ClientCredential> {
    this.logger.debug(`Updating password for client: ${clientId}`);
    await this.repository.update(
      { clientId },
      {
        password: hashedPassword,
        isTemporaryPassword: isTemporary,
        lastPasswordChangeAt: new Date(),
      },
    );
    return this.findByClientId(clientId);
  }

  async deactivate(clientId: string): Promise<void> {
    this.logger.debug(`Deactivating credentials for client: ${clientId}`);
    await this.repository.update({ clientId }, { isActive: false });
  }

  async activate(clientId: string): Promise<void> {
    this.logger.debug(`Activating credentials for client: ${clientId}`);
    await this.repository.update({ clientId }, { isActive: true });
  }

  async delete(clientId: string): Promise<void> {
    this.logger.debug(`Deleting credentials for client: ${clientId}`);
    await this.repository.delete({ clientId });
  }

  async existsByClientId(clientId: string): Promise<boolean> {
    const count = await this.repository.count({ where: { clientId } });
    return count > 0;
  }
}
