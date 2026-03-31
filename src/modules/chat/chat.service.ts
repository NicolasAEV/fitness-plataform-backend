import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import {
  PlanType,
  RoutineResponseSchema,
  NutritionResponseSchema,
  GeneratePlanOptions,
  ModifyPlanOptions,
} from './dto/generate-plan.dto';
import { ChatProperties } from './properties/chat-properties.properties';
import { ContextBuilder } from './utils/context-builder.util';
import { AI_CONFIG } from './constants/chat.constants';
import { ClientsService } from '@modules/clients/clients.service';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private readonly genAI: GoogleGenAI | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly clientsService: ClientsService,
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.warn('GEMINI_API_KEY not configured - AI features disabled');
    } else {
      this.genAI = new GoogleGenAI({ apiKey });
    }
  }

  async generatePlan(options: GeneratePlanOptions): Promise<object> {
    this.validateAIAvailable();

    const {
      prompt,
      planType = PlanType.ROUTINE,
      fileBuffer,
      fileMimeType,
      clientId,
      userId,
      nutritionPace,
      trainingGoal,
    } = options;

    try {
      const schema = this.getSchema(planType);
      const systemPrompt = await this.buildGeneratePrompt(
        planType,
        trainingGoal,
        nutritionPace,
        clientId,
        userId,
      );

      const contents = await this.buildContents(
        systemPrompt,
        prompt,
        fileBuffer,
        fileMimeType,
      );

      this.logger.log(`Generating ${planType} plan with Gemini...`);

      const response = await this.genAI.models.generateContent({
        model: AI_CONFIG.MODEL,
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema as any,
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error('No response received from Gemini');
      }

      this.logger.log('Plan generated successfully');
      return JSON.parse(text);
    } catch (error) {
      this.logger.error('Error generating plan:', error);
      throw new BadRequestException(
        `Failed to generate plan: ${error.message}`,
      );
    }
  }

  async modifyPlan(options: ModifyPlanOptions): Promise<object> {
    this.validateAIAvailable();

    const { currentPlan, modificationPrompt, planType, clientId, userId } =
      options;

    try {
      const schema = this.getSchema(planType);
      let systemPrompt = this.getModificationPrompt(planType);

      if (clientId && userId) {
        const clientContext = await this.fetchClientContext(clientId, userId);
        if (clientContext) {
          systemPrompt = `${systemPrompt}\n\n${clientContext}`;
        }
      }

      const planContext = ContextBuilder.buildPlanContext(
        currentPlan,
        planType,
      );
      const fullPrompt = `${systemPrompt}\n\n${planContext}\n\nMODIFICACIONES SOLICITADAS:\n${modificationPrompt}`;

      const contents = [{ role: 'user', parts: [{ text: fullPrompt }] }];

      this.logger.log(`Modifying ${planType} plan with AI...`);

      const response = await this.genAI.models.generateContent({
        model: AI_CONFIG.MODEL,
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema as any,
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error('No response received from Gemini');
      }

      this.logger.log('Plan modified successfully');
      return JSON.parse(text);
    } catch (error) {
      this.logger.error('Error modifying plan:', error);
      throw new BadRequestException(`Failed to modify plan: ${error.message}`);
    }
  }

  private validateAIAvailable(): void {
    if (!this.genAI) {
      throw new BadRequestException(
        'AI features are not configured. Please set GEMINI_API_KEY in environment variables.',
      );
    }
  }

  private getSchema(planType: PlanType): object {
    return planType === PlanType.ROUTINE
      ? RoutineResponseSchema
      : NutritionResponseSchema;
  }

  private getModificationPrompt(planType: PlanType): string {
    return planType === PlanType.ROUTINE
      ? ChatProperties.PROMPT_MODIFY_ROUTINE
      : ChatProperties.PROMPT_MODIFY_NUTRITION;
  }

  private async buildGeneratePrompt(
    planType: PlanType,
    trainingGoal?: string,
    nutritionPace?: string,
    clientId?: string,
    userId?: string,
  ): Promise<string> {
    let systemPrompt = this.getBasePrompt(planType);

    if (trainingGoal && planType === PlanType.ROUTINE) {
      systemPrompt += `\n\n${ContextBuilder.buildTrainingGoalContext(trainingGoal)}`;
    }

    if (nutritionPace && planType === PlanType.NUTRITION) {
      systemPrompt += `\n\n${ContextBuilder.buildNutritionPaceContext(nutritionPace)}`;
    }

    if (clientId && userId) {
      const clientContext = await this.fetchClientContext(clientId, userId);
      if (clientContext) {
        systemPrompt = `${systemPrompt}\n\n${clientContext}`;
      }
    }

    return systemPrompt;
  }

  private getBasePrompt(planType: PlanType): string {
    return planType === PlanType.ROUTINE
      ? ChatProperties.PROMT_GENERATE_ROUTINE_PLAN
      : ChatProperties.PROMT_GENERATE_NUTRITION_PLAN;
  }

  private async fetchClientContext(
    clientId: string,
    userId: string,
  ): Promise<string | null> {
    try {
      const client = await this.clientsService.findOne(clientId, userId);
      this.logger.log(
        `Personalizing plan for client: ${client.firstName} ${client.lastName}`,
      );
      return ContextBuilder.buildClientContext(client);
    } catch (error) {
      this.logger.warn(`Could not fetch client data: ${error.message}`);
      return null;
    }
  }

  private async buildContents(
    systemPrompt: string,
    userPrompt: string,
    fileBuffer?: Buffer,
    fileMimeType?: string,
  ): Promise<any[]> {
    const fullPrompt = `${systemPrompt}\n\nUser request: ${userPrompt}`;

    if (fileBuffer && fileMimeType) {
      const uploadedFile = await this.uploadFile(fileBuffer, fileMimeType);
      try {
        return [
          {
            role: 'user',
            parts: [
              {
                fileData: {
                  fileUri: uploadedFile.uri,
                  mimeType: uploadedFile.mimeType,
                },
              },
              { text: fullPrompt },
            ],
          },
        ];
      } finally {
        await this.deleteFile(uploadedFile.name);
      }
    }

    return [{ role: 'user', parts: [{ text: fullPrompt }] }];
  }

  private async uploadFile(
    buffer: Buffer,
    mimeType: string,
  ): Promise<{ uri: string; mimeType: string; name: string }> {
    try {
      const uint8Array = new Uint8Array(buffer);
      const blob = new Blob([uint8Array], { type: mimeType });

      const uploadResult = await this.genAI.files.upload({
        file: blob,
        config: { mimeType },
      });

      if (!uploadResult.uri) {
        throw new Error('File upload failed - no URI returned');
      }

      this.logger.log(`File uploaded: ${uploadResult.name}`);
      return {
        uri: uploadResult.uri,
        mimeType: uploadResult.mimeType || mimeType,
        name: uploadResult.name || '',
      };
    } catch (error) {
      this.logger.error('Error uploading file to Gemini:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  private async deleteFile(fileName: string): Promise<void> {
    try {
      if (fileName && this.genAI) {
        await this.genAI.files.delete({ name: fileName });
        this.logger.log(`File deleted: ${fileName}`);
      }
    } catch (error) {
      this.logger.warn(`Failed to delete file ${fileName}:`, error.message);
    }
  }
}
