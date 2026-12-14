import 'reflect-metadata';

import * as express from 'express';
import compression = require('compression');
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  // Image search sends a compressed base64 image in JSON. Keep the parser
  // limit bounded, but above Express's default 100 KB limit so valid product
  // photos are not rejected before the endpoint can validate their size.
  const app = await NestFactory.create(AppModule, { bufferLogs: true, bodyParser: false });
  app.use(express.json({
    limit: process.env.JSON_BODY_LIMIT?.trim() || '3mb',
    strict: true,
  }));
  // URL-encoded forms do not need image-sized bodies. Keep their parser small
  // and flat to reduce parameter pollution and parser abuse.
  app.use(express.urlencoded({ extended: false, limit: '64kb', parameterLimit: 100 }));
  app.use(compression({ threshold: 1024, level: 6 }));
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
  app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
  app.getHttpAdapter().getInstance().disable('x-powered-by');

  app.getHttpAdapter().getInstance().use((request: express.Request, response: express.Response, next: express.NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    response.setHeader('Content-Security-Policy', "default-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    response.setHeader('Origin-Agent-Cluster', '?1');
    response.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    response.setHeader('X-Download-Options', 'noopen');
    response.setHeader('X-DNS-Prefetch-Control', 'off');

    const isPrivateResponse = request.path.startsWith('/api/v1/auth')
      || request.path.startsWith('/api/v1/admin')
      || request.path.startsWith('/api/v1/user');
    const isPublicCatalogRead = request.method === 'GET'
      && /^\/api\/v1\/(products|categories|brands)(?:\/|$)/i.test(request.path);
    if (isPrivateResponse || request.path.startsWith('/api/v1/health')) {
      response.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0, private');
      response.setHeader('Pragma', 'no-cache');
    } else if (isPublicCatalogRead) {
      response.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    }
    if (isProduction) response.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    next();
  });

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

  const server = app.getHttpServer() as {
    requestTimeout?: number;
    headersTimeout?: number;
    keepAliveTimeout?: number;
    maxRequestsPerSocket?: number;
    maxHeadersCount?: number;
  };
  const requestTimeout = Number(config.get<string>('HTTP_REQUEST_TIMEOUT_MS', '30000'));
  server.requestTimeout = Number.isFinite(requestTimeout) ? Math.min(120_000, Math.max(10_000, requestTimeout)) : 30_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  server.maxRequestsPerSocket = 1_000;
  server.maxHeadersCount = 100;

  const port = Number(config.get<string>('PORT', '8080'));
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
