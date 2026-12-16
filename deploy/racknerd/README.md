# RackNerd deployment and CI/CD

The production containers run from `/opt/mageshop` on RackNerd. The GitHub Actions CD workflow deploys the branch that triggered it, validates the Compose file, rebuilds the API/frontend images, runs the schema migration, and probes both public HTTPS endpoints.

## Required GitHub Actions secrets

Create these secrets in the repository's `production` environment:

- `RACKNERD_HOST`: the RackNerd server IP or hostname.
- `RACKNERD_USER`: the SSH deployment user. A dedicated non-root user with Docker access is recommended.
- `RACKNERD_SSH_KEY`: the private Ed25519 key whose public key is authorized on the server. Never commit or paste this key into chat.
- `RACKNERD_KNOWN_HOSTS`: the exact output of `ssh-keyscan -H <host>` captured after verifying the VPS fingerprint in the RackNerd console.
- `RACKNERD_PORT`: optional; use `22` when omitted.

The workflows intentionally fail closed when any required secret is missing. They require strict SSH host-key verification and never print secret values.

## Server prerequisites

The server must already contain `/opt/mageshop/deploy/racknerd/mageshop.env` with mode `600`, Docker Compose, and the Nginx/TLS configuration. The production env file is ignored by Git and must never be committed.

## Workflows

- `ci.yml` runs code quality, tests, dependency audits, and Docker build validation.
- `cd.yml` deploys pushes to `main` and `codex/preserve-empty-catalog`, plus manual dispatches.
- `self-heal.yml` probes the public site every ten minutes and can restart API/frontend containers without removing named volumes.

Railway-specific deployment and watchdog actions are not used by the RackNerd workflows.
