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
import { NutritionService } from './nutrition.service';
import { CreateNutritionPlanDto } from './dto/create-nutrition-plan.dto';
import { UpdateNutritionPlanDto } from './dto/update-nutrition-plan.dto';
import { AssignNutritionPlanDto } from './dto/assign-nutrition-plan.dto';
import { NutritionQueryDto } from './dto/nutrition-query.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';

@Controller('nutrition')
@UseGuards(JwtAuthGuard)
export class NutritionController {
  constructor(private readonly nutritionService: NutritionService) {}

  @Post()
  create(@Body() createPlanDto: CreateNutritionPlanDto, @Request() req) {
    return this.nutritionService.create(createPlanDto, req.user.userId);
  }

  @Get()
  findAll(@Request() req, @Query() queryDto: NutritionQueryDto) {
    return this.nutritionService.findAll(
      req.user.userId,
      queryDto.page,
      queryDto.limit,
      queryDto.archiveFilter,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.nutritionService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePlanDto: UpdateNutritionPlanDto,
    @Request() req,
  ) {
    return this.nutritionService.update(id, updatePlanDto, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.nutritionService.remove(id, req.user.userId);
  }

  @Patch(':id/archive')
  archive(@Param('id') id: string, @Request() req) {
    return this.nutritionService.archive(id, req.user.userId);
  }

  @Patch(':id/unarchive')
  unarchive(@Param('id') id: string, @Request() req) {
    return this.nutritionService.unarchive(id, req.user.userId);
  }

  @Post('assign')
  assignToClient(
    @Body() assignPlanDto: AssignNutritionPlanDto,
    @Request() req,
  ) {
    return this.nutritionService.assignToClient(assignPlanDto, req.user.userId);
  }

  @Get('client/:clientId/assignments')
  getClientAssignments(@Param('clientId') clientId: string) {
    return this.nutritionService.getClientAssignments(clientId);
  }

  @Patch('assignments/:assignmentId')
  updateAssignment(
    @Param('assignmentId') assignmentId: string,
    @Body() updateData: Partial<AssignNutritionPlanDto>,
    @Request() req,
  ) {
    return this.nutritionService.updateAssignment(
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
    return this.nutritionService.removeAssignment(
      assignmentId,
      req.user.userId,
    );
  }
}
