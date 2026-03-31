# Guía: Swagger y Logger en NestJS

Esta guía muestra cómo implementar **Swagger** (documentación API) y **Logger** (registro de logs) en todos los módulos del backend.

## 📚 Swagger - Documentación de API

### ✅ Ya Configurado

- **Main.ts**: Swagger está configurado y disponible en `http://localhost:3000/api/docs`
- **Auth Module**: DTOs y Controller completamente documentados

### 📝 Cómo Agregar Swagger a un Controlador

```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Request,
  Query,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';

@ApiTags('routines') // 👈 Tag para agrupar endpoints
@Controller('routines')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth') // 👈 Requiere autenticación JWT
export class RoutinesController {
  private readonly logger = new Logger(RoutinesController.name);

  constructor(private readonly routinesService: RoutinesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new routine' })
  @ApiResponse({
    status: 201,
    description: 'Routine created successfully',
    type: Routine, // 👈 Tipo de respuesta
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation failed',
  })
  create(@Body() createRoutineDto: CreateRoutineDto, @Request() req) {
    this.logger.log(`Creating routine for user: ${req.user.userId}`);
    return this.routinesService.create(createRoutineDto, req.user.userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all routines' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Routines retrieved successfully',
  })
  findAll(@Request() req, @Query() paginationDto: PaginationDto) {
    this.logger.log(`Fetching routines for user: ${req.user.userId}`);
    return this.routinesService.findAll(
      req.user.userId,
      paginationDto.page,
      paginationDto.limit,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get routine by ID' })
  @ApiParam({ name: 'id', description: 'Routine ID' })
  @ApiResponse({ status: 200, description: 'Routine found' })
  @ApiResponse({ status: 404, description: 'Routine not found' })
  findOne(@Param('id') id: string, @Request() req) {
    this.logger.log(`Fetching routine ${id} for user: ${req.user.userId}`);
    return this.routinesService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a routine' })
  @ApiParam({ name: 'id', description: 'Routine ID' })
  @ApiResponse({ status: 200, description: 'Routine updated successfully' })
  @ApiResponse({ status: 404, description: 'Routine not found' })
  update(
    @Param('id') id: string,
    @Body() updateRoutineDto: UpdateRoutineDto,
    @Request() req,
  ) {
    this.logger.log(`Updating routine ${id} for user: ${req.user.userId}`);
    return this.routinesService.update(id, updateRoutineDto, req.user.userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a routine' })
  @ApiParam({ name: 'id', description: 'Routine ID' })
  @ApiResponse({ status: 200, description: 'Routine deleted successfully' })
  @ApiResponse({ status: 404, description: 'Routine not found' })
  remove(@Param('id') id: string, @Request() req) {
    this.logger.log(`Deleting routine ${id} for user: ${req.user.userId}`);
    return this.routinesService.remove(id, req.user.userId);
  }
}
```

### 📝 Cómo Agregar Swagger a un DTO

```typescript
import { IsString, IsNotEmpty, IsArray, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateExerciseDto {
  @ApiProperty({
    example: 'Bench Press',
    description: 'Exercise name',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 4,
    description: 'Number of sets',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  sets: number;

  @ApiProperty({
    example: '8-12',
    description: 'Reps scheme (e.g., "8-12", "AMRAP", "20")',
  })
  @IsString()
  @IsNotEmpty()
  repsScheme: string;

  @ApiPropertyOptional({
    example: 90,
    description: 'Rest time in seconds between sets',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  restSeconds?: number;

  @ApiPropertyOptional({
    example: ['Chest', 'Triceps'],
    description: 'Target muscle groups',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  muscleGroups?: string[];
}

export class CreateRoutineDto {
  @ApiProperty({
    example: 'Upper Body Strength',
    description: 'Routine title',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({
    example: 'Focus on compound movements for upper body',
    description: 'Routine description',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'List of exercises in the routine',
    type: [CreateExerciseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateExerciseDto)
  exercises: CreateExerciseDto[];
}
```

## 📊 Logger - Sistema de Logs

### ✅ Ya Implementado

- **AuthController**: Logger en todos los endpoints
- **AuthService**: Logger en register, login y validación
- **UserRepository**: Logger en operaciones de base de datos

### 📝 Cómo Agregar Logger a un Servicio

