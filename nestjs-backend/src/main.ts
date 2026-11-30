import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);

  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  const configuredFrontendUrl = config.get<string>('FRONTEND_URL', 'https://tyushop.blog');
  const configuredFrontendOrigin = (() => {
    try {
      return new URL(configuredFrontendUrl).origin;
    } catch {
      return 'https://tyushop.blog';
    }
  })();
  const allowedOrigins = new Set([
    configuredFrontendOrigin,
    'https://tyushop.blog',
    'https://www.tyushop.blog',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  const corsOptions = {
    origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin is not allowed by the CORS policy'));
    },
    credentials: true,
  };

  app.enableCors(corsOptions);

  const port = Number(config.get<string>('PORT', '8080'));
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
