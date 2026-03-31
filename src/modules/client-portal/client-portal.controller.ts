import {
  Controller,
  Get,
  Post,
  Body,
  Request,
  UseGuards,
  Query,
  Logger,
  Param,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole } from '@modules/auth/entities/user.entity';
import { ClientPortalService } from './client-portal.service';
import { ClientLoginDto } from './dto/client-login.dto';
import { ForceChangePasswordDto } from './dto/force-change-password.dto';
import { ClientChangePasswordDto } from './dto/client-change-password.dto';
import { AddClientProgressDto } from './dto/add-client-progress.dto';
import { SelectCoachDto } from './dto/select-coach.dto';

@ApiTags('client-portal')
@Controller('client-portal')
export class ClientPortalController {
  private readonly logger = new Logger(ClientPortalController.name);

  constructor(private readonly clientPortalService: ClientPortalService) {}

  // ==================== AUTH ====================

  @Post('auth/login')
  @ApiOperation({ summary: 'Login de cliente' })
  @ApiResponse({ status: 200, description: 'Login exitoso' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  async login(@Body() loginDto: ClientLoginDto) {
    this.logger.log(`Client login attempt: ${loginDto.email}`);
    return this.clientPortalService.login(loginDto);
  }

  // REGISTRO DESHABILITADO - Los clientes son creados por el entrenador
  // @Post('auth/register')
  // @ApiOperation({ summary: 'Registro de cliente' })
  // @ApiResponse({ status: 201, description: 'Registro exitoso' })
  // @ApiResponse({ status: 400, description: 'Datos inválidos' })
  // @ApiResponse({ status: 409, description: 'Email ya registrado' })
  // async register(@Body() registerDto: ClientRegisterDto) {
  //   this.logger.log(`Client registration attempt: ${registerDto.email}`);
  //   return this.clientPortalService.register(registerDto);
  // }

  // @Get('coaches')
  // @ApiOperation({ summary: 'Listar coaches disponibles' })
  // @ApiResponse({ status: 200, description: 'Lista de coaches' })
  // async getAvailableCoaches() {
  //   return this.clientPortalService.getAvailableCoaches();
  // }

  @Post('auth/force-change-password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Cambio obligatorio de contraseña temporal' })
  @ApiResponse({ status: 200, description: 'Contraseña actualizada' })
  @ApiResponse({ status: 400, description: 'Las contraseñas no coinciden' })
  async forceChangePassword(
    @Body() dto: ForceChangePasswordDto,
    @Request() req,
  ) {
    this.logger.log(`Force password change for client: ${req.user.clientId}`);
    return this.clientPortalService.forceChangePassword(req.user.clientId, dto);
  }

  @Post('auth/change-password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Cambiar contraseña' })
  @ApiResponse({ status: 200, description: 'Contraseña actualizada' })
  @ApiResponse({ status: 401, description: 'Contraseña actual incorrecta' })
  async changePassword(@Body() dto: ClientChangePasswordDto, @Request() req) {
    this.logger.log(`Password change for client: ${req.user.clientId}`);
    return this.clientPortalService.changePassword(req.user.clientId, dto);
  }

  // ==================== PROFILE ====================

