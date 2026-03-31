# Fitness Platform Backend

API REST para la plataforma de gestión de coaches y clientes. Desarrollado con NestJS, TypeScript y PostgreSQL.

## 🎯 Descripción

Backend completo que proporciona servicios para:
- **Panel de administración de entrenadores**: Gestión completa de clientes, rutinas y nutrición
- **PWA de clientes**: API para que los clientes accedan a sus planes y registren progreso
- **Autenticación segura**: JWT, OAuth (Facebook), contraseñas temporales
- **Generación de PDFs**: Exportación de rutinas y planes nutricionales
- **Envío de emails**: Notificaciones y credenciales de acceso
- **Chat en tiempo real**: (Próximamente)

## ✨ Características Principales

### 🔐 Autenticación y Autorización
- Sistema dual de autenticación:
  - **Coaches/Admins**: Registro tradicional + OAuth Facebook
  - **Clientes**: Creados por el coach con contraseña temporal
- Roles: ADMIN, COACH, CLIENT
- Cambio de contraseña obligatorio para clientes nuevos
- Guards de autorización por rol

### 👥 Gestión de Clientes
- Creación de clientes por parte del entrenador
- Generación automática de contraseñas temporales
- Envío de credenciales por email
- Perfil completo: datos personales, objetivos, notas médicas
- Seguimiento de progreso: peso, medidas, fotos
- Cálculo de estadísticas y rachas

### 🏋️ Rutinas de Entrenamiento
- Creación de rutinas personalizadas
- Ejercicios con series, reps, descanso y notas
- Asignación de rutinas a clientes
- Seguimiento de cumplimiento
- Generación de PDFs profesionales

### 🥗 Planes Nutricionales
- Diseño de planes de alimentación
- Gestión de comidas con macros (proteínas, carbohidratos, grasas)
- Biblioteca de alimentos
- Asignación de planes a clientes
- Exportación a PDF

### 📊 Dashboard y Analíticas
- Estadísticas de crecimiento de clientes
- Métricas de progreso
- Visualización de tendencias

### 📧 Sistema de Emails
- Plantillas HTML profesionales
- Envío de credenciales a clientes nuevos
- Notificaciones (próximamente)

## 🛠️ Tecnologías

- **NestJS 10** - Framework backend progresivo
- **TypeScript** - Tipado estático
- **TypeORM** - ORM para PostgreSQL
- **PostgreSQL** - Base de datos relacional con schemas separados
- **JWT** - Autenticación basada en tokens
- **Passport** - Estrategias de autenticación (Local, JWT, Facebook)
- **bcrypt** - Encriptación de contraseñas
- **class-validator** - Validación de DTOs
- **PDFKit** - Generación de PDFs
- **Nodemailer** - Envío de emails

## 📋 Requisitos Previos

- Node.js >= 18.x
- PostgreSQL >= 14.x
- npm o yarn

## 📦 Instalación

1. Instalar dependencias:
```bash
npm install
```

2. Configurar variables de entorno:
```bash
cp .env.example .env
```

Variables clave:
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=fitness_platform

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=7d

# Facebook OAuth
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=noreply@fitnesscoach.com

# Frontend URLs
ADMIN_FRONTEND_URL=http://localhost:5173
CLIENT_PORTAL_URL=http://localhost:5174
```

3. Crear la base de datos PostgreSQL:
```sql
CREATE DATABASE fitness_platform;
```

4. Ejecutar migraciones (si aplica):
```bash
npm run migration:run
```

## 🚀 Ejecutar la Aplicación

### Modo Desarrollo
```bash
npm run start:dev
```

### Modo Producción
```bash
npm run build
npm run start:prod
```

La API estará disponible en: `http://localhost:3000`

## 📚 Documentación API

Swagger UI disponible en: `http://localhost:3000/api`

## 🗂️ Estructura del Proyecto

```
src/
├── common/
│   ├── decorators/      # Decoradores personalizados
│   ├── dto/             # DTOs compartidos
│   ├── entities/        # Entidades base
│   └── guards/          # Guards compartidos
├── config/
│   └── database.config.ts  # Configuración de DB
├── modules/
│   ├── auth/            # Autenticación (Users, JWT, OAuth)
│   ├── client-portal/   # API para PWA de clientes
│   ├── clients/         # Gestión de clientes
│   ├── routines/        # Rutinas de entrenamiento
│   ├── nutrition/       # Planes nutricionales
│   ├── email/           # Servicio de emails
│   ├── pdf/             # Generación de PDFs
│   └── chat/            # Chat (próximamente)
├── app.module.ts        # Módulo principal
└── main.ts              # Punto de entrada
```

