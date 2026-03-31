import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'node:crypto';
import { Client } from './entities/client.entity';
import { ClientProgress } from './entities/client-progress.entity';
import { RoutineAssignment } from '@modules/routines/entities/routine-assignment.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';
import { ClientChatMessage } from '@modules/client-portal/entities/client-chat-message.entity';
import { ClientCredentialRepository } from '@modules/auth/repositories/client-credential.repository';
import { UserRepository } from '@modules/auth/repositories/user.repository';
import { EmailService } from '@modules/email/email.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { CreateProgressDto } from './dto/create-progress.dto';
import { PaginatedResponseDto } from '@common/dto/pagination.dto';

export interface ClientGrowthStats {
  currentMonthClients: number;
  previousMonthClients: number;
  growthPercentage: number;
  totalClients: number;
  activeClients: number;
}

@Injectable()
export class ClientsService {
  private readonly logger = new Logger(ClientsService.name);

  constructor(
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(ClientProgress)
    private readonly progressRepository: Repository<ClientProgress>,
    @InjectRepository(RoutineAssignment)
    private readonly routineAssignmentRepository: Repository<RoutineAssignment>,
    @InjectRepository(NutritionPlanAssignment)
    private readonly nutritionAssignmentRepository: Repository<NutritionPlanAssignment>,
    @InjectRepository(ClientChatMessage)
    private readonly chatMessageRepository: Repository<ClientChatMessage>,
    private readonly clientCredentialRepository: ClientCredentialRepository,
    private readonly userRepository: UserRepository,
    private readonly emailService: EmailService,
  ) {}

  async create(
    createClientDto: CreateClientDto,
    coachId: string,
  ): Promise<Client> {
    this.logger.log(`Creating client with email: ${createClientDto.email}`);

    // 1. Create the client
    const client = this.clientRepository.create({
      ...createClientDto,
      coachId,
    });
    const savedClient = await this.clientRepository.save(client);
    this.logger.log(`Client created with ID: ${savedClient.id}`);

    // 2. Generate temporary password
    const tempPassword = this.generateTemporaryPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    // 3. Create client credentials
    await this.clientCredentialRepository.create({
      clientId: savedClient.id,
      password: hashedPassword,
      isTemporaryPassword: true,
      isActive: true,
    });
    this.logger.log(`Credentials created for client: ${savedClient.id}`);

    // 4. Get coach info for email
    const coach = await this.userRepository.findById(coachId);
    const coachName = coach
      ? `${coach.firstName} ${coach.lastName}`
      : 'Tu Coach';
    const clientName = `${savedClient.firstName} ${savedClient.lastName}`;

    // 5. Send email with credentials (async, don't wait)
    this.emailService
      .sendClientCredentials(
        savedClient.email,
        tempPassword,
        coachName,
        clientName,
      )
      .then((sent) => {
        if (sent) {
          this.logger.log(`Credentials email sent to: ${savedClient.email}`);
        } else {
          this.logger.warn(
            `Failed to send credentials email to: ${savedClient.email}. Temp password: ${tempPassword}`,
          );
        }
      })
      .catch((error) => {
        this.logger.error(
          `Error sending credentials email to ${savedClient.email}`,
          error,
        );
      });

    return savedClient;
  }

