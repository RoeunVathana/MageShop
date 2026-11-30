import { Body, Controller, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';

import { AuthService } from './auth.service';
import { AuthRecoveryService } from './auth-recovery.service';
import type { AuthenticatedRequest } from './auth.types';
import { SanctumGuard } from './sanctum.guard';

@Controller('api/v1/auth')
export class AuthController {
  private readonly sessionCookie = 'tyushop_session';

  constructor(private readonly auth: AuthService, private readonly recovery: AuthRecoveryService) {}

  @Post('register')
  async register(@Body() body: Record<string, unknown>, @Res({ passthrough: true }) response: Response): Promise<Record<string, unknown>> {
    const result = await this.auth.register(body);
    this.setSessionCookie(response, result.token);
    return {
      status: 'success',
      message: 'Registration completed successfully.',
      data: { user: result.user },
    };
  }

  @Post('login')
  async login(@Body() body: Record<string, unknown>, @Req() request: Request, @Res({ passthrough: true }) response: Response): Promise<Record<string, unknown>> {
    // Use Express's trusted proxy resolution rather than accepting a raw client header.
    const ipAddress = request.ip || request.socket.remoteAddress || 'unknown';
    const result = await this.auth.login(body, ipAddress);
    this.setSessionCookie(response, result.token);
    return {
      status: 'success',
      message: 'Authenticated successfully.',
      data: { user: result.user },
    };
  }

  @Post('forgot-password')
  async forgotPassword(@Body() body: Record<string, unknown>): Promise<Record<string, string>> {
    await this.recovery.requestPasswordOtp(body.email);
    return { status: 'success', message: 'If this email is registered, a 6-digit recovery code has been sent.' };
  }

  @Post('verify-otp')
  async verifyOtp(@Body() body: Record<string, unknown>): Promise<Record<string, unknown>> {
    const resetToken = await this.recovery.verifyPasswordOtp(body.email, body.otp);
    return { status: 'success', message: 'Verification code confirmed.', data: { reset_token: resetToken } };
  }

  @Post('reset-password')
  async resetPassword(@Body() body: Record<string, unknown>): Promise<Record<string, string>> {
    await this.recovery.resetPassword(body.email, body.reset_token, body.password);
    return { status: 'success', message: 'Your password has been reset successfully. Please log in with your new password.' };
  }

  @Get('google/redirect')
  async googleRedirect(@Req() request: Request, @Res() response: Response): Promise<void> {
    try {
      const url = await this.recovery.googleRedirect();
      if (this.wantsJson(request)) response.json({ url });
      else response.redirect(url);
    } catch (error) {
      this.googleFailure(request, response, error);
    }
  }

  @Get('google/callback')
  async googleCallback(@Req() request: Request, @Res() response: Response): Promise<void> {
    try {
      const result = await this.recovery.googleCallback(request.query.code);
      this.setSessionCookie(response, result.token);
      if (this.wantsJson(request)) {
        response.json({ status: 'success', data: { user: result.user } });
        return;
      }
      const frontend = (process.env.FRONTEND_URL || 'https://tyushop.blog').replace(/\/$/, '');
      response.redirect(`${frontend}/login#google=1`);
    } catch (error) {
      this.googleFailure(request, response, error);
    }
  }

  @Post('google/firebase')
  async googleFirebase(@Body() body: Record<string, unknown>, @Res({ passthrough: true }) response: Response): Promise<Record<string, unknown>> {
    const data = await this.recovery.firebaseGoogle(body);
    this.setSessionCookie(response, data.token);
    return { status: 'success', message: 'Authenticated successfully with Google.', data: { user: data.user } };
  }

  @Get('me')
  @UseGuards(SanctumGuard)
  async me(@Req() request: AuthenticatedRequest): Promise<Record<string, unknown>> {
    return {
      status: 'success',
      data: { user: await this.auth.me(request.authUserId as number) },
    };
  }

  @Put('profile')
  @UseGuards(SanctumGuard)
  async updateProfilePut(@Body() body: Record<string, unknown>, @Req() request: AuthenticatedRequest): Promise<Record<string, unknown>> {
    return this.profileResponse(body, request);
  }

  @Post('profile')
  @UseGuards(SanctumGuard)
  async updateProfilePost(@Body() body: Record<string, unknown>, @Req() request: AuthenticatedRequest): Promise<Record<string, unknown>> {
    return this.profileResponse(body, request);
  }

  private async profileResponse(body: Record<string, unknown>, request: AuthenticatedRequest): Promise<Record<string, unknown>> {
    const changedPassword = body.new_password !== undefined && String(body.new_password ?? '').trim() !== '';
    const user = await this.auth.updateProfile(request.authUserId as number, body);
    if (changedPassword) await this.auth.revokeOtherTokens(request.authUserId as number, request.authTokenId);
    return {
      status: 'success',
      message: 'Profile updated successfully.',
      data: { user },
    };
  }

  @Put('password')
  @UseGuards(SanctumGuard)
  async updatePassword(@Body() body: Record<string, unknown>, @Req() request: AuthenticatedRequest): Promise<Record<string, string>> {
    await this.auth.updatePassword(request.authUserId as number, body);
    await this.auth.revokeOtherTokens(request.authUserId as number, request.authTokenId);
    return { status: 'success', message: 'Password updated successfully.' };
  }

  @Post('logout')
  @UseGuards(SanctumGuard)
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response): Promise<Record<string, string>> {
    await this.auth.revokeToken(request.authTokenId);
    this.clearSessionCookie(response);
    return { status: 'success', message: 'Logged out successfully. Session invalidated.' };
  }

  @Post('logout-all')
  @UseGuards(SanctumGuard)
  async logoutAll(@Req() request: AuthenticatedRequest): Promise<Record<string, string>> {
    await this.auth.revokeOtherTokens(request.authUserId as number, request.authTokenId);
    return { status: 'success', message: 'Successfully terminated all other active sessions.' };
  }

  private wantsJson(request: Request): boolean {
    const accept = String(request.headers.accept ?? '');
    return accept.includes('application/json') || request.query.format === 'json';
  }

  private setSessionCookie(response: Response, token: string): void {
    response.cookie(this.sessionCookie, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }

  private clearSessionCookie(response: Response): void {
    response.clearCookie(this.sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
  }

  private googleFailure(request: Request, response: Response, error: unknown): void {
    const message = error instanceof Error ? error.message : 'Google authentication failed.';
    if (this.wantsJson(request)) {
      response.status(400).json({ status: 'error', message });
      return;
    }
    const frontend = (process.env.FRONTEND_URL || 'https://tyushop.blog').replace(/\/$/, '');
    response.redirect(`${frontend}/login?error=${encodeURIComponent(message)}`);
  }
}
