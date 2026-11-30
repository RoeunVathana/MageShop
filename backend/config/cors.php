<?php

$configuredOrigins = preg_split(
    '/\s*,\s*/',
    (string) env('CORS_ALLOWED_ORIGINS', implode(',', array_filter([
        env('FRONTEND_URL', 'https://tyushop.blog'),
        'https://tyushop.blog',
        'https://www.tyushop.blog',
        'https://frontend-production-97470.up.railway.app',
    ]))),
    -1,
    PREG_SPLIT_NO_EMPTY,
);
$localOrigins = filter_var(env('CORS_ALLOW_LOCAL', false), FILTER_VALIDATE_BOOLEAN)
    ? ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173', 'http://127.0.0.1:5173']
    : [];

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    // Keep CORS limited to API and Sanctum endpoints. Applying CORS to every
    // backend path unnecessarily broadens the cross-origin attack surface.
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],

    'allowed_origins' => array_values(array_unique(array_merge($configuredOrigins ?: [], $localOrigins))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Content-Type', 'Cache-Control', 'X-Requested-With', 'Authorization', 'Accept', 'Origin', 'X-XSRF-TOKEN', 'X-Session-ID', 'X-Request-ID'],

    'exposed_headers' => ['X-Request-ID', 'Retry-After', 'X-RateLimit-Limit', 'X-RateLimit-Remaining'],

    'max_age' => 86400,

    'supports_credentials' => true,

];
