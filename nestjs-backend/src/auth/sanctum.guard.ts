import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

import { AuthService } from './auth.service';
import type { AuthenticatedRequest } from './auth.types';

@Injectable()
export class SanctumGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const identity = await this.auth.authenticate(request.headers.authorization, this.cookieToken(request.headers.cookie));
    if (!identity) {
      throw new UnauthorizedException({ status: 'error', message: 'Unauthenticated.' });
    }

    request.authUserId = identity.userId;
    request.authTokenId = identity.tokenId;
    return true;
  }

  private cookieToken(header: string | undefined): string | undefined {
    const entry = String(header ?? '').split(';').map((part) => part.trim()).find((part) => part.startsWith('tyushop_session='));
    if (!entry) return undefined;
    try {
      return decodeURIComponent(entry.slice('tyushop_session='.length));
    } catch {
      return undefined;
    }
  }
}
