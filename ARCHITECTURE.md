# Arquitectura del Backend - Plataforma de Coaches

## 📐 Patrón de Arquitectura

Este proyecto sigue una **arquitectura en capas** con separación de responsabilidades:

```
Controller → Service → Repository → Database
```

### Capas del Sistema

#### 1. **Controller Layer** (Controladores)
- **Responsabilidad**: Manejar las peticiones HTTP y las respuestas
- **Ubicación**: `src/modules/*/\*.controller.ts`
- **No debe**: Contener lógica de negocio ni queries directas a la base de datos
- **Debe**:
  - Validar datos de entrada (DTOs)
  - Delegar al Service
  - Formatear respuestas HTTP

**Ejemplo**:
```typescript
@Controller('routines')
export class RoutinesController {
  constructor(private readonly routinesService: RoutinesService) {}

  @Post()
  create(@Body() createDto: CreateRoutineDto, @Request() req) {
    return this.routinesService.create(createDto, req.user.userId);
  }
}
```

#### 2. **Service Layer** (Servicios)
- **Responsabilidad**: Implementar la lógica de negocio
- **Ubicación**: `src/modules/*/\*.service.ts`
- **No debe**: Contener queries SQL directas ni usar TypeORM Repository directamente
- **Debe**:
  - Orquestar llamadas a repositories
  - Aplicar reglas de negocio
  - Manejar transformaciones de datos
  - Lanzar excepciones de negocio

**Ejemplo**:
```typescript
@Injectable()
export class RoutinesService {
  constructor(
    private readonly routineRepository: RoutineRepository,
    private readonly exerciseRepository: ExerciseRepository,
  ) {}

  async create(createRoutineDto: CreateRoutineDto, userId: string) {
    // Lógica de negocio
    const routine = await this.routineRepository.create({
      ...createRoutineDto,
      createdById: userId,
    });

    // Más lógica de negocio...
    return routine;
  }
}
```

#### 3. **Repository Layer** (Repositorios)
- **Responsabilidad**: Encapsular todas las queries y operaciones de base de datos
- **Ubicación**: `src/modules/*/repositories/\*.repository.ts`
- **No debe**: Contener lógica de negocio
- **Debe**:
  - Todas las queries a la base de datos
  - Operaciones CRUD
  - Queries complejas con joins
  - Filtros y paginación

**Ejemplo**:
```typescript
@Injectable()
export class RoutineRepository {
  constructor(
    @InjectRepository(Routine)
    private readonly repository: Repository<Routine>,
  ) {}

  async findByIdAndCoach(id: string, coachId: string, relations: string[] = []) {
    return this.repository.findOne({
      where: { id, createdById: coachId },
      relations,
    });
  }

  async findAll(coachId: string, page: number, limit: number) {
    return this.repository.findAndCount({
      where: { createdById: coachId, isArchived: false },
      relations: ['exercises'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }
}
```

#### 4. **Entity Layer** (Entidades)
- **Responsabilidad**: Definir el modelo de datos
- **Ubicación**: `src/modules/*/entities/\*.entity.ts`
- **Características**:
  - Decoradores TypeORM
  - Relaciones entre entidades
  - Validaciones a nivel de base de datos

## 🗂️ Estructura de Módulos

Cada módulo sigue esta estructura:

```
src/modules/[module-name]/
├── dto/                    # Data Transfer Objects
│   ├── create-[entity].dto.ts
│   ├── update-[entity].dto.ts
│   └── ...
├── entities/               # Entidades TypeORM
│   └── [entity].entity.ts
├── repositories/           # ⭐ Capa de Acceso a Datos
│   └── [entity].repository.ts
├── [module].controller.ts  # Controlador HTTP
├── [module].service.ts     # Lógica de Negocio
└── [module].module.ts      # Módulo NestJS
```

## 📦 Módulos Implementados

