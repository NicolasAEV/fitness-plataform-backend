# Guía para Code Contributors - Coach Platform Backend

Esta guía está diseñada para mantener la calidad, seguridad y arquitectura del proyecto Coach Platform.

## 🎯 Información del Proyecto

**Nombre:** Coach Platform Backend
**Tipo:** API RESTful para plataforma de gestión de coaches
**Framework:** NestJS 10.x
**Propósito:** Backend para gestión de rutinas de ejercicio, clientes y planes nutricionales

## 🛠️ Stack Tecnológico

- **Framework:** NestJS 10.x (Node.js/Express)
- **Lenguaje:** TypeScript 5.x **(Obligatorio)**
- **Base de Datos:** PostgreSQL 15.x
- **ORM:** TypeORM 0.3.x
- **Autenticación:** JWT + Passport Strategies (`@nestjs/passport`)
- **Validación:** `class-validator` / `class-transformer`
- **Logger:** Logger nativo de NestJS
- **Documentación API:** Swagger (`@nestjs/swagger`)
- **Librerías principales:**
  - bcrypt (hash de contraseñas)
  - RxJS (manejo de Observables)

## 📐 Arquitectura del Proyecto

### Estructura Principal

```
src/
├── common/              # Elementos reutilizables
│   ├── dto/            # DTOs genéricos (Pagination)
│   ├── entities/       # Entidades base (BaseEntity)
│   └── decorators/     # Decoradores personalizados
├── config/             # Configuración de BD y entorno
├── modules/            # Módulos de Features
│   ├── auth/          # Autenticación y usuarios
│   ├── routines/      # Gestión de rutinas
│   ├── clients/       # Gestión de clientes
│   └── nutrition/     # Planes nutricionales
├── app.module.ts      # Módulo raíz
└── main.ts            # Punto de entrada
```

### 🔑 Arquitectura en 3 Capas (OBLIGATORIO)

**IMPORTANTE:** Cada módulo debe seguir esta arquitectura:

```
Controller → Service → Repository → Database
```

#### Estructura de un Módulo

```
feature/
├── feature.module.ts           # Configuración del módulo
├── feature.controller.ts       # 1️⃣ Controller (HTTP, Swagger, Logger)
├── feature.service.ts          # 2️⃣ Service (Lógica de negocio, Logger)
├── repositories/               # 3️⃣ Repository (Queries, Logger)
│   └── feature.repository.ts
├── entities/                   # 4️⃣ Entities (Modelo de BD)
│   └── feature.entity.ts
└── dto/                        # 5️⃣ DTOs (Validación)
    ├── create-feature.dto.ts
    └── update-feature.dto.ts
```

### Responsabilidades por Capa

#### 1. Controller (HTTP Layer)
✅ **DEBE:**
- Manejar requests y responses HTTP
- Validar DTOs con decoradores
- Usar decoradores Swagger (`@ApiTags`, `@ApiOperation`)
- Implementar Logger: `private readonly logger = new Logger(ControllerName.name)`
- Delegar lógica al Service

❌ **NO DEBE:**
- Contener lógica de negocio
- Acceder a repositories directamente
- Hacer queries a la BD

**Ejemplo:**
```typescript
import { Controller, Post, Body, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('routines')
@Controller('routines')
export class RoutinesController {
  private readonly logger = new Logger(RoutinesController.name);

  constructor(private readonly routinesService: RoutinesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new routine' })
  @ApiResponse({ status: 201, description: 'Routine created' })
  create(@Body() createDto: CreateRoutineDto, @Request() req) {
    this.logger.log(`Creating routine for user: ${req.user.userId}`);
    return this.routinesService.create(createDto, req.user.userId);
  }
}
```

#### 2. Service (Business Logic Layer)
✅ **DEBE:**
- Implementar toda la lógica de negocio
- Usar repositories para acceso a datos
- Implementar Logger: `private readonly logger = new Logger(ServiceName.name)`
- Lanzar excepciones de negocio (`NotFoundException`, `ConflictException`)
- Manejar transacciones si es necesario

❌ **NO DEBE:**
- Usar TypeORM Repository directamente (usar capa Repository)
- Contener lógica HTTP

