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
    const result = await this.security.checkRequest(ipAddress, request.path, request.method);
    if (!result.allowed) {
      response.setHeader('Retry-After', String(result.retryAfterSeconds));
      response.status(429).json({ status: 'error', message: 'Too many requests. Please try again later.' });
      return;
    }
    next();
  }
}