### 1. Auth Module
- **Entidades**: `User`
- **Repositorios**: `UserRepository`
- **Funcionalidad**: Registro, Login, JWT, Autenticación

### 2. Routines Module
- **Entidades**: `Routine`, `Exercise`, `RoutineAssignment`
- **Repositorios**:
  - `RoutineRepository`
  - `ExerciseRepository`
  - `RoutineAssignmentRepository`
- **Funcionalidad**: CRUD de rutinas, gestión de ejercicios, asignación a clientes

### 3. Clients Module
- **Entidades**: `Client`, `ClientProgress`
- **Repositorios**:
  - `ClientRepository`
  - `ClientProgressRepository`
- **Funcionalidad**: Gestión de clientes, seguimiento de progreso

### 4. Nutrition Module
- **Entidades**: `NutritionPlan`, `Meal`, `Food`, `NutritionPlanAssignment`
- **Repositorios**:
  - `NutritionPlanRepository`
  - `MealRepository`
  - `FoodRepository`
  - `NutritionPlanAssignmentRepository`
- **Funcionalidad**: Planes nutricionales, comidas, asignación a clientes

## 🎯 Ventajas de esta Arquitectura

### ✅ Separación de Responsabilidades
- Cada capa tiene un propósito específico
- Fácil de entender y mantener

### ✅ Testabilidad
- Los servicios pueden testearse mockeando los repositories
- Los repositories pueden testearse independientemente

### ✅ Reutilización
- Los repositories pueden ser usados por múltiples servicios
- Queries complejas están centralizadas

### ✅ Mantenibilidad
- Cambios en la base de datos solo afectan la capa Repository
- Cambios en la lógica de negocio solo afectan la capa Service

### ✅ Escalabilidad
- Fácil agregar nuevos módulos siguiendo el mismo patrón
- Posibilidad de extraer repositories a un paquete compartido

## 🔧 Registro de Dependencias

Cada módulo debe registrar sus repositories en el array de `providers`:

```typescript
@Module({
  imports: [TypeOrmModule.forFeature([Entity1, Entity2])],
  controllers: [ModuleController],
  providers: [
    ModuleService,
    Entity1Repository,  // ⭐ Registrar aquí
    Entity2Repository,  // ⭐ Registrar aquí
  ],
  exports: [ModuleService],
})
export class ModuleModule {}
```

## 📝 Ejemplos de Uso

### Consulta Simple
```typescript
// ❌ MAL - En el Service
const user = await this.userRepository.findOne({ where: { email } });

// ✅ BIEN - Usar Repository
const user = await this.userRepository.findByEmail(email);
```

### Consulta con Relaciones
```typescript
// ❌ MAL - En el Service
const routine = await this.routineRepository.findOne({
  where: { id, createdById: userId },
  relations: ['exercises'],
});

// ✅ BIEN - Usar Repository
const routine = await this.routineRepository.findByIdAndCoach(
  id,
  userId,
  ['exercises']
);
```

### Consulta Paginada
```typescript
// ❌ MAL - En el Service
const [clients, total] = await this.clientRepository.findAndCount({
  where: { coachId },
  skip: (page - 1) * limit,
  take: limit,
});

// ✅ BIEN - Usar Repository
const [clients, total] = await this.clientRepository.findAll(
  coachId,
  page,
  limit
);
```

## 🚀 Mejores Prácticas

1. **Nunca usar TypeORM Repository directamente en Services**
2. **Todas las queries deben estar en la capa Repository**
3. **Los Services solo deben contener lógica de negocio**
4. **Usar DTOs para validación de entrada**
5. **Usar Entities para el modelo de datos**
6. **Lanzar excepciones específicas (NotFoundException, etc.)**
7. **Usar transacciones cuando sea necesario**
8. **Nombrar métodos de Repository de forma descriptiva**

## 📚 Referencias

- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeORM Documentation](https://typeorm.io/)
- [Repository Pattern](https://martinfowler.com/eaaCatalog/repository.html)
