import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool | null;
  private readonly schemaSyncOnBoot: boolean;

  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL')?.trim();
    const serverlessMode = this.booleanConfig(config, 'SERVERLESS_MODE', false);
    this.schemaSyncOnBoot = this.booleanConfig(config, 'DB_SCHEMA_SYNC_ON_BOOT', !serverlessMode);

    if (!connectionString) {
      this.pool = null;
      return;
    }

    this.pool = new Pool({
      connectionString,
      // A zero minimum and a short idle timeout let Railway Serverless release
      // database sockets after a request instead of keeping the service awake.
      min: this.numberConfig(config, 'DB_POOL_MIN', 0, 0, 20),
      max: this.numberConfig(config, 'DB_POOL_MAX', serverlessMode ? 5 : 20, 1, 100),
      idleTimeoutMillis: this.numberConfig(config, 'DB_IDLE_TIMEOUT_MS', serverlessMode ? 5_000 : 30_000, 1_000, 300_000),
      connectionTimeoutMillis: this.numberConfig(config, 'DB_CONNECTION_TIMEOUT_MS', 10_000, 1_000, 60_000),
      maxUses: this.numberConfig(config, 'DB_POOL_MAX_USES', 0, 0, 1_000_000),
      keepAlive: this.booleanConfig(config, 'DB_KEEP_ALIVE', !serverlessMode),
      statement_timeout: this.numberConfig(config, 'DB_STATEMENT_TIMEOUT_MS', 30_000, 0, 300_000) || undefined,
      ssl: config.get<string>('DB_SSL', 'true') === 'true'
        ? {
            // Railway's managed PostgreSQL certificate chain is controlled by
            // the platform. Keep the existing compatible default; operators
            // can opt into strict verification when their CA is configured.
            rejectUnauthorized: config.get<string>('DB_SSL_REJECT_UNAUTHORIZED', 'false') === 'true',
          }
        : undefined,
    });
    this.pool.on('error', (error) => {
      this.logger.error(`PostgreSQL pool error: ${error.message}`);
    });
  }

  get enabled(): boolean {
    return this.pool !== null;
  }

  get poolStats(): Record<string, number> {
    return this.pool
      ? {
          total: this.pool.totalCount,
          idle: this.pool.idleCount,
          waiting: this.pool.waitingCount,
        }
      : { total: 0, idle: 0, waiting: 0 };
  }

  async onModuleInit(): Promise<void> {
    if (!this.pool || !this.schemaSyncOnBoot) return;

    // The NestJS service is deployed independently from the legacy Laravel
    // service. Keep this additive and idempotent so a Railway deploy can start
    // against an existing database without requiring a destructive migration.
    await this.pool.query(`
      ALTER TABLE IF EXISTS merchant_payment_accounts
        ADD COLUMN IF NOT EXISTS api_token_encrypted TEXT NULL;
      ALTER TABLE IF EXISTS payments
        ADD COLUMN IF NOT EXISTS merchant_payment_account_id BIGINT NULL;
    `);
  }

  async query<T extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []): Promise<QueryResult<T>> {
    if (!this.pool) {
      throw new Error('NestJS database access is not configured. Set DATABASE_URL before enabling direct modules.');
    }

    return this.pool.query<T>(text, values);
  }

  async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!this.pool) {
      throw new Error('NestJS database access is not configured. Set DATABASE_URL before enabling direct modules.');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.pool) {
      return;
    }

    try {
      await this.pool.end();
    } catch (error) {
      this.logger.warn(`Database pool shutdown failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private numberConfig(config: ConfigService, key: string, fallback: number, min: number, max: number): number {
    const value = Number(config.get<string>(key, String(fallback)));
    return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : fallback;
  }

  private booleanConfig(config: ConfigService, key: string, fallback: boolean): boolean {
    const value = config.get<string>(key);
    if (value === undefined) return fallback;
    return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
  }
}
