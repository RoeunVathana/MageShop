<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\Role;
use App\Models\User;
use App\Services\Auth\GoogleAuthService;
use App\Services\Auth\PasswordResetOtpService;
use App\Services\Security\SecurityLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    /**
     * Customer registration.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'phone_number' => ['nullable', 'string', 'max:30', 'unique:users,phone_number'],
            'password' => ['required', 'string', Password::min(12)->mixedCase()->numbers()->symbols()],
        ]);

        $phoneNumber = !empty($validated['phone_number']) ? trim($validated['phone_number']) : null;

        try {
            // Find default customer role
            $customerRole = Role::where('slug', 'customer')->orWhere('name', 'CUSTOMER')->first();
            if (!$customerRole) {
                $customerRole = Role::create([
                    'slug' => 'customer',
                    'name' => 'CUSTOMER',
                    'description' => 'Standard customer',
                ]);
            }

            // Create user (password is automatically hashed via User cast with bcrypt)
            $user = User::create([
                'name' => trim($validated['name']),
                'email' => strtolower(trim($validated['email'])),
                'phone_number' => $phoneNumber,
                'password' => $validated['password'],
                'status' => 'active',
                'loyalty_points' => 0,
                'email_verified_at' => now(),
            ]);

            // Attach customer role
            if ($customerRole) {
                $user->roles()->syncWithoutDetaching([$customerRole->id]);
            }

            // Security audit log (never crash registration flow)
            try {
                SecurityLogService::log('AUTH_REGISTRATION_SUCCESS', $user->id, [
                    'email' => $user->email,
                    'ip' => $request->ip(),
                ]);
            } catch (\Throwable $secEx) {
                error_log('[SECURITY_AUDIT_LOG_ERROR] ' . $secEx->getMessage());
            }

            // Sanctum personal access token (fail-safe)
            $token = null;
            try {
                $token = $user->createToken('auth-token')->plainTextToken;
            } catch (\Throwable $tokenEx) {
                error_log('[SANCTUM_TOKEN_ERROR] ' . $tokenEx->getMessage());
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Registration completed successfully.',
                'data' => [
                    'token' => $token,
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'phone_number' => $user->phone_number,
                        'status' => $user->status,
                        'roles' => $user->roles()->select('roles.id', 'roles.name', 'roles.slug')->get(),
                    ],
                ],
            ], 201);
        } catch (\Illuminate\Validation\ValidationException $valEx) {
            throw $valEx;
        } catch (\Throwable $e) {
            error_log('[AUTH_REGISTER_FATAL] ' . $e->getMessage() . ' at ' . $e->getFile() . ':' . $e->getLine());
            throw $e;
        }
    }

    /**
     * Authenticate user via Sanctum cookie-based session with brute-force protection.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $user = $request->authenticate();

        // Regenerate session ID to mitigate session fixation attacks
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Authenticated successfully.',
            'data' => [
                'token' => $token,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone_number' => $user->phone_number,
                    'avatar_url' => $user->avatar_url,
                    'address' => $user->address,
                    'loyalty_points' => $user->loyalty_points ?? 0,
                    'status' => $user->status,
                    'roles' => $user->roles()->select('roles.id', 'roles.name', 'roles.slug')->get(),
                ],
            ],
        ], 200);
    }

    /**
     * Terminate the authenticated session and purge session cookies.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            SecurityLogService::log('AUTH_LOGOUT', $user->id);

            // Revoke Sanctum tokens if a persistent personal access token is used
            if (method_exists($user, 'currentAccessToken') && $user->currentAccessToken() instanceof PersonalAccessToken) {
                $user->currentAccessToken()->delete();
            }
        }

        // Invalidate web session and regenerate CSRF token
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Logged out successfully. Session invalidated.',
        ], 200);
    }

    /**
     * Invalidate all other active sessions/devices for the authenticated user.
     */
    public function logoutAllDevices(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        // Clear all session records in the database except the current one
        if (config('session.driver') === 'database' && $request->hasSession()) {
            $currentSessionId = $request->session()->getId();
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->where('id', '!=', $currentSessionId)
                ->delete();
        }

        // Also revoke all other Sanctum personal access tokens if any exist
        if (method_exists($user, 'tokens')) {
            $currentToken = $user->currentAccessToken();
            $currentTokenId = $currentToken ? $currentToken->id : null;
            if ($currentTokenId) {
                $user->tokens()->where('id', '!=', $currentTokenId)->delete();
            } else {
                $user->tokens()->delete();
            }
        }

        SecurityLogService::log('AUTH_LOGOUT_ALL_DEVICES', $user->id);

        return response()->json([
            'status' => 'success',
            'message' => 'Successfully terminated all other active sessions.',
        ], 200);
    }

    /**
     * Return authenticated user profile and roles (sanitized).
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone_number' => $user->phone_number,
                    'avatar_url' => $user->avatar_url,
                    'address' => $user->address,
                    'loyalty_points' => $user->loyalty_points ?? 0,
                    'status' => $user->status,
                    'email_verified_at' => $user->email_verified_at,
                    'roles' => $user->roles()->select('roles.id', 'roles.name', 'roles.slug')->with('permissions:permissions.id,permissions.name,permissions.slug')->get(),
                ],
            ],
        ], 200);
    }

    /**
     * Update the authenticated user's own profile (Available for ALL users, admin, sellers, customers).
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthenticated.',
            ], 401);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'phone_number' => ['nullable', 'string', 'max:50', 'unique:users,phone_number,'.$user->id],
            'avatar_url' => ['nullable', 'string', 'max:2048'],
            'address' => ['nullable', 'string', 'max:1000'],
            'current_password' => ['nullable', 'string', 'required_with:new_password'],
            'new_password' => ['nullable', 'string', Password::min(12)->mixedCase()->numbers()->symbols()],
        ]);

        // If user wants to change their password
        if (! empty($validated['new_password'])) {
            if (empty($validated['current_password']) || ! Hash::check($validated['current_password'], $user->password)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Current password is incorrect.',
                    'errors' => [
                        'current_password' => ['The provided current password does not match your account password.'],
                    ],
                ], 422);
            }

            $user->password = Hash::make($validated['new_password']);
        }

        $user->name = trim($validated['name']);
        $user->email = strtolower(trim($validated['email']));
        if (array_key_exists('phone_number', $validated)) {
            $user->phone_number = $validated['phone_number'] ? trim($validated['phone_number']) : null;
        }
        if (array_key_exists('avatar_url', $validated)) {
            $user->avatar_url = $validated['avatar_url'] ? trim($validated['avatar_url']) : null;
        }
        if (array_key_exists('address', $validated)) {
            $user->address = $validated['address'] ? trim($validated['address']) : null;
        }

        $user->save();

        SecurityLogService::log('USER_SELF_PROFILE_UPDATED', $user->id, [
            'name' => $user->name,
            'email' => $user->email,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Profile updated successfully.',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone_number' => $user->phone_number,
                    'avatar_url' => $user->avatar_url,
                    'address' => $user->address,
                    'loyalty_points' => $user->loyalty_points ?? 0,
                    'status' => $user->status,
                    'email_verified_at' => $user->email_verified_at,
                    'roles' => $user->roles()->select('roles.id', 'roles.name', 'roles.slug')->with('permissions:permissions.id,permissions.name,permissions.slug')->get(),
                ],
            ],
        ], 200);
    }

    /**
     * Upload an avatar image for the authenticated user.
     */
    public function uploadAvatar(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated.'], 401);
        }

        $request->validate([
            'avatar' => ['required', 'file', 'image', 'mimes:jpeg,png,jpg,webp,gif', 'max:5120'], // 5MB max
        ]);

        $file = $request->file('avatar');
        $ext = strtolower($file->getClientOriginalExtension() ?: ($file->guessExtension() ?? 'jpg'));
        $filename = 'avatar_' . $user->id . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $key = 'avatars/' . $filename;

        $disk = config('filesystems.disks.s3.key') ? 's3' : config('filesystems.default', 'public');
        $stream = fopen($file->getRealPath(), 'r');
        Storage::disk($disk)->put($key, $stream);
        if (is_resource($stream)) {
            fclose($stream);
        }

        $url = url("/api/v1/media/{$key}");
        if ($disk === 's3') {
            $url = Storage::disk('s3')->temporaryUrl($key, now()->addDays(7));
        }

        $user->avatar_url = $url;
        $user->save();

        SecurityLogService::log('USER_AVATAR_UPLOADED', $user->id, [
            'avatar_url' => $url,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Avatar photo uploaded successfully.',
            'data' => [
                'avatar_url' => $url,
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone_number' => $user->phone_number,
                    'avatar_url' => $user->avatar_url,
                    'address' => $user->address,
                    'loyalty_points' => $user->loyalty_points ?? 0,
                    'status' => $user->status,
                    'roles' => $user->roles()->select('roles.id', 'roles.name', 'roles.slug')->get(),
                ],
            ],
        ], 200);
    }

    /**
     * Change password for authenticated user.
     */
    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', Password::min(12)->mixedCase()->numbers()->symbols(), 'confirmed'],
        ]);

        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Current password is incorrect.',
                'errors' => [
                    'current_password' => ['The provided current password does not match.'],
                ],
            ], 422);
        }

        $user->password = Hash::make($validated['new_password']);
        $user->save();

        SecurityLogService::log('USER_PASSWORD_CHANGED', $user->id);

        return response()->json([
            'status' => 'success',
            'message' => 'Password updated successfully.',
        ], 200);
    }

    /**
     * Request 6-digit Email OTP for password recovery.
     */
    public function forgotPassword(Request $request, PasswordResetOtpService $otpService): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $otpService->sendOtp($validated['email']);

        // Return generic message to prevent account enumeration
        return response()->json([
            'status' => 'success',
            'message' => 'If this email is registered, a 6-digit recovery code has been sent.',
        ]);
    }

    /**
     * Verify 6-digit OTP code and retrieve short-lived reset token.
     */
    public function verifyOtp(Request $request, PasswordResetOtpService $otpService): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:6'],
        ]);

        $resetToken = $otpService->verifyOtp($validated['email'], $validated['otp']);

        return response()->json([
            'status' => 'success',
            'message' => 'Verification code confirmed.',
            'data' => [
                'reset_token' => $resetToken,
            ],
        ]);
    }

    /**
     * Set new password using verified reset token.
     */
    public function resetPassword(Request $request, PasswordResetOtpService $otpService): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'reset_token' => ['required', 'string', 'size:64'],
            'password' => ['required', 'string', Password::min(12)->mixedCase()->numbers()->symbols()],
        ]);

        $otpService->resetPassword($validated['email'], $validated['reset_token'], $validated['password']);

        return response()->json([
            'status' => 'success',
            'message' => 'Your password has been reset successfully. Please log in with your new password.',
        ]);
    }

    /**
     * Redirect to Google OAuth provider.
     *
     * @return JsonResponse|RedirectResponse
     */
    public function googleRedirect(GoogleAuthService $googleService)
    {
        $frontendUrl = rtrim(config('app.frontend_url') ?: env('FRONTEND_URL', 'https://tyushop.blog'), '/');

        try {
            $url = $googleService->getRedirectUrl();

            if (request()->wantsJson()) {
                return response()->json(['url' => $url]);
            }

            return redirect()->away($url);
        } catch (\Throwable $e) {
            if (request()->wantsJson()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $e->getMessage(),
                ], 400);
            }

            $msg = urlencode($e->getMessage());
            return redirect()->to("{$frontendUrl}/login?error={$msg}");
        }
    }

    /**
     * Handle Google OAuth callback.
     *
     * @return JsonResponse|RedirectResponse
     */
    public function googleCallback(Request $request, GoogleAuthService $googleService)
    {
        $frontendUrl = rtrim(config('app.frontend_url') ?: env('FRONTEND_URL', 'https://tyushop.blog'), '/');

        try {
            $result = $googleService->handleCallback($request->query('code'));

            if ($request->wantsJson()) {
                return response()->json([
                    'status' => 'success',
                    'data' => $result,
                ]);
            }

            $userJson = urlencode(json_encode($result['user']));
            return redirect()->to("{$frontendUrl}/login?token={$result['token']}&google_user={$userJson}");
        } catch (\Throwable $e) {
            if ($request->wantsJson()) {
                return response()->json([
                    'status' => 'error',
                    'message' => $e->getMessage(),
                ], 400);
            }

            $msg = urlencode($e->getMessage());
            return redirect()->to("{$frontendUrl}/login?error={$msg}");
        }
    }

    /**
     * Handle client-side Firebase Google OAuth authentication.
     */
    public function googleFirebase(Request $request, GoogleAuthService $googleService): JsonResponse
    {
        $validated = $request->validate([
            'id_token' => ['required', 'string', 'min:20'],
            'email' => ['nullable', 'string'],
            'name' => ['nullable', 'string', 'max:255'],
            'avatar' => ['nullable', 'string', 'max:2048'],
            'uid' => ['nullable', 'string', 'max:255'],
        ]);

        try {
            $result = $googleService->handleFirebaseUser(
                $validated['email'] ?? null,
                $validated['name'] ?? null,
                $validated['avatar'] ?? null,
                $validated['uid'] ?? null,
                $validated['id_token'] ?? null
            );

            return response()->json([
                'status' => 'success',
                'message' => 'Authenticated successfully with Google.',
                'data' => $result,
            ], 200);
        } catch (\Throwable $e) {
            Log::error('Firebase Google Auth error: ' . $e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage() ?: 'Firebase Google authentication failed.',
            ], 422);
        }
    }
}
