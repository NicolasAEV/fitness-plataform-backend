import {
  Controller,
  Post,
  Body,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  UseGuards,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { PlanType } from './dto/generate-plan.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RoutinesService } from '../routines/routines.service';
import { NutritionService } from '../nutrition/nutrition.service';

@ApiTags('chat')
@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly routinesService: RoutinesService,
    private readonly nutritionService: NutritionService,
  ) {}

  @Post('generate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max
      },
      fileFilter: (req, file, callback) => {
        const allowedMimes = [
          'application/pdf',
          'image/png',
          'image/jpeg',
          'image/jpg',
          'image/webp',
        ];
        if (allowedMimes.includes(file.mimetype)) {
          callback(null, true);
        } else {
          callback(
            new BadRequestException(
              'Only PDF and image files (PNG, JPG, WEBP) are allowed',
            ),
            false,
          );
        }
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Generate a training or nutrition plan using AI',
    description:
      'Upload an optional file (PDF/image) along with a text prompt to generate a personalized plan using Gemini AI',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Optional PDF or image file for context',
        },
        prompt: {
          type: 'string',
          description: 'Text prompt describing the desired plan',
          example: 'Genera una rutina de hipertrofia para 4 días',
        },
        planType: {
          type: 'string',
          enum: ['routine', 'nutrition'],
          default: 'routine',
          description: 'Type of plan to generate',
        },
        clientId: {
          type: 'string',
          format: 'uuid',
          description: 'Optional client ID to personalize the plan',
        },
        nutritionPace: {
          type: 'string',
          enum: ['slow', 'moderate', 'intense'],
          description:
            'Nutrition plan pace - determines caloric deficit/surplus aggressiveness',
        },
        trainingGoal: {
          type: 'string',
          enum: ['volume', 'definition', 'maintenance', 'recomposition'],
          description: 'Training goal for routine plans',
        },
      },
      required: ['prompt'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Plan generated successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async generatePlan(
    @Req() req: any,
    @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined,
    @Body()
    body: {
      prompt: string;
      planType?: string;
      clientId?: string;
      nutritionPace?: string;
      trainingGoal?: string;
    },
  ) {
    if (!body.prompt || body.prompt.trim().length === 0) {
      throw new BadRequestException('Prompt is required');
    }

    const planType =
      body.planType === 'nutrition' ? PlanType.NUTRITION : PlanType.ROUTINE;

    const result = await this.chatService.generatePlan({
      prompt: body.prompt,
      planType,
      fileBuffer: file?.buffer,
      fileMimeType: file?.mimetype,
      clientId: body.clientId,
      userId: req.user.userId,
      nutritionPace: body.nutritionPace,
      trainingGoal: body.trainingGoal,
    });

    return {
      success: true,
      data: result,
    };
  }

  @Post('modify')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Modify an existing training or nutrition plan using AI',
    description:
      'Provide a plan ID and modification instructions to update an existing plan using Gemini AI',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        planId: {
          type: 'string',
          format: 'uuid',
          description: 'ID of the plan to modify',
        },
        planType: {
          type: 'string',
          enum: ['routine', 'nutrition'],
          description: 'Type of plan to modify',
        },
        modificationPrompt: {
          type: 'string',
          description: 'Instructions for modifying the plan',
          example: 'Aumenta las series de todos los ejercicios de pecho a 5',
        },
      },
      required: ['planId', 'planType', 'modificationPrompt'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Plan modified successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad request - invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Plan not found' })
  async modifyPlan(
    @Req() req: any,
    @Body()
    body: {
      planId: string;
      planType: string;
      modificationPrompt: string;
    },
  ) {
    if (
      !body.modificationPrompt ||
      body.modificationPrompt.trim().length === 0
    ) {
      throw new BadRequestException('Modification prompt is required');
    }

    const planType =
      body.planType === 'nutrition' ? PlanType.NUTRITION : PlanType.ROUTINE;

    // Fetch current plan
    let currentPlan: any;
    let clientId: string | undefined;

    if (planType === PlanType.ROUTINE) {
      currentPlan = await this.routinesService.findOne(
        body.planId,
        req.user.userId,
      );
      clientId = currentPlan.clientId;
    } else {
      currentPlan = await this.nutritionService.findOne(
        body.planId,
        req.user.userId,
      );
      clientId = currentPlan.clientId;
    }

    const result = await this.chatService.modifyPlan({
      currentPlan,
      modificationPrompt: body.modificationPrompt,
      planType,
      clientId,
      userId: req.user.userId,
    });

    return {
      success: true,
      data: result,
    };
  }
}
