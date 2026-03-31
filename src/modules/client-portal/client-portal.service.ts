import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { ClientCredentialRepository } from '@modules/auth/repositories/client-credential.repository';
import { Client } from '@modules/clients/entities/client.entity';
import { ClientProgress } from '@modules/clients/entities/client-progress.entity';
import {
  RoutineAssignment,
  AssignmentStatus,
} from '@modules/routines/entities/routine-assignment.entity';
import { RoutineCompletion } from '@modules/routines/entities/routine-completion.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';
import { User, UserRole } from '@modules/auth/entities/user.entity';
import { ClientCredential } from '@modules/auth/entities/client-credential.entity';
import { ClientChatMessage } from './entities/client-chat-message.entity';
import { ClientLoginDto } from './dto/client-login.dto';
import { ForceChangePasswordDto } from './dto/force-change-password.dto';
import { ClientChangePasswordDto } from './dto/client-change-password.dto';
import { AddClientProgressDto } from './dto/add-client-progress.dto';
import { ClientRegisterDto } from './dto/client-register.dto';
import { SelectCoachDto } from './dto/select-coach.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { ChatMessageResponseDto } from './dto/chat-message-response.dto';
import { CompleteRoutineDto } from './dto/complete-routine.dto';

@Injectable()
export class ClientPortalService {
  private readonly logger = new Logger(ClientPortalService.name);

  constructor(
    private readonly clientCredentialRepository: ClientCredentialRepository,
    private readonly jwtService: JwtService,
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(ClientProgress)
    private readonly progressRepository: Repository<ClientProgress>,
    @InjectRepository(RoutineAssignment)
    private readonly routineAssignmentRepository: Repository<RoutineAssignment>,
    @InjectRepository(RoutineCompletion)
    private readonly routineCompletionRepository: Repository<RoutineCompletion>,
    @InjectRepository(NutritionPlanAssignment)
    private readonly nutritionAssignmentRepository: Repository<NutritionPlanAssignment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(ClientCredential)
    private readonly credentialRepository: Repository<ClientCredential>,
    @InjectRepository(ClientChatMessage)
    private readonly chatMessageRepository: Repository<ClientChatMessage>,
  ) {}

  // ==================== AUTH ====================

