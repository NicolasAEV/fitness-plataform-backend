import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { CreateProgressDto } from './dto/create-progress.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { PaginationDto } from '@common/dto/pagination.dto';

@Controller('clients')
@UseGuards(JwtAuthGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  create(@Body() createClientDto: CreateClientDto, @Request() req) {
    return this.clientsService.create(createClientDto, req.user.userId);
  }

  @Get('growth-stats')
  getGrowthStats(@Request() req) {
    return this.clientsService.getGrowthStats(req.user.userId);
  }

  @Get()
  findAll(
    @Request() req,
    @Query() paginationDto: PaginationDto,
    @Query('isActive') isActive?: boolean,
  ) {
    return this.clientsService.findAll(
      req.user.userId,
      paginationDto.page,
      paginationDto.limit,
      isActive,
    );
  }

  @Post('progress')
  addProgress(@Body() createProgressDto: CreateProgressDto, @Request() req) {
    return this.clientsService.addProgress(createProgressDto, req.user.userId);
  }

  @Patch('progress/:progressId')
  updateProgress(
    @Param('progressId') progressId: string,
    @Body() updateData: Partial<CreateProgressDto>,
    @Request() req,
  ) {
    return this.clientsService.updateProgress(
      progressId,
      updateData,
      req.user.userId,
    );
  }

  @Delete('progress/:progressId')
  deleteProgress(@Param('progressId') progressId: string, @Request() req) {
    return this.clientsService.deleteProgress(progressId, req.user.userId);
  }

  @Get(':id/routines/history')
  getRoutineHistory(@Param('id') id: string, @Request() req) {
    return this.clientsService.getRoutineHistory(id, req.user.userId);
  }

  @Get(':id/nutrition/history')
  getNutritionHistory(@Param('id') id: string, @Request() req) {
    return this.clientsService.getNutritionHistory(id, req.user.userId);
  }

  @Get(':id/progress')
  getProgress(@Param('id') id: string, @Request() req) {
    return this.clientsService.getProgress(id, req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.clientsService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateClientDto: UpdateClientDto,
    @Request() req,
  ) {
    return this.clientsService.update(id, updateClientDto, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.clientsService.remove(id, req.user.userId);
  }

  @Patch(':id/deactivate')
  deactivate(@Param('id') id: string, @Request() req) {
    return this.clientsService.deactivate(id, req.user.userId);
  }

  @Patch(':id/activate')
  activate(@Param('id') id: string, @Request() req) {
    return this.clientsService.activate(id, req.user.userId);
  }

  // ==================== CHAT (Read-only endpoints for initial load) ====================
  
  @Get('chat/unread')
  getClientsWithUnreadMessages(@Request() req) {
    return this.clientsService.getClientsWithUnreadMessages(req.user.userId);
  }

  @Get(':id/chat/messages')
  getChatMessages(
    @Param('id') id: string,
    @Query('limit') limit?: number,
    @Request() req?,
  ) {
    return this.clientsService.getClientChatMessages(
      id,
      req.user.userId,
      limit ? Number(limit) : undefined,
    );
  }
}
