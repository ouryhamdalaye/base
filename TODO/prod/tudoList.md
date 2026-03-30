# Prod P1 Security TODO

- Read and track: `docs/security/AUTH-SECURITY-IMPLEMENTATION.md`
- Add Sentry (frontend + backend) with auth error tagging.
- Fix backend e2e runner (Better Auth ESM/CJS compatibility) so `test:e2e` is green.
- Add HTTP auth e2e tests:
  - failed sign-ins -> `429`
  - production sign-in blocked until verification
  - reset endpoint invalid token
  - session invalidation across two live sessions
- Add stronger anti-abuse controls:
  - per-account/email throttling
  - progressive lockout/backoff
  - alerting for repeated auth abuse
- Lock down `/docs` in production (disable or protect).
- Add backend RBAC enforcement for admin routes.
- GCP Secret Manager as P1 enhancement if you want central secret governance
- Write /apps/back/test/rbac.e2e-spec.ts tests