import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DatabaseService } from '../database/database.service';
import { RedisService } from '../redis/redis.service';

interface RequestBucket {
  count: number;
  resetAt: number;
}

interface LoginFailureWindow {
  count: number;
  firstAt: number;
}

interface LoginCheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

@Injectable()
export class SecurityService {
  private readonly logger = new Logger(SecurityService.name);
  private readonly requestBuckets = new Map<string, RequestBucket>();
  private readonly loginFailures = new Map<string, LoginFailureWindow>();
  private readonly loginCooldowns = new Map<string, number>();
  private readonly alertDedupe = new Map<string, number>();

  constructor(
    private readonly database: DatabaseService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  async checkRequest(ipAddress: string, path: string, method: string): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
    const ip = this.normalizeIp(ipAddress);
    const now = Date.now();
    this.cleanup(now);

    if (method.toUpperCase() === 'OPTIONS') return { allowed: true, retryAfterSeconds: 0 };

    const isAuthRoute = /^\/api\/v1\/auth\/(login|register|forgot-password|verify-otp|reset-password|google)/i.test(path);
    const routeGroup = isAuthRoute ? 'auth' : method.toUpperCase() === 'GET' ? 'read' : 'write';
    const limit = isAuthRoute ? 20 : routeGroup === 'write' ? 120 : 300;
    const windowMs = 60_000;
    const key = `${routeGroup}:${ip}`;
    const distributedCount = this.redis.configured
      ? await this.redis.incrementWithTtl(this.rateLimitKey(routeGroup, ip), windowMs / 1000)
      : null;

    if (distributedCount !== null) {
      if (distributedCount <= limit) return { allowed: true, retryAfterSeconds: 0 };
      await this.alert('rate_limit', ip, { method: method.toUpperCase(), path: this.safePath(path), limit, window_seconds: 60 });
      return { allowed: false, retryAfterSeconds: 60 };
    }

    const current = this.requestBuckets.get(key);
    const bucket = !current || current.resetAt <= now
      ? { count: 1, resetAt: now + windowMs }
      : { count: current.count + 1, resetAt: current.resetAt };
    this.requestBuckets.set(key, bucket);

    if (bucket.count <= limit) return { allowed: true, retryAfterSeconds: 0 };

    await this.alert('rate_limit', ip, { method: method.toUpperCase(), path: this.safePath(path), limit, window_seconds: 60 });
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }

  async recordFailedLogin(ipAddress: string, email: string): Promise<void> {
    const ip = this.normalizeIp(ipAddress);
    const now = Date.now();
    const normalizedEmail = this.normalizeLoginEmail(email);
    const key = this.loginKey(ip, normalizedEmail);

    if (this.redis.configured) {
      const distributedCount = await this.redis.incrementWithTtl(this.loginFailureKey(ip, normalizedEmail), 15 * 60);
      if (distributedCount !== null) {
        if (distributedCount < 5) return;

        const cooldownSeconds = this.loginCooldownSeconds(distributedCount);
        await this.redis.set(
          this.loginCooldownKey(ip, normalizedEmail),
          String(now + cooldownSeconds * 1000),
          cooldownSeconds + 60,
        );
        await this.alert('login_cooldown', ip, {
          email: this.maskEmail(normalizedEmail),
          failed_attempts: distributedCount,
          cooldown_seconds: cooldownSeconds,
        });
        return;
      }
    }

    const current = this.loginFailures.get(key);
    const failure = !current || current.firstAt + 15 * 60_000 <= now
      ? { count: 1, firstAt: now }
      : { count: current.count + 1, firstAt: current.firstAt };
    this.loginFailures.set(key, failure);

    if (failure.count < 5) return;

    const cooldownSeconds = this.loginCooldownSeconds(failure.count);
    this.loginCooldowns.set(key, now + cooldownSeconds * 1000);
    await this.alert('login_cooldown', ip, {
      email: this.maskEmail(normalizedEmail),
      failed_attempts: failure.count,
      cooldown_seconds: cooldownSeconds,
    });
  }

  recordSuccessfulLogin(ipAddress: string, email: string): void {
    const ip = this.normalizeIp(ipAddress);
    const normalizedEmail = this.normalizeLoginEmail(email);
    const key = this.loginKey(ip, normalizedEmail);
    this.loginFailures.delete(key);
    this.loginCooldowns.delete(key);
    if (this.redis.configured) {
      void this.redis.del(this.loginFailureKey(ip, normalizedEmail));
      void this.redis.del(this.loginCooldownKey(ip, normalizedEmail));
    }
  }

