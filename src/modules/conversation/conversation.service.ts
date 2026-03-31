import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { ConversationRepository } from './repositories/conversation.repository';
import { MessageRepository } from './repositories/message.repository';
import {
  Conversation,
  ConversationTopic,
} from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import {
  CreateConversationDto,
  SendMessageDto,
  ConversationResponseDto,
  MessageResponseDto,
} from './dto/conversation.dto';
import { ClientsService } from '../clients/clients.service';
import { RoutinesService } from '../routines/routines.service';
import { NutritionService } from '../nutrition/nutrition.service';

@Injectable()
export class ConversationService {
  private readonly logger = new Logger(ConversationService.name);
  private readonly genAI: GoogleGenAI | null = null;
  private readonly model = 'gemini-2.5-flash';

  constructor(
    private readonly configService: ConfigService,
    private readonly conversationRepository: ConversationRepository,
    private readonly messageRepository: MessageRepository,
    private readonly clientsService: ClientsService,
    private readonly routinesService: RoutinesService,
    private readonly nutritionService: NutritionService,
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        'GEMINI_API_KEY not configured - AI features will be disabled',
      );
    } else {
      this.genAI = new GoogleGenAI({ apiKey });
    }
  }

  async createConversation(
    userId: string,
    dto: CreateConversationDto,
  ): Promise<{ conversation: ConversationResponseDto }> {
    const title = dto.initialMessage
      ? this.generateTitle(dto.initialMessage)
      : this.getDefaultTitle(dto.topic);

    const conversation = await this.conversationRepository.create(
      userId,
      dto.topic,
      title,
    );

    // If there's an initial message, process it
    if (dto.initialMessage) {
      // Add user message
      await this.messageRepository.create(
        conversation.id,
        'user',
        dto.initialMessage,
      );

      // Generate AI response with userId for context
      const aiResponse = await this.generateAIResponse(
        conversation,
        dto.initialMessage,
        dto.topic,
        undefined,
        userId,
      );

      // Add AI message
      await this.messageRepository.create(
        conversation.id,
        'assistant',
        aiResponse,
      );

      // Update title based on conversation
      const newTitle = this.generateTitle(dto.initialMessage);
      await this.conversationRepository.updateTitle(conversation.id, newTitle);
    }

    // Fetch updated conversation with messages
    const updatedConversation = await this.conversationRepository.findById(
      conversation.id,
    );

    return {
      conversation: this.toConversationResponse(updatedConversation!),
    };
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    dto: SendMessageDto,
  ): Promise<{
    message: MessageResponseDto;
    conversation: ConversationResponseDto;
  }> {
    const conversation = await this.conversationRepository.findByIdAndUser(
      conversationId,
      userId,
    );

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    // Add user message
    const userMessage = await this.messageRepository.create(
      conversationId,
      'user',
      dto.content,
    );

    // Generate AI response with userId for context fetching
    const aiResponseContent = await this.generateAIResponse(
      conversation,
      dto.content,
      conversation.topic,
      dto.context,
      userId,
    );

    // Add AI message
    const aiMessage = await this.messageRepository.create(
      conversationId,
      'assistant',
      aiResponseContent,
    );

    // Fetch updated conversation
    const updatedConversation =
      await this.conversationRepository.findById(conversationId);

    return {
      message: this.toMessageResponse(aiMessage),
      conversation: this.toConversationResponse(updatedConversation!),
    };
  }

  async getConversation(
    userId: string,
    conversationId: string,
  ): Promise<ConversationResponseDto> {
    const conversation = await this.conversationRepository.findByIdAndUser(
      conversationId,
      userId,
    );

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return this.toConversationResponse(conversation);
  }

  async getConversations(
    userId: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ conversations: ConversationResponseDto[]; total: number }> {
    const result = await this.conversationRepository.findAllByUser(
      userId,
      page,
      limit,
    );

    return {
      conversations: result.conversations.map((c) =>
        this.toConversationResponse(c),
      ),
      total: result.total,
    };
  }

  async deleteConversation(
    userId: string,
    conversationId: string,
  ): Promise<void> {
    const deleted = await this.conversationRepository.delete(
      conversationId,
      userId,
    );

    if (!deleted) {
      throw new NotFoundException('Conversation not found');
    }
  }

  private async generateAIResponse(
    conversation: Conversation,
    userMessage: string,
    topic: ConversationTopic,
    context?: SendMessageDto['context'],
    userId?: string,
  ): Promise<string> {
    if (!this.genAI) {
      return 'Lo siento, el servicio de IA no esta disponible en este momento. Por favor, contacta al administrador.';
    }

    try {
      const systemPrompt = this.buildSystemPrompt(topic);
      const conversationHistory = this.buildConversationHistory(
        conversation.messages || [],
      );

      // Always get coach's data summary if userId is available
      let coachDataSummary = '';
      if (userId) {
        coachDataSummary = await this.buildCoachDataSummary(userId);
      }

      // Get specific context info if provided
      let contextInfo = '';
      if (context && userId) {
        contextInfo = await this.buildContextInfo(context, userId);
      }

      const fullPrompt = `${systemPrompt}

${coachDataSummary}

${contextInfo}

HISTORIAL DE CONVERSACION:
${conversationHistory}

MENSAJE DEL USUARIO:
${userMessage}

Por favor, responde de manera util y profesional. Si el usuario pregunta sobre sus clientes, rutinas o planes, usa la informacion proporcionada arriba.`;

      this.logger.log('Generating AI response...');

      const response = await this.genAI.models.generateContent({
        model: this.model,
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
      });

      const text = response.text;
      if (!text) {
        throw new Error('No response from AI');
      }

      this.logger.log('AI response generated successfully');
      return text;
    } catch (error) {
      this.logger.error('Error generating AI response:', error);
      return 'Lo siento, ocurrio un error al procesar tu mensaje. Por favor, intenta de nuevo.';
    }
  }

  private buildSystemPrompt(topic: ConversationTopic): string {
    const basePrompt = `Eres un asistente experto en fitness y nutricion para entrenadores personales.
Tu objetivo es ayudar a los entrenadores con informacion, consejos y recomendaciones profesionales.
Responde siempre en espanol y de manera concisa pero completa.
Usa un tono profesional pero amigable.`;

    const topicPrompts: Record<ConversationTopic, string> = {
      rutinas: `${basePrompt}

ESPECIALIDAD: Rutinas de Entrenamiento
- Ayuda con diseno de rutinas de entrenamiento
- Consejos sobre ejercicios, series, repeticiones y descansos
- Periodizacion y progresion del entrenamiento
- Adaptaciones para diferentes objetivos (fuerza, hipertrofia, resistencia)
- Prevencion de lesiones y tecnica correcta`,

      clientes: `${basePrompt}

ESPECIALIDAD: Gestion de Clientes
- Consejos sobre comunicacion con clientes
- Estrategias de motivacion y adherencia
- Evaluacion y seguimiento del progreso
- Manejo de expectativas
- Personalizacion de programas segun necesidades individuales`,

      nutricion: `${basePrompt}

ESPECIALIDAD: Nutricion y Planes Alimenticios
- Diseno de planes nutricionales
- Calculo de macronutrientes y calorias
- Estrategias para diferentes objetivos (perdida de grasa, ganancia muscular)
- Suplementacion basica
- Timing de nutrientes y comidas pre/post entreno`,

      general: `${basePrompt}

Puedes ayudar con cualquier tema relacionado con:
- Rutinas de entrenamiento
- Nutricion y alimentacion
- Gestion de clientes
- Consejos generales de fitness
- Motivacion y adherencia`,
    };

    return topicPrompts[topic] || topicPrompts.general;
  }

  private async buildCoachDataSummary(userId: string): Promise<string> {
    const parts: string[] = ['=== DATOS DE TU NEGOCIO ==='];

    try {
      // Get all clients
      const clientsResult = await this.clientsService.findAll(userId, 1, 50);
      if (clientsResult.data && clientsResult.data.length > 0) {
        const clientsList = clientsResult.data
          .map(
            (c) =>
              `  - ${c.firstName} ${c.lastName} (${c.isActive ? 'Activo' : 'Inactivo'})${c.goals ? ` - Objetivo: ${c.goals}` : ''}${c.weight ? ` - Peso: ${c.weight}kg` : ''}`,
          )
          .join('\n');
        parts.push(`
TUS CLIENTES (${clientsResult.total} total):
${clientsList}`);
      } else {
        parts.push('\nTUS CLIENTES: No tienes clientes registrados aun.');
      }
    } catch (error) {
      this.logger.warn(`Could not fetch clients: ${error.message}`);
    }

    try {
      // Get all routines
      const routinesResult = await this.routinesService.findAll(userId, 1, 50);
      if (routinesResult.data && routinesResult.data.length > 0) {
        const routinesList = routinesResult.data
          .map(
            (r) =>
              `  - ${r.title} (${r.type})${r.isArchived ? ' [Archivada]' : ''}${r.exercises ? ` - ${r.exercises.length} ejercicios` : ''}`,
          )
          .join('\n');
        parts.push(`
TUS RUTINAS (${routinesResult.total} total):
${routinesList}`);
      } else {
        parts.push('\nTUS RUTINAS: No tienes rutinas creadas aun.');
      }
    } catch (error) {
      this.logger.warn(`Could not fetch routines: ${error.message}`);
    }

    try {
      // Get all nutrition plans
      const nutritionResult = await this.nutritionService.findAll(
        userId,
        1,
        50,
      );
      if (nutritionResult.data && nutritionResult.data.length > 0) {
        const nutritionList = nutritionResult.data
          .map(
            (n) =>
              `  - ${n.title}${n.isArchived ? ' [Archivado]' : ''}${n.targetCalories ? ` - ${n.targetCalories} kcal` : ''}${n.meals ? ` - ${n.meals.length} comidas` : ''}`,
          )
          .join('\n');
        parts.push(`
TUS PLANES NUTRICIONALES (${nutritionResult.total} total):
${nutritionList}`);
      } else {
        parts.push('\nTUS PLANES NUTRICIONALES: No tienes planes creados aun.');
      }
    } catch (error) {
      this.logger.warn(`Could not fetch nutrition plans: ${error.message}`);
    }

    return parts.join('\n');
  }

  private buildConversationHistory(messages: Message[]): string {
    if (messages.length === 0) {
      return '(Nueva conversacion)';
    }

    // Take last 10 messages for context
    const recentMessages = messages.slice(-10);

    return recentMessages
      .map((msg) => {
        const role = msg.role === 'user' ? 'Usuario' : 'Asistente';
        return `${role}: ${msg.content}`;
      })
      .join('\n\n');
  }

  private async buildContextInfo(
    context: SendMessageDto['context'],
    userId: string,
  ): Promise<string> {
    if (!context) return '';

    const parts: string[] = ['CONTEXTO ACTUAL DEL ENTRENADOR:'];

    if (context.currentPage) {
      parts.push(`- Pagina actual: ${context.currentPage}`);
    }

    // Fetch client details if clientId is provided
    if (context.currentClientId) {
      try {
        const client = await this.clientsService.findOne(
          context.currentClientId,
          userId,
        );
        parts.push(`
DATOS DEL CLIENTE ACTUAL:
- Nombre: ${client.firstName} ${client.lastName}
- Email: ${client.email || 'No especificado'}
- Telefono: ${client.phone || 'No especificado'}
- Fecha de nacimiento: ${client.dateOfBirth || 'No especificada'}
- Altura: ${client.height ? `${client.height} cm` : 'No especificada'}
- Peso: ${client.weight ? `${client.weight} kg` : 'No especificado'}
- Objetivos: ${client.goals || 'No especificados'}
- Notas medicas: ${client.medicalNotes || 'Sin notas medicas'}
- Estado: ${client.isActive ? 'Activo' : 'Inactivo'}`);

        // Try to get client's progress history
        try {
          const progressHistory = await this.clientsService.getProgress(
            context.currentClientId,
            userId,
          );
          if (progressHistory && progressHistory.length > 0) {
            const progressSummary = progressHistory
              .slice(0, 5)
              .map(
                (p) =>
                  `  * ${new Date(p.recordDate).toLocaleDateString('es-ES')}: ${p.weight ? `${p.weight}kg` : ''} ${p.bodyFatPercentage ? `(${p.bodyFatPercentage}% grasa)` : ''} ${p.notes || ''}`,
              )
              .join('\n');
            parts.push(`
HISTORIAL DE PROGRESO RECIENTE:
${progressSummary}`);
          }
        } catch (e) {
          this.logger.warn(`Could not fetch progress history: ${e.message}`);
        }

        // Try to get client's routine assignments
        try {
          const routineHistory = await this.clientsService.getRoutineHistory(
            context.currentClientId,
            userId,
          );
          if (routineHistory && routineHistory.length > 0) {
            const routineSummary = routineHistory
              .slice(0, 3)
              .map(
                (r) =>
                  `  * ${r.routine?.title || 'Rutina'}: ${r.status} (${new Date(r.startDate).toLocaleDateString('es-ES')})`,
              )
              .join('\n');
            parts.push(`
RUTINAS ASIGNADAS:
${routineSummary}`);
          }
        } catch (e) {
          this.logger.warn(`Could not fetch routine history: ${e.message}`);
        }

        // Try to get client's nutrition assignments
        try {
          const nutritionHistory =
            await this.clientsService.getNutritionHistory(
              context.currentClientId,
              userId,
            );
          if (nutritionHistory && nutritionHistory.length > 0) {
            const nutritionSummary = nutritionHistory
              .slice(0, 3)
              .map(
                (n) =>
                  `  * ${n.plan?.title || 'Plan'}: ${n.status} (${new Date(n.startDate).toLocaleDateString('es-ES')})`,
              )
              .join('\n');
            parts.push(`
PLANES NUTRICIONALES ASIGNADOS:
${nutritionSummary}`);
          }
        } catch (e) {
          this.logger.warn(`Could not fetch nutrition history: ${e.message}`);
        }
      } catch (error) {
        this.logger.warn(`Could not fetch client data: ${error.message}`);
        parts.push(
          `- Cliente ID: ${context.currentClientId} (datos no disponibles)`,
        );
      }
    }

    // Fetch routine details if routineId is provided
    if (context.currentRoutineId) {
      try {
        const routine = await this.routinesService.findOne(
          context.currentRoutineId,
          userId,
        );
        const exercisesList =
          routine.exercises
            ?.map(
              (e) =>
                `  * ${e.name}: ${e.sets} series x ${e.repsScheme} ${e.weight ? `@ ${e.weight}` : ''} - ${e.muscleGroups?.join(', ') || 'General'}`,
            )
            .join('\n') || 'Sin ejercicios';

        parts.push(`
RUTINA ACTUAL:
- Nombre: ${routine.title}
- Tipo: ${routine.type || 'General'}
- Descripcion: ${routine.description || 'Sin descripcion'}
- Duracion: ${routine.durationWeeks ? `${routine.durationWeeks} semanas` : 'No especificada'}
- Tags: ${routine.tags?.join(', ') || 'Sin tags'}
- Ejercicios:
${exercisesList}`);
      } catch (error) {
        this.logger.warn(`Could not fetch routine data: ${error.message}`);
        parts.push(
          `- Rutina ID: ${context.currentRoutineId} (datos no disponibles)`,
        );
      }
    }

    // Fetch nutrition plan details if nutritionPlanId is provided
    if (context.currentNutritionPlanId) {
      try {
        const nutritionPlan = await this.nutritionService.findOne(
          context.currentNutritionPlanId,
          userId,
        );
        const mealsList =
          nutritionPlan.meals
            ?.map((m) => {
              const foods =
                m.foods
                  ?.map((f) => `${f.name} (${f.quantity}${f.unit})`)
                  .join(', ') || 'Sin alimentos';
              return `  * ${m.name} (${m.type}): ${foods}`;
            })
            .join('\n') || 'Sin comidas';

        parts.push(`
PLAN NUTRICIONAL ACTUAL:
- Nombre: ${nutritionPlan.title}
- Descripcion: ${nutritionPlan.description || 'Sin descripcion'}
- Calorias objetivo: ${nutritionPlan.targetCalories || 'No especificadas'}
- Proteinas: ${nutritionPlan.macros?.protein ? `${nutritionPlan.macros.protein}g` : 'No especificadas'}
- Carbohidratos: ${nutritionPlan.macros?.carbs ? `${nutritionPlan.macros.carbs}g` : 'No especificados'}
- Grasas: ${nutritionPlan.macros?.fats ? `${nutritionPlan.macros.fats}g` : 'No especificadas'}
- Restricciones dieteticas: ${nutritionPlan.dietaryRestrictions?.join(', ') || 'Ninguna'}
- Comidas:
${mealsList}`);
      } catch (error) {
        this.logger.warn(
          `Could not fetch nutrition plan data: ${error.message}`,
        );
        parts.push(
          `- Plan nutricional ID: ${context.currentNutritionPlanId} (datos no disponibles)`,
        );
      }
    }

    return parts.length > 1 ? parts.join('\n') : '';
  }

  private generateTitle(message: string): string {
    // Take first 50 characters of the message as title
    const cleanMessage = message.replace(/\n/g, ' ').trim();
    if (cleanMessage.length <= 50) {
      return cleanMessage;
    }
    return cleanMessage.substring(0, 47) + '...';
  }

  private getDefaultTitle(topic: ConversationTopic): string {
    const titles: Record<ConversationTopic, string> = {
      rutinas: 'Conversacion sobre rutinas',
      clientes: 'Conversacion sobre clientes',
      nutricion: 'Conversacion sobre nutricion',
      general: 'Nueva conversacion',
    };
    return titles[topic];
  }

  private toConversationResponse(
    conversation: Conversation,
  ): ConversationResponseDto {
    return {
      id: conversation.id,
      title: conversation.title,
      topic: conversation.topic,
      messages: (conversation.messages || []).map((m) =>
        this.toMessageResponse(m),
      ),
      createdAt: conversation.createdAt.toISOString(),
      updatedAt: conversation.updatedAt.toISOString(),
      isActive: conversation.isActive,
    };
  }

  private toMessageResponse(message: Message): MessageResponseDto {
    return {
      id: message.id,
      conversationId: message.conversationId,
      role: message.role,
      content: message.content,
      timestamp: message.createdAt.toISOString(),
      metadata: message.metadata,
    };
  }
}