  @Get('profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener perfil del cliente' })
  @ApiResponse({ status: 200, description: 'Perfil del cliente' })
  async getProfile(@Request() req) {
    return this.clientPortalService.getProfile(req.user.clientId);
  }

  // ==================== DASHBOARD ====================

  @Get('dashboard')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener datos del dashboard' })
  @ApiResponse({ status: 200, description: 'Datos del dashboard' })
  async getDashboard(@Request() req) {
    return this.clientPortalService.getDashboard(req.user.clientId);
  }

  // ==================== ROUTINES ====================

  @Get('routine/active')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener rutina activa' })
  @ApiResponse({ status: 200, description: 'Rutina activa del cliente' })
  async getActiveRoutine(@Request() req) {
    return this.clientPortalService.getActiveRoutine(req.user.clientId);
  }

  @Get('routine/active-all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener todas las rutinas activas' })
  @ApiResponse({
    status: 200,
    description: 'Todas las rutinas activas del cliente',
  })
  async getActiveRoutines(@Request() req) {
    return this.clientPortalService.getActiveRoutines(req.user.clientId);
  }

  @Get('routine/history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener historial de rutinas' })
  @ApiResponse({ status: 200, description: 'Historial de rutinas' })
  async getRoutineHistory(@Request() req) {
    return this.clientPortalService.getRoutineHistory(req.user.clientId);
  }

  @Post('routine/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Marcar rutina como completada' })
  @ApiResponse({ status: 201, description: 'Rutina completada' })
  async completeRoutine(@Body() dto: any, @Request() req) {
    return this.clientPortalService.completeRoutine(req.user.clientId, dto);
  }

  @Get('routine/weekly-progress/:assignmentId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener progreso semanal de rutina' })
  @ApiResponse({ status: 200, description: 'Progreso semanal' })
  async getWeeklyProgress(@Request() req, @Param('assignmentId') assignmentId: string) {
    return this.clientPortalService.getWeeklyProgress(req.user.clientId, assignmentId);
  }

  // ==================== NUTRITION ====================

  @Get('nutrition/active')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener plan nutricional activo' })
  @ApiResponse({ status: 200, description: 'Plan nutricional activo' })
  async getActiveNutritionPlan(@Request() req) {
    return this.clientPortalService.getActiveNutritionPlan(req.user.clientId);
  }

  @Get('nutrition/history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener historial de planes nutricionales' })
  @ApiResponse({ status: 200, description: 'Historial de planes' })
  async getNutritionHistory(@Request() req) {
    return this.clientPortalService.getNutritionHistory(req.user.clientId);
  }

  // ==================== PROGRESS ====================

  @Post('progress')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Agregar registro de progreso' })
  @ApiResponse({ status: 201, description: 'Progreso registrado' })
  async addProgress(@Body() dto: AddClientProgressDto, @Request() req) {
    this.logger.log(`Adding progress for client: ${req.user.clientId}`);
    return this.clientPortalService.addProgress(req.user.clientId, dto);
  }

  @Get('progress')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener historial de progreso' })
  @ApiResponse({ status: 200, description: 'Historial de progreso' })
  async getProgressHistory(@Request() req, @Query('limit') limit?: number) {
    return this.clientPortalService.getProgressHistory(
      req.user.clientId,
      limit || 30,
    );
  }

  // ==================== COACH ====================

  @Get('coach')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener información del coach' })
  @ApiResponse({ status: 200, description: 'Información del coach' })
  async getCoachInfo(@Request() req) {
    return this.clientPortalService.getCoachInfo(req.user.clientId);
  }

  @Post('coach/select')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Seleccionar un coach' })
  @ApiResponse({ status: 200, description: 'Coach asignado correctamente' })
  @ApiResponse({ status: 404, description: 'Coach no encontrado' })
  async selectCoach(@Body() dto: SelectCoachDto, @Request() req) {
    this.logger.log(
      `Client ${req.user.clientId} selecting coach ${dto.coachId}`,
    );
    return this.clientPortalService.selectCoach(req.user.clientId, dto);
  }

  // ==================== QUOTES ====================

  @Get('quotes/random')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Obtener frase motivacional aleatoria' })
  @ApiResponse({ status: 200, description: 'Frase motivacional' })
  async getRandomQuote() {
    return this.clientPortalService.getRandomQuote();
  }

  // ==================== CHAT (Read-only endpoints for initial load) ====================

  @Get('chat/messages')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get chat messages with coach' })
  @ApiResponse({ status: 200, description: 'Messages returned successfully' })
  async getMessages(@Request() req, @Query('limit') limit?: number) {
    const clientId = req.user.userId;
    this.logger.log(`Getting messages for client: ${clientId}`);
    return this.clientPortalService.getMessages(
      clientId,
      limit ? Number(limit) : undefined,
    );
  }
}
