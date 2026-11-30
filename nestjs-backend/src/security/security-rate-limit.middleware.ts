import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { SecurityService } from './security.service';

@Injectable()
export class SecurityRateLimitMiddleware implements NestMiddleware {
  constructor(private readonly security: SecurityService) {}

  async use(request: Request, response: Response, next: NextFunction): Promise<void> {
    const forwarded = String(request.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    const ipAddress = forwarded || request.ip || request.socket.remoteAddress || 'unknown';
    const result = await this.security.checkRequest(ipAddress, request.path, request.method);
    if (!result.allowed) {
      response.setHeader('Retry-After', String(result.retryAfterSeconds));
      response.status(429).json({ status: 'error', message: 'Too many requests. Please try again later.' });
      return;
    }
    next();
  }
}