  async checkLoginCooldown(ipAddress: string, email: string): Promise<LoginCheckResult> {
    const ip = this.normalizeIp(ipAddress);
    const normalizedEmail = this.normalizeLoginEmail(email);
    const key = this.loginKey(ip, normalizedEmail);
    const now = Date.now();
    const localCooldownUntil = this.loginCooldowns.get(key) ?? 0;
    const distributedCooldownUntil = this.redis.configured
      ? Number(await this.redis.get(this.loginCooldownKey(ip, normalizedEmail)) || 0)
      : 0;
    const cooldownUntil = Math.max(
      localCooldownUntil,
      Number.isFinite(distributedCooldownUntil) ? distributedCooldownUntil : 0,
    );

    if (cooldownUntil > now) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((cooldownUntil - now) / 1000)),
      };
    }

    if (localCooldownUntil > 0) this.loginCooldowns.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  private async alert(event: string, ipAddress: string, details: Record<string, unknown>): Promise<void> {
    const dedupeKey = `${event}:${ipAddress}`;
    const now = Date.now();
    const previous = this.alertDedupe.get(dedupeKey) ?? 0;
    if (previous > now) return;
    this.alertDedupe.set(dedupeKey, now + 10 * 60_000);

    const token = await this.setting('telegram_bot_token', this.config.get<string>('TELEGRAM_BOT_TOKEN', ''));
    const chatId = await this.setting('telegram_admin_chat_id', this.config.get<string>('TELEGRAM_ADMIN_CHAT_ID', ''));
    if (!token || !chatId || this.isPlaceholder(token) || this.isPlaceholder(chatId)) return;

    const detailLines = Object.entries(details).map(([key, value]) => `${key}: ${String(value)}`).join('\n');
    const message = ['🚨 TYUSHOP Security Alert', `event: ${event}`, `ip: ${ipAddress}`, `time: ${new Date().toISOString()}`, detailLines].filter(Boolean).join('\n');

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8_000);
      try {
        const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: message }),
          signal: controller.signal,
        });
        const body = await response.json().catch(() => ({})) as { ok?: boolean };
        if (!response.ok || body.ok === false) this.logger.warn(`Security Telegram alert failed with HTTP ${response.status}.`);
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      this.logger.warn(`Security Telegram alert unavailable: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private async setting(key: string, fallback: string): Promise<string> {
    try {
      const result = await this.database.query<{ setting_value: string | null }>('SELECT setting_value FROM store_settings WHERE setting_key=$1 LIMIT 1', [key]);
      return result.rows[0]?.setting_value || fallback;
    } catch {
      return fallback;
    }
  }

  private cleanup(now: number): void {
    for (const [key, bucket] of this.requestBuckets) if (bucket.resetAt <= now) this.requestBuckets.delete(key);
    for (const [key, until] of this.loginCooldowns) if (until <= now) this.loginCooldowns.delete(key);
    for (const [key, until] of this.alertDedupe) if (until <= now) this.alertDedupe.delete(key);
    for (const [key, failure] of this.loginFailures) if (failure.firstAt + 15 * 60_000 <= now) this.loginFailures.delete(key);
  }

  private normalizeIp(ipAddress: string): string {
    return String(ipAddress || 'unknown').replace(/^::ffff:/i, '').trim().slice(0, 100) || 'unknown';
  }

  private safePath(path: string): string {
    return String(path || '/').split('?')[0].slice(0, 160);
  }

  private rateLimitKey(routeGroup: string, ipAddress: string): string {
    return `tyushop:security:rate:${routeGroup}:${ipAddress}`;
  }

  private loginFailureKey(ipAddress: string, email: string): string {
    return `tyushop:security:login-failure:${ipAddress}:${email.toLowerCase()}`;
  }

  private loginCooldownKey(ipAddress: string, email: string): string {
    return `tyushop:security:login-cooldown:${ipAddress}:${email.toLowerCase()}`;
  }

  private loginKey(ipAddress: string, email: string): string {
    return `${ipAddress}:${email}`;
  }

  private normalizeLoginEmail(email: string): string {
    const normalized = String(email || '').trim().toLowerCase().slice(0, 255);
    return normalized || '__invalid__';
  }

  private loginCooldownSeconds(failedAttempts: number): number {
    // Failure five starts a 10-second cooldown; every later failure adds
    // another 10 seconds, capped at one hour.
    return Math.min(3_600, Math.max(10, (failedAttempts - 4) * 10));
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!local || !domain) return 'unknown';
    return `${local.slice(0, 1)}***@${domain}`;
  }

  private isPlaceholder(value: string): boolean {
    return /^(TELEGRAM_|CHANGE_ME|your[-_]|replace[-_])/i.test(value.trim());
  }
}
