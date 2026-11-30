import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { SecurityService } from './security.service';

@Injectable()
export class SecurityRateLimitMiddleware implements NestMiddleware {
  constructor(private readonly security: SecurityService) {}

  async use(request: Request, response: Response, next: NextFunction): Promise<void> {
    // Express resolves the trusted proxy chain because `trust proxy` is configured in main.ts.
    // Do not trust a client-supplied X-Forwarded-For value directly.
    const ipAddress = request.ip || request.socket.remoteAddress || 'unknown';
    const isLoginRequest = request.method.toUpperCase() === 'POST' && /^\/api\/v1\/auth\/login$/i.test(request.path);
    if (isLoginRequest) {
      const loginCheck = await this.security.checkLoginCooldown(ipAddress, String(request.body?.email ?? ''));
      if (!loginCheck.allowed) {
        response.setHeader('Retry-After', String(loginCheck.retryAfterSeconds));
        response.status(429).json({
          status: 'error',
          message: `Too many failed login attempts. Please wait ${loginCheck.retryAfterSeconds} seconds before trying again.`,
          retry_after: loginCheck.retryAfterSeconds,
        });
        return;
      }
    }

    const result = await this.security.checkRequest(ipAddress, request.path, request.method);
    if (!result.allowed) {
      response.setHeader('Retry-After', String(result.retryAfterSeconds));
      response.status(429).json({
        status: 'error',
        message: isLoginRequest
          ? `Too many login requests. Please wait ${result.retryAfterSeconds} seconds before trying again.`
          : 'Too many requests. Please try again later.',
        retry_after: result.retryAfterSeconds,
      });
      return;
    }
    next();
  }
}
