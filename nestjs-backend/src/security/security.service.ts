import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DatabaseService } from '../database/database.service';

interface RequestBucket {
  count: number;
  resetAt: number;
}

interface LoginFailureWindow {
  count: number;
  firstAt: number;
}

@Injectable()
export class SecurityService {
  private readonly logger = new Logger(SecurityService.name);
  private readonly requestBuckets = new Map<string, RequestBucket>();
  private readonly loginFailures = new Map<string, LoginFailureWindow>();
  private readonly blockedIps = new Map<string, number>();
  private readonly alertDedupe = new Map<string, number>();

  constructor(private readonly database: DatabaseService, private readonly config: ConfigService) {}

  async checkRequest(ipAddress: string, path: string, method: string): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
    const ip = this.normalizeIp(ipAddress);
    const now = Date.now();
    this.cleanup(now);

    const blockedUntil = this.blockedIps.get(ip) ?? 0;
    if (blockedUntil > now) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((blockedUntil - now) / 1000)) };
    }

    if (method.toUpperCase() === 'OPTIONS') return { allowed: true, retryAfterSeconds: 0 };

    const isAuthRoute = /^\/api\/v1\/auth\/(login|register|forgot-password|verify-otp|reset-password|google)/i.test(path);
    const routeGroup = isAuthRoute ? 'auth' : method.toUpperCase() === 'GET' ? 'read' : 'write';
    const limit = isAuthRoute ? 20 : routeGroup === 'write' ? 120 : 300;
    const windowMs = 60_000;
    const key = `${routeGroup}:${ip}`;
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
    const key = `${ip}:${email.toLowerCase()}`;
    const current = this.loginFailures.get(key);
    const failure = !current || current.firstAt + 15 * 60_000 <= now
      ? { count: 1, firstAt: now }
      : { count: current.count + 1, firstAt: current.firstAt };
    this.loginFailures.set(key, failure);

    if (failure.count < 5) return;

    this.blockedIps.set(ip, now + 30 * 60_000);
    await this.alert('login_attack', ip, {
      email: this.maskEmail(email),
      failed_attempts: failure.count,
      block_minutes: 30,
    });
  }

  recordSuccessfulLogin(ipAddress: string, email: string): void {
    this.loginFailures.delete(`${this.normalizeIp(ipAddress)}:${email.toLowerCase()}`);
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
    for (const [key, until] of this.blockedIps) if (until <= now) this.blockedIps.delete(key);
    for (const [key, until] of this.alertDedupe) if (until <= now) this.alertDedupe.delete(key);
    for (const [key, failure] of this.loginFailures) if (failure.firstAt + 15 * 60_000 <= now) this.loginFailures.delete(key);
  }

  private normalizeIp(ipAddress: string): string {
    return String(ipAddress || 'unknown').replace(/^::ffff:/i, '').trim().slice(0, 100) || 'unknown';
  }

  private safePath(path: string): string {
    return String(path || '/').split('?')[0].slice(0, 160);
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
