# medical-appointment

Proyecto backend (AWS Lambda + Serverless) para el manejo de citas médicas. Contiene lambdas para crear/listar citas y procesadores por país que consumen colas SQS. Está escrito en TypeScript y usa AWS (DynamoDB, SNS, SQS, EventBridge, RDS).

## Estructura principal

- `src/handlers` — Lambdas y processors (appointment, processor_pe, processor_cl)
- `src/core` — Entidades del dominio (por ejemplo `Appointment.ts`) y servicios
- `src/infrastructure` — Adaptadores para DynamoDB, RDS, EventBridge, SNS, etc.
- `documentation` — Colecciones y documentación adicional
- `serverless.yml` — Infraestructura y funciones definidas con Serverless Framework
- `package.json` — Scripts y dependencias

## Requisitos

- Node.js (recomendado >= 18). En AWS se usa `nodejs22.x` para runtime.
- npm o yarn
- Credenciales AWS configuradas si vas a desplegar (ej.: `aws configure` o variables de entorno)

## Instalación

Instala dependencias:

```bash
npm install --legacy-peer-deps
```

## Variables de entorno

Este proyecto usa `serverless-dotenv-plugin` para cargar variables desde un archivo `.env` durante deploy/packaging.

Crea un archivo `.env` en la raíz con las variables necesarias para las conexiones a RDS (PE/CL). Ejemplo mínimo:

```env
# Perú (PE)
RDS_PE_HOST=your-pe-host
RDS_PE_USER=your-pe-user
RDS_PE_PASSWORD=your-pe-password
RDS_PE_NAME=your-pe-dbname

# Chile (CL)
RDS_CL_HOST=your-cl-host
RDS_CL_USER=your-cl-user
RDS_CL_PASSWORD=your-cl-password
RDS_CL_NAME=your-cl-dbname

## Scripts útiles

- `npm test` — Ejecuta tests con Vitest
- `npm run test:watch` — Ejecuta tests en modo watch
- `npm run test:coverage` — Ejecuta tests y genera coverage

Ejecutar tests:

```bash
npm test
```

## Endpoints (definidos en `serverless.yml`)
URL desplegada: https://bdvusv4rk5.execute-api.us-east-1.amazonaws.com

- POST /appointments — Crear una cita 
- GET /appointments/{insuredId} — Obtener citas por insuredId

## Despliegue

Recomendado: configurar previamente tus credenciales de AWS. Para desplegar usa Serverless Framework:

```bash
# Deploy al stage por defecto (dev)
npx serverless deploy --stage dev
```

Si usas variables en `.env`, el plugin `serverless-dotenv-plugin` las cargará automáticamente.

## Testing

El proyecto incluye tests en `src/handlers/__tests__/appointment.test.ts` que usan `vitest`.

Cobertura rápida:

```bash
npm run test:coverage
```