**Ejemplo:**
```typescript
import { Injectable, NotFoundException, Logger } from '@nestjs/common';

@Injectable()
export class RoutinesService {
  private readonly logger = new Logger(RoutinesService.name);

  constructor(
    private readonly routineRepository: RoutineRepository,
    private readonly exerciseRepository: ExerciseRepository,
  ) {}

  async create(createDto: CreateRoutineDto, userId: string) {
    this.logger.log(`Creating routine: ${createDto.title} for user: ${userId}`);

    const routine = await this.routineRepository.create({
      ...createDto,
      createdById: userId,
    });

    this.logger.log(`Routine created successfully with ID: ${routine.id}`);
    return routine;
  }
}
```

#### 3. Repository (Data Access Layer)
✅ **DEBE:**
- Encapsular TODAS las queries a la BD
- Usar TypeORM Repository internamente
- Implementar Logger con nivel `debug`: `private readonly logger = new Logger(RepositoryName.name)`
- Métodos descriptivos (`findByEmail`, `findByIdAndCoach`)

❌ **NO DEBE:**
- Contener lógica de negocio
- Lanzar excepciones de negocio (solo errores de BD)

**Ejemplo:**
```typescript
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class RoutineRepository {
  private readonly logger = new Logger(RoutineRepository.name);

  constructor(
    @InjectRepository(Routine)
    private readonly repository: Repository<Routine>,
  ) {}

  async findByIdAndCoach(id: string, coachId: string): Promise<Routine | null> {
    this.logger.debug(`Finding routine ${id} for coach ${coachId}`);
    return this.repository.findOne({
      where: { id, createdById: coachId },
      relations: ['exercises'],
    });
  }
}
```

---

## 🧰 Código Reutilizable: Utils, Helpers y Properties

### ¿Cuándo crear código reutilizable?

**Regla de Oro:** Si el mismo código se repite en **2 o más lugares**, debe extraerse a una utilidad reutilizable.

### 1. 📁 Utils (src/common/utils/)

**Funciones genéricas** que NO dependen del dominio del negocio.

**✅ Cuándo crear Utils:**
- Manipulación de strings, fechas, números
- Formateo de datos
- Validaciones genéricas
- Conversiones de tipos
- Funciones matemáticas

**Ubicación:** `src/common/utils/`

**Ejemplos:**

```typescript
// src/common/utils/date.utils.ts
export class DateUtils {
  /**
   * Calcular edad a partir de fecha de nacimiento
   */
  static calculateAge(birthDate: Date | string): number {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    return age;
  }

  /**
   * Formatear fecha a string legible
   */
  static formatDate(date: Date, format: 'short' | 'long' = 'short'): string {
    if (format === 'short') {
      return date.toLocaleDateString('es-ES');
    }
    return date.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  /**
   * Verificar si una fecha es válida
   */
  static isValidDate(date: any): boolean {
    return date instanceof Date && !isNaN(date.getTime());
  }
}
```

```typescript
// src/common/utils/string.utils.ts
export class StringUtils {
  /**
   * Convertir a slug URL-friendly
   */
  static toSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Capitalizar primera letra
   */
  static capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  /**
   * Generar nombre completo
   */
  static getFullName(firstName: string, lastName: string): string {
    return `${firstName} ${lastName}`.trim();
  }

  /**
   * Truncar texto con ellipsis
   */
  static truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }
}
```

```typescript
// src/common/utils/number.utils.ts
export class NumberUtils {
  /**
   * Calcular porcentaje de cambio
   */
  static calculatePercentageChange(oldValue: number, newValue: number): number {
    if (oldValue === 0) return newValue > 0 ? 100 : 0;
    return ((newValue - oldValue) / oldValue) * 100;
  }

  /**
   * Redondear a N decimales
   */
  static roundToDecimals(value: number, decimals: number = 2): number {
    return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
  }

  /**
   * Formatear número como moneda
   */
  static formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  }
}
```

**Uso en Services:**
```typescript
import { DateUtils } from '@common/utils/date.utils';
import { StringUtils } from '@common/utils/string.utils';

@Injectable()
export class ClientsService {
  async create(dto: CreateClientDto) {
    // ✅ Usar utils reutilizables
    const age = DateUtils.calculateAge(dto.dateOfBirth);
    const fullName = StringUtils.getFullName(dto.firstName, dto.lastName);
    
    if (age < 18) {
      throw new BadRequestException('Cliente debe ser mayor de edad');
    }

    // ... resto del código
  }
}
```

---

### 2. 🔧 Helpers (src/common/helpers/)

**Funciones específicas del dominio** que ayudan con tareas comunes del negocio.

