import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

import { SecurityService } from './security.service';

@Injectable()
export class SecurityRateLimitMiddleware implements NestMiddleware {
  constructor(private readonly security: SecurityService) {}

  async use(request: Request, response: Response, next: NextFunction): Promise<void> {
    // Express resolves the trusted proxy chain because `trust proxy` is configured in main.ts.
    // Do not trust a client-supplied X-Forwarded-For value directly.
    const ipAddress = request.ip || request.socket.remoteAddress || 'unknown';
    const suppliedRequestId = String(request.header('X-Request-ID') || '').trim();
    const requestId = /^[A-Za-z0-9._:-]{1,100}$/.test(suppliedRequestId) ? suppliedRequestId : randomUUID();
    response.setHeader('X-Request-ID', requestId);
    const requestContext = {
      requestId,
      userAgent: String(request.header('user-agent') || '').slice(0, 240),
    };
    const isLoginRequest = request.method.toUpperCase() === 'POST' && /^\/api\/v1\/auth\/login$/i.test(request.path);
    if (isLoginRequest) {
      const loginCheck = await this.security.checkLoginCooldown(ipAddress, String(request.body?.email ?? ''));
      if (!loginCheck.allowed) {
        response.setHeader('Retry-After', String(loginCheck.retryAfterSeconds));
        response.status(429).json({
          status: 'error',
          code: loginCheck.blocked ? 'SECURITY_BLOCKED' : 'LOGIN_COOLDOWN',
          message: loginCheck.blocked
            ? 'Suspicious traffic was blocked automatically.'
            : `Too many failed login attempts. Please wait ${loginCheck.retryAfterSeconds} seconds before trying again.`,
          reason: loginCheck.reason,
          retry_after: loginCheck.retryAfterSeconds,
          blocked_until: loginCheck.blockedUntil,
          request_id: requestId,
        });
        return;
      }
    }

    const result = await this.security.checkRequest(ipAddress, request.path, request.method, requestContext);
    if (!result.allowed) {
      response.setHeader('Retry-After', String(result.retryAfterSeconds));
      response.status(429).json({
        status: 'error',
        code: result.blocked ? 'SECURITY_BLOCKED' : isLoginRequest ? 'LOGIN_RATE_LIMITED' : 'RATE_LIMITED',
        message: isLoginRequest
          ? result.blocked
            ? 'Suspicious traffic was blocked automatically.'
            : `Too many login requests. Please wait ${result.retryAfterSeconds} seconds before trying again.`
          : result.blocked
            ? 'Suspicious traffic was blocked automatically.'
          : 'Too many requests. Please try again later.',
        reason: result.reason,
        retry_after: result.retryAfterSeconds,
        blocked_until: result.blockedUntil,
        request_id: requestId,
      });
      return;
    }
    next();
  }
}