  private generateTemporaryPassword(): string {
    // Generate 8 character password with letters and numbers
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  async findAll(
    coachId: string,
    page: number = 1,
    limit: number = 10,
    isActive?: boolean,
  ): Promise<PaginatedResponseDto<Client>> {
    const whereCondition: any = { coachId };

    if (isActive !== undefined) {
      whereCondition.isActive = isActive;
    }

    const [clients, total] = await this.clientRepository.findAndCount({
      where: whereCondition,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return new PaginatedResponseDto(clients, total, page, limit);
  }

  async findOne(id: string, coachId: string): Promise<Client> {
    const client = await this.clientRepository.findOne({
      where: { id, coachId },
      relations: [
        'progressRecords',
        'routineAssignments',
        'routineAssignments.routine',
        'nutritionPlanAssignments',
        'nutritionPlanAssignments.plan',
      ],
    });

    if (!client) {
      throw new NotFoundException(`Client with ID ${id} not found`);
    }

    return client;
  }

  async update(
    id: string,
    updateClientDto: UpdateClientDto,
    coachId: string,
  ): Promise<Client> {
    const client = await this.findOne(id, coachId);
    Object.assign(client, updateClientDto);
    return this.clientRepository.save(client);
  }

  async remove(id: string, coachId: string): Promise<void> {
    const client = await this.findOne(id, coachId);
    await this.clientRepository.remove(client);
  }

  async deactivate(id: string, coachId: string): Promise<Client> {
    const client = await this.findOne(id, coachId);
    client.isActive = false;
    return this.clientRepository.save(client);
  }

  async activate(id: string, coachId: string): Promise<Client> {
    const client = await this.findOne(id, coachId);
    client.isActive = true;
    return this.clientRepository.save(client);
  }

  async addProgress(
    createProgressDto: CreateProgressDto,
    coachId: string,
  ): Promise<ClientProgress> {
    // Validate that the client belongs to the requesting coach
    await this.findOne(createProgressDto.clientId, coachId);

    const progress = this.progressRepository.create(createProgressDto);
    return this.progressRepository.save(progress);
  }

  async getProgress(
    clientId: string,
    coachId: string,
  ): Promise<ClientProgress[]> {
    await this.findOne(clientId, coachId);

    return this.progressRepository.find({
      where: { clientId },
      order: { recordDate: 'DESC' },
    });
  }

  async getProgressById(
    progressId: string,
    coachId: string,
  ): Promise<ClientProgress> {
    const progress = await this.progressRepository.findOne({
      where: { id: progressId },
      relations: ['client'],
    });

    if (!progress) {
      throw new NotFoundException(
        `Progress record with ID ${progressId} not found`,
      );
    }

    if (progress.client.coachId !== coachId) {
      throw new NotFoundException(
        `Progress record with ID ${progressId} not found`,
      );
    }

    return progress;
  }

  async updateProgress(
    progressId: string,
    updateData: Partial<CreateProgressDto>,
    coachId: string,
  ): Promise<ClientProgress> {
    const progress = await this.getProgressById(progressId, coachId);
    Object.assign(progress, updateData);
    return this.progressRepository.save(progress);
  }

  async deleteProgress(progressId: string, coachId: string): Promise<void> {
    const progress = await this.getProgressById(progressId, coachId);
    await this.progressRepository.remove(progress);
  }

  async getRoutineHistory(
    clientId: string,
    coachId: string,
  ): Promise<RoutineAssignment[]> {
    // Validar que el cliente pertenece al coach
    await this.findOne(clientId, coachId);

    return this.routineAssignmentRepository.find({
      where: { clientId },
      relations: ['routine', 'routine.exercises'],
      order: { startDate: 'DESC' },
    });
  }

  async getNutritionHistory(
    clientId: string,
    coachId: string,
  ): Promise<NutritionPlanAssignment[]> {
    // Validar que el cliente pertenece al coach
    await this.findOne(clientId, coachId);

    return this.nutritionAssignmentRepository.find({
      where: { clientId },
      relations: ['plan', 'plan.meals', 'plan.meals.foods'],
      order: { startDate: 'DESC' },
    });
  }

  async getGrowthStats(coachId: string): Promise<ClientGrowthStats> {
    const now = new Date();

    // Start of current month
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Start of previous month
    const previousMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1,
    );

    // End of previous month (start of current month)
    const previousMonthEnd = currentMonthStart;

    // Count clients created in current month
    const currentMonthClients = await this.clientRepository
      .createQueryBuilder('client')
      .where('client.coachId = :coachId', { coachId })
      .andWhere('client.createdAt >= :start', { start: currentMonthStart })
      .getCount();

    // Count clients created in previous month
    const previousMonthClients = await this.clientRepository
      .createQueryBuilder('client')
      .where('client.coachId = :coachId', { coachId })
      .andWhere('client.createdAt >= :start', { start: previousMonthStart })
      .andWhere('client.createdAt < :end', { end: previousMonthEnd })
      .getCount();

    // Total clients
    const totalClients = await this.clientRepository.count({
      where: { coachId },
    });

    // Active clients
    const activeClients = await this.clientRepository.count({
      where: { coachId, isActive: true },
    });

    // Calculate growth percentage
    let growthPercentage = 0;
    if (previousMonthClients > 0) {
      growthPercentage = Math.round(
        ((currentMonthClients - previousMonthClients) / previousMonthClients) *
          100,
      );
    } else if (currentMonthClients > 0) {
      growthPercentage = 100; // If no clients last month but clients this month, 100% growth
    }

    return {
      currentMonthClients,
      previousMonthClients,
      growthPercentage,
      totalClients,
      activeClients,
    };
  }

  // ==================== CHAT ====================

  async getClientChatMessages(
    clientId: string,
    coachId: string,
    limit: number = 100,
  ) {
    // Verify client belongs to coach
    await this.findOne(clientId, coachId);

    const messages = await this.chatMessageRepository.find({
      where: { clientId },
      order: { createdAt: 'ASC' },
      take: limit,
    });

    return messages.map((msg) => ({
      id: msg.id,
      sender: msg.sender,
      content: msg.content,
      isRead: msg.isRead,
      readAt: msg.readAt ? msg.readAt.toISOString() : null,
      createdAt: msg.createdAt.toISOString(),
    }));
  }

  async sendMessageToClient(
    clientId: string,
    coachId: string,
    content: string,
  ) {
    // Verify client belongs to coach
    await this.findOne(clientId, coachId);

    const message = this.chatMessageRepository.create({
      clientId,
      coachId,
      sender: 'coach',
      content,
      isRead: false,
    });

    const savedMessage = await this.chatMessageRepository.save(message);
    this.logger.log(`Coach ${coachId} sent message to client ${clientId}`);

    return {
      id: savedMessage.id,
      sender: savedMessage.sender,
      content: savedMessage.content,
      isRead: savedMessage.isRead,
      readAt: savedMessage.readAt ? savedMessage.readAt.toISOString() : null,
      createdAt: savedMessage.createdAt.toISOString(),
      clientId: savedMessage.clientId,
      coachId: savedMessage.coachId,
    };
  }

  async markClientMessagesAsRead(clientId: string, coachId: string) {
    // Verify client belongs to coach
    await this.findOne(clientId, coachId);

    await this.chatMessageRepository.update(
      {
        clientId,
        sender: 'client',
        isRead: false,
      },
      {
        isRead: true,
        readAt: new Date(),
      },
    );

    return { message: 'Mensajes marcados como leídos' };
  }

  async getClientsWithUnreadMessages(coachId: string) {
    const unreadCounts = await this.chatMessageRepository
      .createQueryBuilder('msg')
      .select('msg.clientId', 'clientId')
      .addSelect('COUNT(*)', 'unreadCount')
      .where('msg.coachId = :coachId', { coachId })
      .andWhere('msg.sender = :sender', { sender: 'client' })
      .andWhere('msg.isRead = :isRead', { isRead: false })
      .groupBy('msg.clientId')
      .getRawMany();

    const clientIds = unreadCounts.map((u) => u.clientId);

    if (clientIds.length === 0) {
      return [];
    }

    const clients = await this.clientRepository.findBy({ id: In(clientIds) });

    return clients.map((client) => {
      const unreadInfo = unreadCounts.find((u) => u.clientId === client.id);
      return {
        id: client.id,
        firstName: client.firstName,
        lastName: client.lastName,
        email: client.email,
        unreadCount: Number.parseInt(unreadInfo?.unreadCount || '0'),
      };
    });
  }
}