**✅ Cuándo crear Helpers:**
- Lógica de negocio reutilizable
- Cálculos específicos del fitness/nutrición
- Generación de datos complejos
- Transformaciones específicas del dominio

**Ubicación:** `src/common/helpers/` o `src/modules/[module]/helpers/`

**Ejemplos:**

```typescript
// src/common/helpers/password.helper.ts
import * as crypto from 'node:crypto';
import * as bcrypt from 'bcrypt';

export class PasswordHelper {
  private static readonly SALT_ROUNDS = 10;

  /**
   * Generar contraseña temporal aleatoria
   */
  static generateTemporaryPassword(length: number = 8): string {
    const bytes = Math.ceil(length / 2);
    return crypto.randomBytes(bytes).toString('hex').toUpperCase().slice(0, length);
  }

  /**
   * Hash de contraseña
   */
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Comparar contraseña
   */
  static async comparePasswords(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }

  /**
   * Validar fortaleza de contraseña
   */
  static validatePasswordStrength(password: string): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Debe tener al menos 8 caracteres');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Debe contener al menos una mayúscula');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Debe contener al menos una minúscula');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Debe contener al menos un número');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
```

```typescript
// src/modules/nutrition/helpers/nutrition.helper.ts
export class NutritionHelper {
  /**
   * Calcular calorías totales de macros
   */
  static calculateCalories(
    proteins: number,
    carbs: number,
    fats: number,
  ): number {
    return proteins * 4 + carbs * 4 + fats * 9;
  }

  /**
   * Calcular distribución de macros en porcentaje
   */
  static calculateMacroPercentages(
    proteins: number,
    carbs: number,
    fats: number,
  ): { proteins: number; carbs: number; fats: number } {
    const totalCalories = this.calculateCalories(proteins, carbs, fats);
    
    return {
      proteins: (proteins * 4 / totalCalories) * 100,
      carbs: (carbs * 4 / totalCalories) * 100,
      fats: (fats * 9 / totalCalories) * 100,
    };
  }

  /**
   * Calcular macros necesarios según objetivo
   */
  static calculateMacrosForGoal(
    weight: number,
    goal: 'bulk' | 'cut' | 'maintain',
  ): { proteins: number; carbs: number; fats: number } {
    const proteinsPerKg = 2.0; // 2g por kg de peso
    const proteins = weight * proteinsPerKg;

    let caloriesPerKg: number;
    switch (goal) {
      case 'bulk':
        caloriesPerKg = 40;
        break;
      case 'cut':
        caloriesPerKg = 30;
        break;
      default:
        caloriesPerKg = 35;
    }

    const totalCalories = weight * caloriesPerKg;
    const proteinCalories = proteins * 4;
    const fatCalories = totalCalories * 0.25; // 25% de calorías de grasas
    const carbCalories = totalCalories - proteinCalories - fatCalories;

    return {
      proteins,
      fats: fatCalories / 9,
      carbs: carbCalories / 4,
    };
  }
}
```

```typescript
// src/modules/routines/helpers/workout.helper.ts
export class WorkoutHelper {
  /**
   * Calcular volumen total de entrenamiento
   */
  static calculateVolume(sets: number, reps: number, weight: number): number {
    return sets * reps * weight;
  }

  /**
   * Estimar 1RM (One Rep Max)
   */
  static estimate1RM(weight: number, reps: number): number {
    // Fórmula de Epley
    return weight * (1 + reps / 30);
  }

  /**
   * Calcular tiempo total de entrenamiento
   */
  static calculateWorkoutDuration(
    exercises: Array<{ sets: number; reps: number; restSeconds: number }>,
  ): number {
    let totalSeconds = 0;

    exercises.forEach((exercise) => {
      const exerciseTime = exercise.sets * (45 + exercise.restSeconds); // 45 seg por serie
      totalSeconds += exerciseTime;
    });

    return Math.ceil(totalSeconds / 60); // Retornar en minutos
  }
}
```

**Uso en Services:**
```typescript
import { PasswordHelper } from '@common/helpers/password.helper';
import { NutritionHelper } from '../helpers/nutrition.helper';

@Injectable()
export class ClientsService {
  async create(dto: CreateClientDto) {
    // ✅ Usar helper para generar contraseña
    const tempPassword = PasswordHelper.generateTemporaryPassword();
    const hashedPassword = await PasswordHelper.hashPassword(tempPassword);

    // Crear cliente...
  }
}

@Injectable()
export class NutritionService {
  async generatePlan(clientId: string, goal: 'bulk' | 'cut' | 'maintain') {
    const client = await this.clientRepository.findById(clientId);
    
    // ✅ Usar helper para calcular macros
    const macros = NutritionHelper.calculateMacrosForGoal(client.weight, goal);
    
    // Crear plan...
  }
}
```

