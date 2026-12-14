# Serverless runtime profile

MageShop can run on a provider that supports serverless sleep/wake, such as
Railway Serverless. The API remains a normal NestJS HTTP service; the platform
stops the idle container and starts it again when a request arrives.

## Required API variables

```env
SERVERLESS_MODE=true
DB_POOL_MIN=0
DB_POOL_MAX=5
DB_IDLE_TIMEOUT_MS=5000
DB_KEEP_ALIVE=false
DB_SCHEMA_SYNC_ON_BOOT=false
```

When serverless mode is enabled, configure an external S3-compatible bucket
with `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET`, and the related
endpoint/region variables. Local filesystems are ephemeral in a serverless
container, so media uploads are rejected unless durable object storage is
available.

Run database migrations as a deployment step or one-off job. Do not run
`migrate:fresh`, seed demo data, or perform schema changes on every cold boot.

## Railway setup

1. Deploy the NestJS API with `nestjs-backend/railway.json` and `/up` as the
   healthcheck.
2. Set the variables above in the API service.
3. In the API service, open **Settings → Deploy → Serverless** and enable it.
4. Keep PostgreSQL and Redis as managed services and use their private URLs.
5. Deploy once after enabling the setting; Railway applies Serverless to the
   newly created container.

The current RackNerd Compose deployment keeps `SERVERLESS_MODE=false`, so this
profile can be introduced without changing the existing production runtime.
