import { ConflictException, Injectable, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';

import { DatabaseService } from '../database/database.service';
import { SecurityService } from '../security/security.service';
import type { AuthUser } from './auth.types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  phone_number: string | null;
  avatar_url: string | null;
  address: string | null;
  password: string;
  loyalty_points: number | string | null;
  status: string;
  email_verified_at: Date | string | null;
}

interface RoleRow {
  id: number;
  name: string;
  slug: string;
}

interface PermissionRow {
  id: number;
  name: string;
  slug: string;
}

interface TokenRow {
  id: number;
  user_id: number;
  token: string;
  last_used_at: Date | string | null;
  expires_at: Date | string | null;
}

// Always perform a bcrypt comparison, even when an email is unknown, so login
// timing does not reveal whether an account exists.
const DUMMY_PASSWORD_HASH = '$2b$12$hCjDWTi.IvJcN3AVeKjQ9O0Kt9sQmagnCh8jf7NKEZshXyQe51.R.';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly security: SecurityService,
    private readonly config: ConfigService,
  ) {}

  async register(payload: Record<string, unknown>): Promise<{ token: string; user: AuthUser }> {
    const name = this.requiredString(payload.name, 'name', 100);
    const email = this.email(payload.email);
    const password = this.password(payload.password);
    const phone = this.optionalString(payload.phone_number, 30);

    const duplicate = await this.database.query<{ id: number }>(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1) OR ($2::text IS NOT NULL AND phone_number = $2) LIMIT 1',
      [email, phone],
    );
    if (duplicate.rows.length) {
      throw new ConflictException({
        status: 'error',
        message: 'The email or phone number has already been taken.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const inserted = await this.database.query<{ id: number }>(`
      INSERT INTO users (name, email, phone_number, password, status, loyalty_points, email_verified_at, created_at, updated_at)
      VALUES ($1, $2, $3, $4, 'active', 0, NOW(), NOW(), NOW())
      RETURNING id
    `, [name.trim(), email, phone, passwordHash]);

    const userId = inserted.rows[0]?.id;
    if (!userId) throw new Error('User registration did not return an ID.');
    await this.attachCustomerRole(userId);

    const user = await this.findUser(userId);
    const token = await this.createToken(userId);
    return { token, user };
  }

  async login(payload: Record<string, unknown>, ipAddress = 'unknown'): Promise<{ token: string; user: AuthUser }> {
    const email = this.email(payload.email);
    const password = this.requiredString(payload.password, 'password', 255);
    const result = await this.database.query<UserRow>(
      'SELECT id, name, email, phone_number, avatar_url, address, password, loyalty_points, status, email_verified_at FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email],
    );
    const user = result.rows[0];
    const compatibleHash = user?.password?.startsWith('$2y$')
      ? `$2a$${user.password.slice(4)}`
      : user?.password;
    const passwordMatches = await bcrypt.compare(password, compatibleHash || DUMMY_PASSWORD_HASH);
    if (!user || user.status !== 'active' || !compatibleHash || !passwordMatches) {
      await this.security.recordFailedLogin(ipAddress, email);
      throw new UnauthorizedException({ status: 'error', message: 'These credentials do not match our records.' });
    }

    this.security.recordSuccessfulLogin(ipAddress, email);
    return { token: await this.createToken(user.id), user: await this.findUser(user.id) };
  }

  async me(userId: number): Promise<AuthUser> {
    return this.findUser(userId);
  }

  async updateProfile(userId: number, payload: Record<string, unknown>): Promise<AuthUser> {
    const current = await this.userForMutation(userId);
    const name = this.requiredString(payload.name, 'name', 255);
    const email = this.email(payload.email);
    const phone = this.optionalProfileString(payload.phone_number, 'phone_number', 50);
    const avatarUrl = this.optionalProfileString(payload.avatar_url, 'avatar_url', 2048);
    const address = this.optionalProfileString(payload.address, 'address', 1000);
    const newPassword = payload.new_password === undefined || payload.new_password === null || String(payload.new_password) === ''
      ? undefined
      : this.profilePassword(payload.new_password, 'new_password');

    const duplicate = await this.database.query<{ id: number; email: string | null; phone_number: string | null }>(`
      SELECT id, email, phone_number
      FROM users
      WHERE id <> $1
        AND (LOWER(email) = LOWER($2) OR ($3::text IS NOT NULL AND phone_number = $3))
      LIMIT 1
    `, [userId, email, phone ?? null]);
    if (duplicate.rows[0]) {
      const errors: Record<string, string[]> = {};
      if (duplicate.rows[0].email?.toLowerCase() === email.toLowerCase()) errors.email = ['The email has already been taken.'];
      if (phone && duplicate.rows[0].phone_number === phone) errors.phone_number = ['The phone number has already been taken.'];
      throw new UnprocessableEntityException({ status: 'error', message: 'The given data was invalid.', errors });
    }

    let passwordHash = current.password;
    if (newPassword !== undefined) {
      const currentPassword = this.requiredString(payload.current_password, 'current_password', 255);
      const compatibleHash = current.password.startsWith('$2y$') ? `$2a$${current.password.slice(4)}` : current.password;
      if (!(await bcrypt.compare(currentPassword, compatibleHash))) {
        throw new UnprocessableEntityException({
          status: 'error',
          message: 'Current password is incorrect.',
          errors: { current_password: ['The provided current password does not match your account password.'] },
        });
      }
      passwordHash = await bcrypt.hash(newPassword, 12);
    }

    await this.database.query(`
      UPDATE users
      SET name = $1, email = $2, phone_number = $3, avatar_url = $4,
          address = $5, password = $6, updated_at = NOW()
      WHERE id = $7
    `, [
      name,
      email,
      phone === undefined ? current.phone_number : phone,
      avatarUrl === undefined ? current.avatar_url : avatarUrl,
      address === undefined ? current.address : address,
      passwordHash,
      userId,
    ]);

    return this.findUser(userId);
  }

  async updatePassword(userId: number, payload: Record<string, unknown>): Promise<void> {
    const current = await this.userForMutation(userId);
    const currentPassword = this.requiredString(payload.current_password, 'current_password', 255);
    const newPassword = this.profilePassword(payload.new_password, 'new_password');
    const confirmation = this.requiredString(payload.new_password_confirmation, 'new_password_confirmation', 255);
    if (newPassword !== confirmation) {
      throw new UnprocessableEntityException({
        status: 'error',
        message: 'The password confirmation does not match.',
        errors: { new_password: ['The password confirmation does not match.'] },
      });
    }

    const compatibleHash = current.password.startsWith('$2y$') ? `$2a$${current.password.slice(4)}` : current.password;
    if (!(await bcrypt.compare(currentPassword, compatibleHash))) {
      throw new UnprocessableEntityException({
        status: 'error',
        message: 'Current password is incorrect.',
        errors: { current_password: ['The provided current password does not match.'] },
      });
    }

    await this.database.query('UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2', [await bcrypt.hash(newPassword, 12), userId]);
  }

  hasAnyRole(user: AuthUser, roles: readonly string[]): boolean {
    const expected = new Set(roles.map((role) => role.toUpperCase()));
    return user.roles.some((role) => expected.has(role.name.toUpperCase()) || expected.has(role.slug.toUpperCase()));
  }

  hasPermission(user: AuthUser, permission: string): boolean {
    const expected = permission.trim().toLowerCase();
    return user.roles.some((role) => (role.permissions ?? []).some((item) => item.slug.trim().toLowerCase() === expected));
  }

  async authenticate(authorization: string | undefined, cookieToken?: string): Promise<{ userId: number; tokenId: number } | null> {
    const value = authorization?.trim() || (cookieToken ? `Bearer ${cookieToken.trim()}` : '');
    if (!/^Bearer\s+[^|]+\|.+$/i.test(value)) return null;
    const [, plainToken] = value.split(/\s+/, 2);
    const [tokenId, secret] = plainToken.split('|', 2);
    if (!/^\d+$/.test(tokenId) || !secret) return null;

    const tokenHash = createHash('sha256').update(secret).digest('hex');
    const result = await this.database.query<TokenRow>(`
      SELECT id, tokenable_id AS user_id, token, last_used_at, expires_at
      FROM personal_access_tokens
      WHERE id = $1 AND token = $2
        AND (expires_at IS NULL OR expires_at > NOW())
      LIMIT 1
    `, [Number(tokenId), tokenHash]);
    const token = result.rows[0];
    if (!token) return null;

    // Tokens issued before expiry support was enabled have a NULL expires_at.
    // Keep those existing sessions usable, then assign the configured TTL so
    // checkout does not log a valid customer out on the first request.
    if (!token.expires_at) {
      await this.database.query(`
        UPDATE personal_access_tokens
        SET expires_at = NOW() + ($2::int * INTERVAL '1 day'), updated_at = NOW()
        WHERE id = $1 AND expires_at IS NULL
      `, [token.id, this.tokenTtlDays()]);
    }

    const lastUsedAt = token.last_used_at ? new Date(token.last_used_at).getTime() : 0;
    if (!Number.isFinite(lastUsedAt) || Date.now() - lastUsedAt >= 5 * 60 * 1000) {
      await this.database.query(
        `UPDATE personal_access_tokens
         SET last_used_at = NOW(), updated_at = NOW()
         WHERE id = $1 AND (last_used_at IS NULL OR last_used_at < NOW() - INTERVAL '5 minutes')`,
        [token.id],
      );
    }
    return { userId: token.user_id, tokenId: token.id };
  }

  async revokeToken(tokenId: number | undefined): Promise<void> {
    if (tokenId) await this.database.query('DELETE FROM personal_access_tokens WHERE id = $1', [tokenId]);
  }

  async revokeOtherTokens(userId: number, currentTokenId: number | undefined): Promise<void> {
    if (currentTokenId) {
      await this.database.query('DELETE FROM personal_access_tokens WHERE tokenable_id = $1 AND id <> $2', [userId, currentTokenId]);
    } else {
      await this.database.query('DELETE FROM personal_access_tokens WHERE tokenable_id = $1', [userId]);
    }
  }

  async findUser(userId: number): Promise<AuthUser> {
    const result = await this.database.query<UserRow>(`
      SELECT id, name, email, phone_number, avatar_url, address, password,
             loyalty_points, status, email_verified_at
      FROM users WHERE id = $1 LIMIT 1
    `, [userId]);
    const user = result.rows[0];
    if (!user) throw new UnauthorizedException({ status: 'error', message: 'Unauthenticated.' });

    const roles = await this.database.query<RoleRow>(`
      SELECT r.id, r.name, r.slug
      FROM roles r
      INNER JOIN role_user ru ON ru.role_id = r.id
      WHERE ru.user_id = $1
      ORDER BY r.id
    `, [userId]);

    const permissions = await this.database.query<PermissionRow>(`
      SELECT DISTINCT p.id, p.name, p.slug
      FROM permissions p
      INNER JOIN role_permissions rp ON rp.permission_id = p.id
      INNER JOIN role_user ru ON ru.role_id = rp.role_id
      WHERE ru.user_id = $1
      ORDER BY p.id
    `, [userId]);
    const permissionList = permissions.rows;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone_number: user.phone_number,
      avatar_url: user.avatar_url,
      address: user.address,
      loyalty_points: Number(user.loyalty_points ?? 0),
      status: user.status,
      email_verified_at: user.email_verified_at,
      roles: roles.rows.map((role) => ({ ...role, permissions: permissionList })),
    };
  }

  private async userForMutation(userId: number): Promise<UserRow> {
    const result = await this.database.query<UserRow>(`
      SELECT id, name, email, phone_number, avatar_url, address, password,
             loyalty_points, status, email_verified_at
      FROM users WHERE id = $1 LIMIT 1
    `, [userId]);
    const user = result.rows[0];
    if (!user) throw new UnauthorizedException({ status: 'error', message: 'Unauthenticated.' });
    return user;
  }

  async createToken(userId: number, name = 'auth-token'): Promise<string> {
    const secret = randomBytes(30).toString('hex');
    const tokenHash = createHash('sha256').update(secret).digest('hex');
    const ttlDays = this.tokenTtlDays();
    const inserted = await this.database.query<{ id: number }>(`
      INSERT INTO personal_access_tokens (tokenable_type, tokenable_id, name, token, abilities, expires_at, created_at, updated_at)
      VALUES ('App\\Models\\User', $1, $3, $2, '["*"]', NOW() + ($4::int * INTERVAL '1 day'), NOW(), NOW())
      RETURNING id
    `, [userId, tokenHash, name, ttlDays]);
    return `${inserted.rows[0]?.id}|${secret}`;
  }

  private tokenTtlDays(): number {
    const configuredTtl = Number(this.config.get<string>('AUTH_TOKEN_TTL_DAYS', '30'));
    return Number.isFinite(configuredTtl) ? Math.min(365, Math.max(1, Math.floor(configuredTtl))) : 30;
  }

  async attachCustomerRole(userId: number): Promise<void> {
    const role = await this.database.query<{ id: number }>(
      "SELECT id FROM roles WHERE LOWER(slug) = 'customer' OR UPPER(name) = 'CUSTOMER' ORDER BY id LIMIT 1",
    );
    if (role.rows[0]) {
      await this.database.query(
        'INSERT INTO role_user (user_id, role_id, created_at, updated_at) VALUES ($1, $2, NOW(), NOW()) ON CONFLICT DO NOTHING',
        [userId, role.rows[0].id],
      );
    }
  }

  private requiredString(value: unknown, field: string, maxLength: number): string {
    const text = value === null || value === undefined ? '' : String(value).trim();
    if (!text || text.length > maxLength) {
      throw new UnprocessableEntityException({ status: 'error', message: `The ${field} field is invalid.` });
    }
    return text;
  }

  private optionalString(value: unknown, maxLength: number): string | null {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    return this.requiredString(value, 'phone_number', maxLength);
  }

  private email(value: unknown): string {
    const email = this.requiredString(value, 'email', 255).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw new UnprocessableEntityException({ status: 'error', message: 'The email must be a valid email address.' });
    }
    return email;
  }

  private password(value: unknown): string {
    const password = this.requiredString(value, 'password', 255);
    if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      throw new UnprocessableEntityException({ status: 'error', message: 'The password must be at least 12 characters and include uppercase, lowercase, a number, and a symbol.' });
    }
    return password;
  }

  private profilePassword(value: unknown, field: string): string {
    const password = this.requiredString(value, field, 255);
    if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      throw new UnprocessableEntityException({ status: 'error', message: `The ${field} field must be at least 12 characters and include uppercase, lowercase, a number, and a symbol.` });
    }
    return password;
  }

  private optionalProfileString(value: unknown, field: string, maxLength: number): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || String(value).trim() === '') return null;
    const text = String(value).trim();
    if (text.length > maxLength) {
      throw new UnprocessableEntityException({ status: 'error', message: `The ${field} field is invalid.` });
    }
    return text;
  }
}