---

### 3. 📋 Properties/Constants (src/common/constants/)

**Valores constantes** usados en múltiples lugares.

**✅ Cuándo crear Properties:**
- Límites y umbrales
- Mensajes de error estándar
- Configuraciones de negocio
- Enums y tipos fijos

**Ubicación:** `src/common/constants/`

**Ejemplos:**

```typescript
// src/common/constants/limits.constants.ts
export const LIMITS = {
  // Clientes
  MAX_CLIENTS_PER_COACH: 100,
  MIN_CLIENT_AGE: 18,
  MAX_CLIENT_AGE: 100,

  // Rutinas
  MAX_EXERCISES_PER_ROUTINE: 20,
  MIN_EXERCISES_PER_ROUTINE: 1,
  MAX_SETS_PER_EXERCISE: 10,
  MIN_SETS_PER_EXERCISE: 1,
  MAX_REPS_PER_SET: 50,

  // Nutrición
  MAX_MEALS_PER_DAY: 8,
  MIN_CALORIES_PER_DAY: 1200,
  MAX_CALORIES_PER_DAY: 5000,

  // Contraseñas
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128,
  TEMP_PASSWORD_LENGTH: 8,

  // Paginación
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
} as const;
```

```typescript
// src/common/constants/messages.constants.ts
export const ERROR_MESSAGES = {
  // Autenticación
  INVALID_CREDENTIALS: 'Email o contraseña incorrectos',
  UNAUTHORIZED: 'No autorizado',
  EMAIL_ALREADY_EXISTS: 'El email ya está registrado',
  
  // Clientes
  CLIENT_NOT_FOUND: 'Cliente no encontrado',
  CLIENT_ALREADY_EXISTS: 'Ya existe un cliente con ese email',
  CLIENT_UNDER_AGE: 'El cliente debe ser mayor de 18 años',
  
  // Rutinas
  ROUTINE_NOT_FOUND: 'Rutina no encontrada',
  EXERCISE_NOT_FOUND: 'Ejercicio no encontrado',
  MAX_EXERCISES_EXCEEDED: 'Se excedió el número máximo de ejercicios',
  
  // Nutrición
  NUTRITION_PLAN_NOT_FOUND: 'Plan nutricional no encontrado',
  INVALID_MACROS: 'Los macronutrientes no son válidos',
} as const;

export const SUCCESS_MESSAGES = {
  CLIENT_CREATED: 'Cliente creado exitosamente',
  ROUTINE_ASSIGNED: 'Rutina asignada correctamente',
  PASSWORD_CHANGED: 'Contraseña actualizada correctamente',
  PROGRESS_RECORDED: 'Progreso registrado exitosamente',
} as const;
```

```typescript
// src/common/constants/roles.constants.ts
export enum UserRole {
  ADMIN = 'ADMIN',
  COACH = 'COACH',
  CLIENT = 'CLIENT',
}

export const ROLE_PERMISSIONS = {
  [UserRole.ADMIN]: ['*'], // Todos los permisos
  [UserRole.COACH]: [
    'clients:read',
    'clients:create',
    'clients:update',
    'routines:*',
    'nutrition:*',
  ],
  [UserRole.CLIENT]: [
    'profile:read',
    'profile:update',
    'progress:create',
  ],
} as const;
```

```typescript
// src/modules/nutrition/constants/nutrition.constants.ts
export const MACRO_CALORIES = {
  PROTEIN: 4, // Calorías por gramo
  CARBS: 4,
  FATS: 9,
} as const;

export const RECOMMENDED_MACROS = {
  BULK: {
    PROTEIN_PER_KG: 2.0,
    CALORIES_PER_KG: 40,
    FAT_PERCENTAGE: 25,
  },
  CUT: {
    PROTEIN_PER_KG: 2.2,
    CALORIES_PER_KG: 30,
    FAT_PERCENTAGE: 20,
  },
  MAINTAIN: {
    PROTEIN_PER_KG: 1.8,
    CALORIES_PER_KG: 35,
    FAT_PERCENTAGE: 25,
  },
} as const;
```

