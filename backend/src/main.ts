import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';

/*
  CivicTrace API entry point.
  - CORS lets the React app (Vite dev server on :5173) call this API.
  - A global ValidationPipe (Week 9) validates and strips every
    request body against its DTO before it reaches a controller.
*/
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Every route lives under /api — on Vercel, the project routes
  // /api/* to this backend service and everything else to the
  // frontend, so local and deployed paths agree exactly.
  app.setGlobalPrefix('api');

  app.enableCors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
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