## 🔑 Endpoints Principales

### Autenticación de Coaches/Admins
- `POST /api/auth/register` - Registro de entrenador
- `POST /api/auth/login` - Login tradicional
- `GET /api/auth/facebook` - Login con Facebook
- `GET /api/auth/profile` - Perfil del usuario
- `PATCH /api/auth/change-password` - Cambiar contraseña

### Portal de Clientes
- `POST /api/client-portal/auth/login` - Login de cliente
- `POST /api/client-portal/auth/force-change-password` - Cambio obligatorio
- `GET /api/client-portal/dashboard` - Dashboard del cliente
- `GET /api/client-portal/profile` - Perfil del cliente
- `GET /api/client-portal/routines` - Rutinas asignadas
- `GET /api/client-portal/nutrition` - Plan nutricional
- `POST /api/client-portal/progress` - Registrar progreso

### Gestión de Clientes (Coaches)
- `POST /api/clients` - Crear cliente (genera contraseña temporal)
- `GET /api/clients` - Listar clientes (paginado)
- `GET /api/clients/:id` - Obtener cliente
- `PATCH /api/clients/:id` - Actualizar cliente
- `DELETE /api/clients/:id` - Eliminar cliente
- `GET /api/clients/:id/progress` - Historial de progreso
- `GET /api/clients/growth-stats` - Estadísticas de crecimiento

### Rutinas
- `POST /api/routines` - Crear rutina
- `GET /api/routines` - Listar rutinas
- `GET /api/routines/:id` - Obtener rutina
- `PATCH /api/routines/:id` - Actualizar rutina
- `DELETE /api/routines/:id` - Eliminar rutina
- `POST /api/routines/assign` - Asignar rutina a cliente
- `GET /api/routines/:id/pdf` - Generar PDF

### Nutrición
- `POST /api/nutrition` - Crear plan nutricional
- `GET /api/nutrition` - Listar planes
- `GET /api/nutrition/:id` - Obtener plan
- `PATCH /api/nutrition/:id` - Actualizar plan
- `DELETE /api/nutrition/:id` - Eliminar plan
- `POST /api/nutrition/assign` - Asignar plan a cliente
- `GET /api/nutrition/:id/pdf` - Generar PDF
- `GET /api/nutrition/foods` - Biblioteca de alimentos

## 🔒 Autenticación y Autorización

Todos los endpoints protegidos requieren JWT en el header:

```
Authorization: Bearer <token>
```

Los endpoints están protegidos por guards de roles:
- `@Roles(UserRole.ADMIN)` - Solo admins
- `@Roles(UserRole.COACH)` - Coaches y admins
- `@Roles(UserRole.CLIENT)` - Solo clientes

## 📊 Esquemas de Base de Datos

```
auth.users                    # Coaches y admins
auth.client_credentials       # Credenciales de clientes
clients.clients               # Información de clientes
clients.client_progress       # Historial de progreso
routines.routines             # Rutinas de entrenamiento
routines.exercises            # Ejercicios
routines.routine_assignments  # Asignaciones a clientes
nutrition.nutrition_plans     # Planes nutricionales
nutrition.meals               # Comidas del plan
nutrition.foods               # Biblioteca de alimentos
nutrition.nutrition_plan_assignments  # Asignaciones
```

## 🧪 Scripts Disponibles

- `npm run start` - Ejecutar en modo normal
- `npm run start:dev` - Modo desarrollo con watch
- `npm run build` - Compilar para producción
- `npm run start:prod` - Ejecutar compilado
- `npm run lint` - Ejecutar ESLint
- `npm run format` - Formatear con Prettier
- `npm run test` - Ejecutar tests unitarios
- `npm run test:e2e` - Tests end-to-end

## 📖 Documentación Adicional

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Arquitectura del proyecto
- [SWAGGER_LOGGER_GUIDE.md](./SWAGGER_LOGGER_GUIDE.md) - Guía de Swagger y Logger

## 📄 Licencia

MIT