**Uso en Services:**
```typescript
import { LIMITS } from '@common/constants/limits.constants';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@common/constants/messages.constants';
import { MACRO_CALORIES } from '../constants/nutrition.constants';

@Injectable()
export class ClientsService {
  async create(dto: CreateClientDto) {
    const age = DateUtils.calculateAge(dto.dateOfBirth);
    
    // ✅ Usar constantes
    if (age < LIMITS.MIN_CLIENT_AGE) {
      throw new BadRequestException(ERROR_MESSAGES.CLIENT_UNDER_AGE);
    }

    const existingClient = await this.clientRepository.findByEmail(dto.email);
    if (existingClient) {
      throw new ConflictException(ERROR_MESSAGES.CLIENT_ALREADY_EXISTS);
    }

    // Crear cliente...
    
    return {
      message: SUCCESS_MESSAGES.CLIENT_CREATED,
      data: client,
    };
  }
}
```

---

### 📏 Reglas para Código Reutilizable

#### ✅ HACER

1. **Extraer lógica duplicada** a utils/helpers después de 2+ usos
2. **Usar nombres descriptivos** que indiquen su propósito
3. **Documentar con JSDoc** todos los métodos reutilizables
4. **Crear tests unitarios** para utils y helpers críticos
5. **Agrupar por contexto** (date.utils, string.utils, etc.)
6. **Usar clases estáticas** para utils/helpers (no instancias)
7. **Definir constantes** para valores usados en 2+ lugares

#### ❌ NO HACER

1. **NO crear utils prematuras** - Esperar a tener duplicación real
2. **NO mezclar concerns** - Un util debe hacer UNA cosa
3. **NO usar utils con estado** - Deben ser funciones puras
4. **NO poner lógica de BD** en utils (va en Repository)
5. **NO usar console.log** - Helpers no deben tener logs
6. **NO crear utils con dependencias** de NestJS (inyección)

---

### 🗂️ Estructura Completa con Utils/Helpers

```
src/
├── common/
│   ├── constants/              # 📋 Constantes y enums
│   │   ├── limits.constants.ts
│   │   ├── messages.constants.ts
│   │   └── roles.constants.ts
│   │
│   ├── helpers/                # 🔧 Helpers de negocio
│   │   ├── password.helper.ts
│   │   └── email.helper.ts
│   │
│   ├── utils/                  # 🧰 Utilidades genéricas
│   │   ├── date.utils.ts
│   │   ├── string.utils.ts
│   │   ├── number.utils.ts
│   │   └── validation.utils.ts
│   │
│   ├── dto/
│   ├── entities/
│   └── decorators/
│
├── modules/
│   └── nutrition/
│       ├── helpers/            # Helpers específicos del módulo
│       │   └── nutrition.helper.ts
│       ├── constants/          # Constantes específicas
│       │   └── nutrition.constants.ts
│       ├── nutrition.service.ts
│       └── ...
│
└── ...
```

---

### 📊 Tabla de Decisión Rápida

| ¿Qué necesitas? | ¿Dónde lo pones? | Ejemplo |
|-----------------|------------------|---------|
| Formatear fecha | `common/utils/` | `DateUtils.formatDate()` |
| Calcular edad | `common/utils/` | `DateUtils.calculateAge()` |
| Generar contraseña | `common/helpers/` | `PasswordHelper.generate()` |
| Calcular macros | `module/helpers/` | `NutritionHelper.calculateMacros()` |
| Límite de ejercicios | `common/constants/` | `LIMITS.MAX_EXERCISES` |
| Mensaje de error | `common/constants/` | `ERROR_MESSAGES.NOT_FOUND` |
| Query a BD | `Repository` | `findByIdAndCoach()` |
| Lógica de negocio | `Service` | `create()`, `update()` |
| Validación de DTO | `DTO con decoradores` | `@Min(1) sets: number` |

---

## 📝 Convenciones de Código

### Nomenclatura
- **Archivos:** kebab-case (`routines.service.ts`)
- **Clases:** PascalCase (`RoutinesService`, `CreateRoutineDto`)
- **Variables/métodos:** camelCase (`findRoutinesList`)
- **Constantes:** UPPER_SNAKE_CASE (`MAX_EXERCISES_PER_ROUTINE`)

### DTOs (Data Transfer Objects)

