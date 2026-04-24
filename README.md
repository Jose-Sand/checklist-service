# checklist-service

Microservicio de gestión de checklists construido con **Arquitectura Hexagonal + DDD** en TypeScript.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Runtime | Node.js 20 + TypeScript 5 |
| Framework HTTP | Express |
| Validación | Zod v4 |
| ORM | Prisma v7 + `@prisma/adapter-pg` |
| Message Broker | RabbitMQ (amqplib) |
| Tests | Vitest + coverage-v8 |
| Contenedores | Docker + docker-compose |
| CI/CD | GitHub Actions |
| Frontend dev | React + Vite + Tailwind CSS |

---

## Arquitectura

```
src/
├── domain/                         # Sin dependencias externas
│   ├── entities/
│   │   ├── Checklist.ts            # Aggregate root
│   │   └── Task.ts                 # Entidad
│   ├── value-objects/
│   │   ├── ChecklistStatus.ts      # PENDING | IN_PROGRESS | COMPLETED
│   │   └── CompletionPercentage.ts # 0 – 100, validado
│   ├── events/
│   │   ├── DomainEvent.ts          # Base abstracta
│   │   └── ChecklistCompleted.ts   # Domain event
│   └── ports/
│       ├── IChecklistRepository.ts # Puerto de salida
│       └── IEventPublisher.ts      # Puerto de salida
│
├── application/
│   └── use-cases/
│       ├── CreateChecklist.ts
│       ├── CompleteTask.ts
│       └── GetChecklistProgress.ts
│
├── adapters/                       # Implementaciones de los puertos
│   ├── http/                       # Express + Zod
│   │   ├── ChecklistController.ts
│   │   ├── checklistRouter.ts
│   │   └── schemas/
│   ├── db/                         # Prisma + PostgreSQL
│   │   ├── PrismaChecklistRepository.ts
│   │   └── mappers/
│   └── queue/                      # RabbitMQ
│       └── RabbitMQEventPublisher.ts
│
└── main.ts                         # Bootstrap y composición de dependencias

tests/
├── unit/                           # Dominio puro, sin mocks de infraestructura
│   ├── Checklist.entity.test.ts
│   ├── Task.entity.test.ts
│   ├── ChecklistStatus.vo.test.ts
│   └── CompletionPercentage.vo.test.ts
└── integration/                    # Casos de uso con repositorios mockeados
    ├── create-checklist.use-case.test.ts
    ├── complete-task.use-case.test.ts
    └── get-checklist-progress.use-case.test.ts

client/                             # Frontend React para probar la API localmente
```

---

## Inicio rápido

### Prerrequisitos

- Node.js 20+
- Docker + docker-compose

### 1. Clonar e instalar

```bash
git clone https://github.com/<tu-usuario>/checklist-service.git
cd checklist-service
npm install
```

### 2. Variables de entorno

```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://checklist_user:checklist_pass@localhost:5432/checklist_db?schema=public"
RABBITMQ_URL="amqp://guest:guest@localhost:5672"
PORT=3000
```

### 3. Levantar infraestructura

```bash
docker-compose up -d
```

Esto levanta PostgreSQL en `:5432` y RabbitMQ en `:5672` (UI en `http://localhost:15672`).

### 4. Migrar la base de datos

```bash
npx prisma migrate dev
```

### 5. Correr el servicio

```bash
npm run dev
```

El servicio queda disponible en `http://localhost:3000`.

### 6. Frontend de prueba (opcional)

```bash
cd client
npm install
npm run dev
```

Abre `http://localhost:5173` para usar la UI de prueba.

---

## API

### `POST /checklists`

Crea un nuevo checklist con tasks opcionales.

```json
{
  "title": "Auditoría Q1",
  "description": "Descripción opcional",
  "tasks": [
    { "title": "Revisar contratos" },
    { "title": "Validar facturas" }
  ]
}
```

**Respuesta `201`**

```json
{
  "id": "3f4a8b2c-...",
  "title": "Auditoría Q1",
  "status": "PENDING",
  "taskCount": 2,
  "createdAt": "2025-04-24T..."
}
```

---

### `GET /checklists/:id/progress`

Retorna el progreso actual del checklist.

**Respuesta `200`**

```json
{
  "id": "3f4a8b2c-...",
  "title": "Auditoría Q1",
  "status": "IN_PROGRESS",
  "completionPercentage": 50,
  "totalTasks": 2,
  "completedTasks": 1,
  "pendingTasks": 1,
  "tasks": [
    { "id": "...", "title": "Revisar contratos", "completed": true, "completedAt": "..." },
    { "id": "...", "title": "Validar facturas",   "completed": false }
  ]
}
```

---

### `PATCH /checklists/:id/tasks/:taskId/complete`

Marca una task como completada. Si es la última, el checklist pasa a `COMPLETED` y se publica el evento `checklist.completed` en RabbitMQ.

**Respuesta `200`**

```json
{
  "checklistId": "3f4a8b2c-...",
  "taskId": "a1b2c3d4-...",
  "checklistStatus": "COMPLETED",
  "completionPercentage": 100
}
```

---

### `GET /health`

```json
{ "status": "ok", "service": "checklist-service", "timestamp": "..." }
```

---

## Reglas de dominio

- Un checklist inicia en `PENDING`.
- Pasa a `IN_PROGRESS` al completar la primera task (si quedan más pendientes).
- Pasa a `COMPLETED` cuando todas las tasks están completas.
- No se puede modificar un checklist ya `COMPLETED`.
- No se puede completar una task dos veces.
- Al completar se emite el domain event `ChecklistCompleted` con `aggregateId`, `checklistTitle` y `totalTasks`.

---

## Tests

```bash
npm test              # vitest run (CI)
npm run test:watch    # modo interactivo
npm run test:coverage # reporte de cobertura
```

```
Test Files  7 passed
     Tests  70 passed
  Coverage  97.9% statements · 100% branches
```

---

## Scripts

```bash
npm run dev           # ts-node — desarrollo local
npm run build         # tsc — compila a dist/
npm start             # node dist/main.js — producción
npm test              # vitest run
npm run test:coverage # vitest + coverage-v8
npx prisma generate   # regenera el cliente Prisma
npx prisma migrate dev  # aplica migraciones
```

---

## Docker

### Imagen de producción

```bash
docker build -t checklist-service .
docker run -p 3000:3000 \
  -e DATABASE_URL="..." \
  -e RABBITMQ_URL="..." \
  checklist-service
```

La imagen usa **multi-stage build**:
- `builder` — instala deps, genera cliente Prisma, compila TypeScript
- `runner` — copia solo `dist/` y deps de producción (~150 MB final)

---

## CI/CD

El pipeline de GitHub Actions corre en cada `push` y `pull_request` a `main`:

```
lint → test → build → docker (solo push a main)
```

| Job | Qué hace |
|---|---|
| `lint` | `prisma generate` + `tsc --noEmit` |
| `test` | `prisma generate` + `vitest run` |
| `build` | `tsc` + sube `dist/` como artefacto |
| `docker` | Build y push a Docker Hub con tag `:sha` y `:latest` |

### Secrets requeridos

Configura en **Settings → Secrets → Actions**:

| Secret | Descripción |
|---|---|
| `DOCKER_USERNAME` | Usuario de Docker Hub |
| `DOCKER_PASSWORD` | Token de acceso de Docker Hub |
