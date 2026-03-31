import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Logger,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { ConversationService } from './conversation.service';
import {
  CreateConversationDto,
  SendMessageDto,
  ConversationResponseDto,
  ConversationListResponseDto,
  SendMessageResponseDto,
} from './dto/conversation.dto';

@ApiTags('conversation')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('conversation')
export class ConversationController {
  private readonly logger = new Logger(ConversationController.name);

  constructor(private readonly conversationService: ConversationService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new conversation' })
  @ApiResponse({
    status: 201,
    description: 'Conversation created successfully',
    type: ConversationResponseDto,
  })
  async createConversation(
    @Request() req: any,
    @Body() dto: CreateConversationDto,
  ): Promise<{ conversation: ConversationResponseDto }> {
    this.logger.log(`Creating conversation for user ${req.user.userId}`);
    return this.conversationService.createConversation(req.user.userId, dto);
  }

  @Post(':id/message')
  @ApiOperation({ summary: 'Send a message to a conversation' })
  @ApiParam({ name: 'id', description: 'Conversation ID' })
  @ApiResponse({
    status: 200,
    description: 'Message sent successfully',
    type: SendMessageResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  async sendMessage(
    @Request() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendMessageDto,
  ): Promise<SendMessageResponseDto> {
    this.logger.log(`Sending message to conversation ${id}`);
    return this.conversationService.sendMessage(req.user.userId, id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a conversation by ID' })
  @ApiParam({ name: 'id', description: 'Conversation ID' })
  @ApiResponse({
    status: 200,
    description: 'Conversation retrieved successfully',
    type: ConversationResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  async getConversation(
    @Request() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ConversationResponseDto> {
    this.logger.log(`Getting conversation ${id}`);
    return this.conversationService.getConversation(req.user.userId, id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all conversations for the user' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Conversations retrieved successfully',
    type: ConversationListResponseDto,
  })
  async getConversations(
    @Request() req: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ): Promise<ConversationListResponseDto> {
    this.logger.log(`Getting conversations for user ${req.user.userId}`);
    return this.conversationService.getConversations(
      req.user.userId,
      page,
      limit,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a conversation' })
  @ApiParam({ name: 'id', description: 'Conversation ID' })
  @ApiResponse({
    status: 200,
    description: 'Conversation deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  async deleteConversation(
    @Request() req: any,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    this.logger.log(`Deleting conversation ${id}`);
    return this.conversationService.deleteConversation(req.user.userId, id);
  }
}
