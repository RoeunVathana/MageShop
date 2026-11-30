import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { json, urlencoded } from 'express';
import type { NextFunction, Request, Response } from 'express';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true, bodyParser: false });
  const config = app.get(ConfigService);

  const isProduction = config.get<string>('NODE_ENV', 'development') === 'production';
  const trustProxyValue = config.get<string>('TRUST_PROXY', isProduction ? '1' : '0').trim().toLowerCase();
  const trustProxy = trustProxyValue === 'true'
    ? true
    : trustProxyValue === 'false' || trustProxyValue === ''
      ? false
      : Number.isFinite(Number(trustProxyValue))
        ? Number(trustProxyValue)
        : isProduction ? 1 : 0;
  const bodyLimit = config.get<string>('JSON_BODY_LIMIT', '2mb');

  app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.getHttpAdapter().getInstance().use(json({ limit: bodyLimit }));
  app.getHttpAdapter().getInstance().use(urlencoded({ extended: false, limit: bodyLimit }));

  app.getHttpAdapter().getInstance().use(
    (request: Request, response: Response, next: NextFunction) => {
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('X-Frame-Options', 'DENY');
      response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
      response.setHeader('Content-Security-Policy', "default-src 'none'; base-uri 'none'; frame-ancestors 'none'");
      response.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
      response.setHeader('X-DNS-Prefetch-Control', 'off');
      if (request.path.startsWith('/api/v1/auth') || request.path.startsWith('/api/v1/admin')) {
        response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
        response.setHeader('Pragma', 'no-cache');
      }
      if (isProduction) {
        response.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
      }
      next();
    },
  );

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
    ...(isProduction ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173']),
  ]);

  const corsOptions = {
    origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Accept', 'Content-Type', 'Authorization', 'X-Requested-With', 'X-XSRF-TOKEN'],
    maxAge: 600,
  };

  app.enableCors(corsOptions);

  const port = Number(config.get<string>('PORT', '8080'));
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