  async login(loginDto: ClientLoginDto) {
    this.logger.log(`Client login attempt for: ${loginDto.email}`);

    const credential = await this.clientCredentialRepository.findByClientEmail(
      loginDto.email,
    );

    if (!credential) {
      this.logger.warn(`Login failed: Client not found for ${loginDto.email}`);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!credential.isActive) {
      this.logger.warn(
        `Login failed: Credentials inactive for ${loginDto.email}`,
      );
      throw new UnauthorizedException('Cuenta desactivada');
    }

    if (!credential.client.isActive) {
      this.logger.warn(
        `Login failed: Client account inactive for ${loginDto.email}`,
      );
      throw new UnauthorizedException('Cuenta desactivada');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      credential.password,
    );

    if (!isPasswordValid) {
      this.logger.warn(`Login failed: Invalid password for ${loginDto.email}`);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const payload = {
      email: credential.client.email,
      sub: credential.clientId,
      role: UserRole.CLIENT,
    };

    this.logger.log(`Client logged in successfully: ${loginDto.email}`);

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: credential.client.id,
        email: credential.client.email,
        firstName: credential.client.firstName,
        lastName: credential.client.lastName,
        role: UserRole.CLIENT,
      },
      isTemporaryPassword: credential.isTemporaryPassword,
    };
  }

  async register(dto: ClientRegisterDto) {
    this.logger.log(`Client registration attempt for: ${dto.email}`);

    // Validate passwords match
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Las contraseñas no coinciden');
    }

    // Check if email already exists
    const existingClient = await this.clientRepository.findOne({
      where: { email: dto.email },
    });

    if (existingClient) {
      throw new ConflictException('Ya existe una cuenta con este email');
    }

    // Validate coach if provided
    let coach: User | null = null;
    if (dto.coachId) {
      coach = await this.userRepository.findOne({
        where: { id: dto.coachId, role: UserRole.COACH, isActive: true },
      });

      if (!coach) {
        throw new NotFoundException('Coach no encontrado');
      }
    }

    // Create client
    const client = this.clientRepository.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      coach: coach,
      isActive: true,
    });

    const savedClient = await this.clientRepository.save(client);

    // Create credentials with hashed password
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const credential = this.credentialRepository.create({
      clientId: savedClient.id,
      password: hashedPassword,
      isTemporaryPassword: false,
      isActive: true,
    });

    await this.credentialRepository.save(credential);

    // Generate JWT token
    const payload = {
      email: savedClient.email,
      sub: savedClient.id,
      role: UserRole.CLIENT,
    };

    this.logger.log(`Client registered successfully: ${dto.email}`);

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: savedClient.id,
        email: savedClient.email,
        firstName: savedClient.firstName,
        lastName: savedClient.lastName,
        role: UserRole.CLIENT,
      },
      isTemporaryPassword: false,
    };
  }

  async getAvailableCoaches() {
    const coaches = await this.userRepository.find({
      where: { role: UserRole.COACH, isActive: true },
      select: ['id', 'firstName', 'lastName', 'email'],
      order: { firstName: 'ASC' },
    });

    return coaches.map((coach) => ({
      id: coach.id,
      firstName: coach.firstName,
      lastName: coach.lastName,
      email: coach.email,
    }));
  }

  async forceChangePassword(
    clientId: string,
    dto: ForceChangePasswordDto,
  ): Promise<{ message: string; access_token: string }> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Las contraseñas no coinciden');
    }

    const credential =
      await this.clientCredentialRepository.findByClientId(clientId);

    if (!credential) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.clientCredentialRepository.updatePassword(
      clientId,
      hashedPassword,
      false,
    );

    // Generate new token without temporary password flag
    const payload = {
      email: credential.client.email,
      sub: clientId,
      role: UserRole.CLIENT,
    };

    this.logger.log(`Password changed successfully for client: ${clientId}`);

    return {
      message: 'Contraseña actualizada correctamente',
      access_token: this.jwtService.sign(payload),
    };
  }

  async changePassword(
    clientId: string,
    dto: ClientChangePasswordDto,
  ): Promise<{ message: string }> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Las contraseñas no coinciden');
    }

    const credential =
      await this.clientCredentialRepository.findByClientId(clientId);

    if (!credential) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      dto.currentPassword,
      credential.password,
    );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Contraseña actual incorrecta');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);
    await this.clientCredentialRepository.updatePassword(
      clientId,
      hashedPassword,
      false,
    );

    this.logger.log(`Password changed for client: ${clientId}`);

    return { message: 'Contraseña actualizada correctamente' };
  }

  // ==================== PROFILE ====================

  async getProfile(clientId: string) {
    const client = await this.clientRepository.findOne({
      where: { id: clientId },
      relations: ['coach'],
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    return {
      id: client.id,
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phone: client.phone,
      dateOfBirth: client.dateOfBirth,
      height: client.height,
      weight: client.weight,
      goals: client.goals,
      coach: client.coach
        ? {
            id: client.coach.id,
            firstName: client.coach.firstName,
            lastName: client.coach.lastName,
            email: client.coach.email,
          }
        : null,
    };
  }

  // ==================== DASHBOARD ====================

  async getDashboard(clientId: string) {
    const [client, activeRoutine, activeNutrition, latestProgress] =
      await Promise.all([
        this.getProfile(clientId),
        this.getActiveRoutine(clientId),
        this.getActiveNutritionPlan(clientId),
        this.getLatestProgress(clientId),
      ]);

    // Always show active routine if exists
    // The client will track their own progress
    const todaySession = activeRoutine;

    // Get weekly progress if there's an active routine
    let weeklyProgress = null;
    if (activeRoutine) {
      weeklyProgress = await this.getWeeklyProgress(clientId, activeRoutine.id);
    }

    return {
      profile: client,
      todaySession,
      weeklyProgress,
      nutrition: activeNutrition
        ? {
            planName: activeNutrition.plan.title,
            dailyCalories: activeNutrition.plan.targetCalories,
            macros: activeNutrition.plan.macros,
          }
        : null,
      latestProgress,
    };
  }

  // ==================== ROUTINES ====================

  async getActiveRoutines(clientId: string) {
    const assignments = await this.routineAssignmentRepository.find({
      where: {
        clientId,
        status: AssignmentStatus.ACTIVE as any,
      },
      relations: ['routine', 'routine.exercises'],
      order: { startDate: 'DESC' },
    });

    return assignments.map((assignment) => ({
      id: assignment.id,
      routine: {
        id: assignment.routine.id,
        title: assignment.routine.title,
        description: assignment.routine.description,
        durationWeeks: assignment.routine.durationWeeks,
        exercises: assignment.routine.exercises?.map((ex) => ({
          id: ex.id,
          name: ex.name,
          sets: ex.sets,
          repsScheme: ex.repsScheme,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
          videoUrl: ex.videoUrl,
          muscleGroups: ex.muscleGroups,
          orderIndex: ex.orderIndex,
        })),
      },
      startDate: assignment.startDate,
      endDate: assignment.endDate,
      status: assignment.status,
      notes: assignment.notes,
      weeklyFrequency: assignment.weeklyFrequency || 3,
      recommendedDays: assignment.recommendedDays || [],
    }));
  }

  async getActiveRoutine(clientId: string) {
    const assignment = await this.routineAssignmentRepository.findOne({
      where: {
        clientId,
        status: AssignmentStatus.ACTIVE as any,
      },
      relations: ['routine', 'routine.exercises'],
      order: { startDate: 'DESC' },
    });

    if (!assignment) {
      return null;
    }

    return {
      id: assignment.id,
      routine: {
        id: assignment.routine.id,
        title: assignment.routine.title,
        description: assignment.routine.description,
        durationWeeks: assignment.routine.durationWeeks,
        exercises: assignment.routine.exercises?.map((ex) => ({
          id: ex.id,
          name: ex.name,
          sets: ex.sets,
          repsScheme: ex.repsScheme,
          weight: ex.weight,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
          orderIndex: ex.orderIndex,
        })),
      },
      startDate: assignment.startDate,
      endDate: assignment.endDate,
      notes: assignment.notes,
      weeklyFrequency: assignment.weeklyFrequency || 3,
      recommendedDays: assignment.recommendedDays || [],
    };
  }

  async getRoutineHistory(clientId: string) {
    const assignments = await this.routineAssignmentRepository.find({
      where: { clientId },
      relations: ['routine'],
      order: { startDate: 'DESC' },
    });

    return assignments.map((a) => ({
      id: a.id,
      routine: {
        id: a.routine.id,
        title: a.routine.title,
        description: a.routine.description,
      },
      startDate: a.startDate,
      endDate: a.endDate,
      status: a.status,
    }));
  }

  async completeRoutine(clientId: string, dto: CompleteRoutineDto) {
    // Verificar que la asignación existe y pertenece al cliente
    const assignment = await this.routineAssignmentRepository.findOne({
      where: {
        id: dto.assignmentId,
        clientId,
        status: AssignmentStatus.ACTIVE as any,
      },
    });

    if (!assignment) {
      throw new NotFoundException('Routine assignment not found');
    }

    // Verificar si ya completó hoy
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existingCompletion = await this.routineCompletionRepository.findOne({
      where: {
        assignmentId: dto.assignmentId,
        clientId,
        completedDate: today as any,
      },
    });

    if (existingCompletion) {
      throw new BadRequestException('Ya marcaste esta rutina como completada hoy');
    }

    // Crear la completación
    const completion = this.routineCompletionRepository.create({
      assignmentId: dto.assignmentId,
      clientId,
      completedDate: today,
      notes: dto.notes,
      durationMinutes: dto.durationMinutes,
    });

    await this.routineCompletionRepository.save(completion);

    return { message: 'Rutina marcada como completada', completion };
  }

  async getWeeklyProgress(clientId: string, assignmentId: string) {
    // Obtener inicio de la semana (lunes)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Si es domingo, retroceder 6 días
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() + diff);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // Contar completaciones esta semana
    const completions = await this.routineCompletionRepository.find({
      where: {
        assignmentId,
        clientId,
        completedDate: Between(weekStart, weekEnd) as any,
      },
      order: { completedDate: 'DESC' },
    });

    // Obtener la asignación para saber la frecuencia requerida
    const assignment = await this.routineAssignmentRepository.findOne({
      where: { id: assignmentId },
    });

    return {
      weekStart,
      weekEnd,
      completed: completions.length,
      target: assignment?.weeklyFrequency || 3,
      completions: completions.map(c => ({
        date: c.completedDate,
        notes: c.notes,
        durationMinutes: c.durationMinutes,
      })),
    };
  }

  // ==================== NUTRITION ====================

  async getActiveNutritionPlan(clientId: string) {
    const assignment = await this.nutritionAssignmentRepository.findOne({
      where: {
        clientId,
        status: AssignmentStatus.ACTIVE as any,
      },
      relations: ['plan', 'plan.meals', 'plan.meals.foods'],
      order: { startDate: 'DESC' },
    });

    if (!assignment) {
      return null;
    }

    return {
      id: assignment.id,
      plan: {
        id: assignment.plan.id,
        title: assignment.plan.title,
        description: assignment.plan.description,
        targetCalories: assignment.plan.targetCalories,
        macros: assignment.plan.macros,
        meals: assignment.plan.meals?.map((meal) => ({
          id: meal.id,
          name: meal.name,
          type: meal.type,
          suggestedTime: meal.suggestedTime,
          foods: meal.foods?.map((food) => ({
            id: food.id,
            name: food.name,
            quantity: food.quantity,
            unit: food.unit,
            calories: food.calories,
            macros: food.macros,
          })),
        })),
      },
      startDate: assignment.startDate,
      endDate: assignment.endDate,
      notes: assignment.notes,
    };
  }

  async getNutritionHistory(clientId: string) {
    const assignments = await this.nutritionAssignmentRepository.find({
      where: { clientId },
      relations: ['plan'],
      order: { startDate: 'DESC' },
    });

    return assignments.map((a) => ({
      id: a.id,
      plan: {
        id: a.plan.id,
        title: a.plan.title,
        targetCalories: a.plan.targetCalories,
      },
      startDate: a.startDate,
      endDate: a.endDate,
      status: a.status,
    }));
  }

  // ==================== PROGRESS ====================

  async addProgress(clientId: string, dto: AddClientProgressDto) {
    const progress = this.progressRepository.create({
      clientId,
      recordDate: dto.recordDate,
      weight: dto.weight,
      bodyFatPercentage: dto.bodyFatPercentage,
      muscleMass: dto.muscleMass,
      measurements: dto.measurements,
      notes: dto.notes,
    });

    const saved = await this.progressRepository.save(progress);
    this.logger.log(`Progress added for client: ${clientId}`);

    return saved;
  }

  async getProgressHistory(clientId: string, limit: number = 30) {
    return this.progressRepository.find({
      where: { clientId },
      order: { recordDate: 'DESC' },
      take: limit,
    });
  }

  async getLatestProgress(clientId: string) {
    return this.progressRepository.findOne({
      where: { clientId },
      order: { recordDate: 'DESC' },
    });
  }

  // ==================== COACH INFO ====================

  async getCoachInfo(clientId: string) {
    const client = await this.clientRepository.findOne({
      where: { id: clientId },
      relations: ['coach'],
    });

    if (!client?.coach) {
      throw new NotFoundException('Coach no encontrado');
    }

    return {
      id: client.coach.id,
      firstName: client.coach.firstName,
      lastName: client.coach.lastName,
      email: client.coach.email,
    };
  }

  async selectCoach(
    clientId: string,
    dto: SelectCoachDto,
  ): Promise<{ message: string }> {
    const client = await this.clientRepository.findOne({
      where: { id: clientId },
      relations: ['coach'],
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    // Find the coach
    const coach = await this.userRepository.findOne({
      where: { id: dto.coachId, role: UserRole.COACH, isActive: true },
    });

    if (!coach) {
      throw new NotFoundException('Coach no encontrado o no disponible');
    }

    // Assign coach to client
    client.coach = coach;
    await this.clientRepository.save(client);

    this.logger.log(
      `Coach ${coach.firstName} ${coach.lastName} assigned to client ${clientId}`,
    );

    return {
      message: `Coach ${coach.firstName} ${coach.lastName} asignado correctamente`,
    };
  }

  // ==================== QUOTES ====================

  async getRandomQuote(): Promise<{ quote: string; author: string }> {
    const quotes = [
      {
        quote: 'El único mal entrenamiento es el que no hiciste',
        author: 'Desconocido',
      },
      {
        quote:
          'Tu cuerpo puede resistir casi cualquier cosa. Es tu mente la que debes convencer',
        author: 'Desconocido',
      },
      {
        quote: 'No se trata de ser el mejor. Se trata de ser mejor que ayer',
        author: 'Desconocido',
      },
      {
        quote:
          'La motivación es lo que te pone en marcha. El hábito es lo que te mantiene',
        author: 'Jim Ryun',
      },
      {
        quote: 'No cuentes los días, haz que los días cuenten',
        author: 'Muhammad Ali',
      },
      {
        quote: 'El dolor que sientes hoy será la fuerza que sentirás mañana',
        author: 'Desconocido',
      },
      {
        quote:
          'La disciplina es hacer lo que se debe hacer, cuando se debe hacer, aunque no quieras hacerlo',
        author: 'Desconocido',
      },
      {
        quote:
          'Si quieres algo que nunca has tenido, debes hacer algo que nunca has hecho',
        author: 'Thomas Jefferson',
      },
      {
        quote: 'No pares cuando estés cansado. Para cuando hayas terminado',
        author: 'Desconocido',
      },
      {
        quote:
          'El éxito no es para los elegidos, es para quienes trabajan por él',
        author: 'Desconocido',
      },
    ];

    const randomIndex = Math.floor(Math.random() * quotes.length);
    return quotes[randomIndex];
  }

  // ==================== CHAT ====================

  async sendMessage(
    clientId: string,
    dto: SendMessageDto,
  ): Promise<ChatMessageResponseDto> {
    this.logger.log(`Client ${clientId} sending message`);

    const client = await this.clientRepository.findOne({
      where: { id: clientId },
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    if (!client.coachId) {
      throw new BadRequestException('No tienes un coach asignado');
    }

    const message = this.chatMessageRepository.create({
      clientId,
      coachId: client.coachId,
      sender: 'client',
      content: dto.content,
      isRead: false,
    });

    const savedMessage = await this.chatMessageRepository.save(message);
    this.logger.log(
      `Message sent by client ${clientId} to coach ${client.coachId}`,
    );

    return {
      id: savedMessage.id,
      sender: savedMessage.sender,
      content: savedMessage.content,
      isRead: savedMessage.isRead,
      readAt: savedMessage.readAt ? savedMessage.readAt.toISOString() : null,
      createdAt: savedMessage.createdAt.toISOString(),
      coachId: client.coachId,
      clientId: savedMessage.clientId,
    };
  }

  async getMessages(
    clientId: string,
    limit: number = 50,
  ): Promise<ChatMessageResponseDto[]> {
    this.logger.log(`Getting messages for client ${clientId}`);

    const client = await this.clientRepository.findOne({
      where: { id: clientId },
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    if (!client.coachId) {
      return [];
    }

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

  async markMessagesAsRead(clientId: string): Promise<{ message: string }> {
    this.logger.log(`Marking messages as read for client ${clientId}`);

    await this.chatMessageRepository.update(
      {
        clientId,
        sender: 'coach',
        isRead: false,
      },
      {
        isRead: true,
        readAt: new Date(),
      },
    );

    return { message: 'Mensajes marcados como leídos' };
  }
}
