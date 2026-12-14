import { Controller, Get, Query, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

import { DatabaseService } from '../database/database.service';
import { RedisService } from '../redis/redis.service';

@Controller()
export class HealthController {
  private readinessCache: { expiresAt: number; payload: Record<string, unknown>; statusCode: number } | null = null;

  constructor(
    private readonly database: DatabaseService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {}

  @Get('/up')
  up(): { status: string; service: string; runtime: string } {
    return {
      status: 'ok',
      service: 'mageshop-nestjs-api',
      runtime: 'nestjs',
    };
  }

  @Get('/api/v1/health')
  async apiHealth(@Query('details') details?: string, @Query('detailed') detailed?: string, @Res({ passthrough: true }) response?: Response): Promise<Record<string, unknown>> {
    if (details === '1' || details === 'true' || detailed !== undefined) {
      const result = await this.readiness();
      response?.status(result.statusCode);
      return result.payload;
    }
    return { status: 'ok', application: 'MegaCommerce API' };
  }

  @Get('/api/v1/health/ready')
  async apiReadiness(@Res({ passthrough: true }) response: Response): Promise<Record<string, unknown>> {
    const result = await this.readiness();
    response.status(result.statusCode);
    return result.payload;
  }

  private async readiness(): Promise<{ payload: Record<string, unknown>; statusCode: number }> {
    if (this.readinessCache && this.readinessCache.expiresAt > Date.now()) return this.readinessCache;
    const start = Date.now();
    let databaseStatus = 'healthy';
    let databaseError: string | null = null;
    let databaseLatency = 0;
    if (!this.database.enabled) {
      databaseStatus = 'unconfigured';
      databaseError = 'DATABASE_URL is not configured.';
    } else {
      try {
        await this.database.query('SELECT 1');
        databaseLatency = Date.now() - start;
      } catch (error) {
        databaseStatus = 'unhealthy';
        databaseError = error instanceof Error ? error.message : String(error);
        databaseLatency = Date.now() - start;
      }
    }
    const redis = await this.redis.ping();
    const healthy = databaseStatus === 'healthy' && (!this.redis.configured || redis.status === 'healthy');
    const isProduction = this.config.get<string>('NODE_ENV', 'development') === 'production';
    const result = {
      payload: {
        status: healthy ? 'ok' : 'degraded',
        application: 'MegaCommerce API',
        version: '1.0.0-nestjs',
        timestamp: new Date().toISOString(),
        dependencies: {
          // Keep internal connection errors, pool counts, and Redis details out
          // of the public readiness endpoint in production.
          database: {
            driver: 'postgres',
            status: databaseStatus,
            latency_ms: databaseLatency,
            ...(isProduction ? {} : { error: databaseError, pool: this.database.poolStats }),
          },
          redis: {
            status: redis.status,
            latency_ms: redis.latency_ms,
            ...(isProduction ? {} : { error: redis.error }),
          },
          storage: { status: 'available' },
        },
      } as Record<string, unknown>,
      statusCode: healthy ? 200 : 503,
      expiresAt: Date.now() + (healthy ? 60_000 : 5_000),
    };
    this.readinessCache = result;
    return result;
  }
}