**Obligatorio** usar DTOs con validación y Swagger:

```typescript
import { IsString, IsNotEmpty, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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
}
```

## 🔐 Seguridad y Autenticación

- **JWT Guard:** `JwtAuthGuard` protege todos los endpoints (excepto login/register)
- **Bearer Auth:** Configurado en Swagger como `JWT-auth`
- **Hash de Contraseñas:** Usar `bcrypt` con salt rounds = 10
- **Validación:** `ValidationPipe` global en `main.ts`

**Ejemplo de endpoint protegido:**
```typescript
@Get('profile')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
getProfile(@Request() req) {
  return this.authService.getProfile(req.user.userId);
}
```

## 📊 Logger - Niveles y Uso

| Nivel | Uso | Capa |
|-------|-----|------|
| `log()` | Operaciones importantes | Controller, Service |
| `error()` | Errores críticos | Service |
| `warn()` | Advertencias | Service |
| `debug()` | Queries, detalles técnicos | Repository |

**Ejemplo:**
```typescript
this.logger.log('User logged in successfully');
this.logger.error('Database connection failed', error.stack);
this.logger.warn('Invalid password attempt');
this.logger.debug('Query executed: SELECT * FROM users WHERE id = 1');
```

## 📚 Swagger - Documentación API

### Configuración en `main.ts`
✅ Ya configurado - Disponible en `http://localhost:3000/api/docs`

### Decoradores Obligatorios

**En Controladores:**
```typescript
@ApiTags('routines')              // Agrupa endpoints
@ApiBearerAuth('JWT-auth')        // Requiere JWT
@ApiOperation({ summary: '...' }) // Describe el endpoint
@ApiResponse({ status: 201 })     // Códigos de respuesta
@ApiParam({ name: 'id' })         // Parámetros de ruta
@ApiQuery({ name: 'page' })       // Query params
```

**En DTOs:**
```typescript
@ApiProperty({ example: 'value', description: '...' })
@ApiPropertyOptional({ ... })
```

## ⚠️ Reglas Importantes

### ✅ HACER
- Usar la arquitectura de 3 capas (Controller → Service → Repository)
- Agregar Logger en todas las capas
- Documentar con Swagger todos los endpoints y DTOs
- Validar DTOs con `class-validator`
- Tipar todo con TypeScript estricto
- Usar transacciones para operaciones críticas
- Lanzar excepciones específicas (`NotFoundException`, etc.)

### ❌ NO HACER
- Queries directas en Services (usar Repository)
- Lógica de negocio en Controllers
- Usar `console.log` (usar Logger)
- Exponer entidades directamente (usar DTOs)
- Duplicar queries en múltiples lugares
- Commits mencionando IA o asistentes

## 🗂️ Módulos Implementados

### 1. Auth Module
- Registro y login con JWT
- Hash de contraseñas con bcrypt
- UserRepository con capa de abstracción

### 2. Routines Module
- CRUD de rutinas y ejercicios
- Asignación de rutinas a clientes
- RoutineRepository, ExerciseRepository, AssignmentRepository

### 3. Clients Module
- Gestión de clientes
- Seguimiento de progreso (peso, medidas)
- ClientRepository, ClientProgressRepository

### 4. Nutrition Module
- Planes nutricionales
- Comidas y alimentos
- NutritionPlanRepository, MealRepository, FoodRepository

## 📖 Documentación Adicional

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Explicación detallada de la arquitectura en capas
- [SWAGGER_LOGGER_GUIDE.md](./SWAGGER_LOGGER_GUIDE.md) - Guía completa de Swagger y Logger
- [README.md](./README.md) - Instrucciones de instalación y ejecución

## 🚀 Comandos Principales

```bash
# Desarrollo
npm run start:dev

# Producción
npm run build
npm run start:prod

# Tests
npm run test
npm run test:cov

# Linter
npm run lint
```

## 🌍 Variables de Entorno

Ver `.env.example` para la configuración completa:

```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=coach_platform
JWT_SECRET=your_secret_key
JWT_EXPIRATION=7d
PORT=3000
```

## 📝 Git Workflow

- **Rama principal:** `main`
- **Commits:** `feat:`, `fix:`, `docs:`, `refactor:`
- ❌ **NO** mencionar IA o asistentes en commits
- ✅ Mensajes descriptivos en imperativo

---

**Recuerda:** Mantén la separación de capas, usa Logger en todas partes, y documenta con Swagger.