```typescript
import { Injectable, NotFoundException, Logger } from '@nestjs/common';

@Injectable()
export class RoutinesService {
  private readonly logger = new Logger(RoutinesService.name); // 👈 Inicializar Logger

  constructor(
    private readonly routineRepository: RoutineRepository,
    private readonly exerciseRepository: ExerciseRepository,
  ) {}

  async create(createRoutineDto: CreateRoutineDto, userId: string) {
    // 👇 Log de inicio de operación
    this.logger.log(`Creating routine: ${createRoutineDto.title} for user: ${userId}`);

    const { exercises, ...routineData } = createRoutineDto;

    try {
      const savedRoutine = await this.routineRepository.create({
        ...routineData,
        createdById: userId,
      });

      if (exercises && exercises.length > 0) {
        this.logger.debug(`Adding ${exercises.length} exercises to routine ${savedRoutine.id}`);
        const exercisesData = exercises.map((exerciseDto, index) => ({
          ...exerciseDto,
          routineId: savedRoutine.id,
          orderIndex: exerciseDto.orderIndex ?? index,
        }));

        await this.exerciseRepository.createMany(exercisesData);
      }

      // 👇 Log de éxito
      this.logger.log(`Routine created successfully with ID: ${savedRoutine.id}`);
      return this.findOne(savedRoutine.id, userId);
    } catch (error) {
      // 👇 Log de error
      this.logger.error(`Failed to create routine: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findOne(id: string, userId: string) {
    this.logger.debug(`Finding routine ${id} for user ${userId}`);

    const routine = await this.routineRepository.findByIdAndCoach(id, userId, [
      'exercises',
    ]);

    if (!routine) {
      // 👇 Log de advertencia
      this.logger.warn(`Routine ${id} not found for user ${userId}`);
      throw new NotFoundException(`Routine with ID ${id} not found`);
    }

    return routine;
  }

  async remove(id: string, userId: string) {
    this.logger.log(`Deleting routine ${id} for user ${userId}`);

    const routine = await this.findOne(id, userId);
    await this.routineRepository.remove(routine);

    this.logger.log(`Routine ${id} deleted successfully`);
  }
}
```

### 📝 Cómo Agregar Logger a un Repository

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class RoutineRepository {
  private readonly logger = new Logger(RoutineRepository.name); // 👈 Inicializar Logger

  constructor(
    @InjectRepository(Routine)
    private readonly repository: Repository<Routine>,
  ) {}

  async create(routineData: Partial<Routine>): Promise<Routine> {
    this.logger.debug(`Creating routine: ${routineData.title}`);
    const routine = this.repository.create(routineData);
    const savedRoutine = await this.repository.save(routine);
    this.logger.debug(`Routine created with ID: ${savedRoutine.id}`);
    return savedRoutine;
  }

  async findByIdAndCoach(
    id: string,
    coachId: string,
    relations: string[] = [],
  ): Promise<Routine | null> {
    this.logger.debug(`Finding routine ${id} for coach ${coachId}`);
    return this.repository.findOne({
      where: { id, createdById: coachId },
      relations,
    });
  }

  async findAll(
    coachId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<[Routine[], number]> {
    this.logger.debug(
      `Finding all routines for coach ${coachId} (page: ${page}, limit: ${limit})`,
    );

    const result = await this.repository.findAndCount({
      where: { createdById: coachId, isArchived: false },
      relations: ['exercises'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    this.logger.debug(`Found ${result[1]} total routines for coach ${coachId}`);
    return result;
  }

  async remove(routine: Routine): Promise<void> {
    this.logger.debug(`Removing routine: ${routine.id}`);
    await this.repository.remove(routine);
    this.logger.debug(`Routine ${routine.id} removed successfully`);
  }
}
```

## 🎯 Niveles de Log

NestJS Logger soporta los siguientes niveles:

| Método | Uso | Ejemplo |
|--------|-----|---------|
| `log()` | Información general | `this.logger.log('User logged in successfully')` |
| `error()` | Errores críticos | `this.logger.error('Failed to connect to database', error.stack)` |
| `warn()` | Advertencias | `this.logger.warn('Invalid credentials attempt')` |
| `debug()` | Información de debugging | `this.logger.debug('Query executed: SELECT * FROM users')` |
| `verbose()` | Información muy detallada | `this.logger.verbose('Request headers: ...')` |

## 🔧 Configuración de Niveles de Log

En tu archivo `.env` puedes configurar:

```env
LOG_LEVEL=log,error,warn,debug,verbose
```

Para producción, usa solo:
```env
LOG_LEVEL=log,error,warn
```

## ✅ Checklist de Implementación

### Para cada Controlador:
- [ ] Importar `Logger` de `@nestjs/common`
- [ ] Inicializar: `private readonly logger = new Logger(ControllerName.name)`
- [ ] Agregar decoradores `@ApiTags`, `@ApiOperation`, `@ApiResponse`
- [ ] Agregar `@ApiBearerAuth` si requiere autenticación
- [ ] Loggear cada request importante

### Para cada Servicio:
- [ ] Importar `Logger` de `@nestjs/common`
- [ ] Inicializar: `private readonly logger = new Logger(ServiceName.name)`
- [ ] Loggear inicio de operaciones importantes
- [ ] Loggear éxitos con `.log()`
- [ ] Loggear errores con `.error()` y advertencias con `.warn()`

### Para cada Repository:
- [ ] Importar `Logger` de `@nestjs/common`
- [ ] Inicializar: `private readonly logger = new Logger(RepositoryName.name)`
- [ ] Loggear queries importantes con `.debug()`
- [ ] Loggear resultados con `.debug()`

### Para cada DTO:
- [ ] Importar `ApiProperty` o `ApiPropertyOptional` de `@nestjs/swagger`
- [ ] Agregar decoradores con `example` y `description`
- [ ] Especificar `type`, `minimum`, `maximum`, `enum` cuando aplique

## 🚀 Resultado Final

Una vez implementado todo:

1. **Swagger UI disponible en**: `http://localhost:3000/api/docs`
   - Documentación interactiva
   - Prueba de endpoints
   - Esquemas de DTOs
   - Autenticación JWT

2. **Logs estructurados**:
   ```
   [Nest] 12345  - 2025-01-27 10:30:45     LOG [RoutinesController] Creating routine for user: abc-123
   [Nest] 12345  - 2025-01-27 10:30:45     LOG [RoutinesService] Creating routine: Upper Body for user: abc-123
   [Nest] 12345  - 2025-01-27 10:30:45   DEBUG [RoutineRepository] Creating routine: Upper Body
   [Nest] 12345  - 2025-01-27 10:30:45   DEBUG [RoutineRepository] Routine created with ID: xyz-789
   [Nest] 12345  - 2025-01-27 10:30:45     LOG [RoutinesService] Routine created successfully with ID: xyz-789
   ```

## 📚 Referencias

- [NestJS Logger Documentation](https://docs.nestjs.com/techniques/logger)
- [NestJS Swagger Documentation](https://docs.nestjs.com/openapi/introduction)
- [Swagger/OpenAPI Specification](https://swagger.io/specification/)
