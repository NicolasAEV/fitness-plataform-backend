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
import { RoutinesService } from './routines.service';
import { CreateRoutineDto } from './dto/create-routine.dto';
import { UpdateRoutineDto } from './dto/update-routine.dto';
import { AssignRoutineDto } from './dto/assign-routine.dto';
import { RoutineQueryDto } from './dto/routine-query.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';

@Controller('routines')
@UseGuards(JwtAuthGuard)
export class RoutinesController {
  constructor(private readonly routinesService: RoutinesService) {}

  @Post()
  create(@Body() createRoutineDto: CreateRoutineDto, @Request() req) {
    return this.routinesService.create(createRoutineDto, req.user.userId);
  }

  @Get()
  findAll(@Request() req, @Query() queryDto: RoutineQueryDto) {
    return this.routinesService.findAll(
      req.user.userId,
      queryDto.page,
      queryDto.limit,
      queryDto.archiveFilter,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.routinesService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateRoutineDto: UpdateRoutineDto,
    @Request() req,
  ) {
    return this.routinesService.update(id, updateRoutineDto, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.routinesService.remove(id, req.user.userId);
  }

  @Patch(':id/archive')
  archive(@Param('id') id: string, @Request() req) {
    return this.routinesService.archive(id, req.user.userId);
  }

  @Patch(':id/unarchive')
  unarchive(@Param('id') id: string, @Request() req) {
    return this.routinesService.unarchive(id, req.user.userId);
  }

  @Post('assign')
  assignToClient(@Body() assignRoutineDto: AssignRoutineDto, @Request() req) {
    return this.routinesService.assignToClient(
      assignRoutineDto,
      req.user.userId,
    );
  }

  @Get('client/:clientId/assignments')
  getClientAssignments(@Param('clientId') clientId: string, @Request() req) {
    return this.routinesService.getClientAssignments(clientId, req.user.userId);
  }

  @Patch('assignments/:assignmentId')
  updateAssignment(
    @Param('assignmentId') assignmentId: string,
    @Body() updateData: Partial<AssignRoutineDto>,
    @Request() req,
  ) {
    return this.routinesService.updateAssignment(
      assignmentId,
      updateData,
      req.user.userId,
    );
  }

  @Delete('assignments/:assignmentId')
  removeAssignment(
    @Param('assignmentId') assignmentId: string,
    @Request() req,
  ) {
    return this.routinesService.removeAssignment(assignmentId, req.user.userId);
  }
}
