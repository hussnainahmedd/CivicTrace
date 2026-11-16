import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';

/*
  CivicTrace API entry point.
  - CORS lets the React app call this API: locally the Vite dev
    server (:5173), in production the Vercel frontend origin —
    since 2026-11-16 the backend runs on Render as its own
    service, so production calls are cross-origin. Override the
    allowlist with the CORS_ORIGINS env var (comma-separated).
  - A global ValidationPipe (Week 9) validates and strips every
    request body against its DTO before it reaches a controller.
*/
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Every route lives under /api, locally and in production,
  // so paths agree everywhere.
  app.setGlobalPrefix('api');

  const corsOrigins = (
    process.env.CORS_ORIGINS ??
    'https://civictrace-taupe.vercel.app,http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`CivicTrace API listening on http://localhost:${port}`);
}

void bootstrap();
