import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { configureApiApp } from '../src/app-setup';
import { AppModule } from '../src/app.module';

/**
 * User role management API e2e tests.
 * - Unauthenticated requests must receive 401.
 * - Authenticated tests (403/200/404/409) require session fixtures and are skipped.
 */
describe('User role management (e2e)', () => {
  let app: INestApplication<App>;
  const dummyUserId = '00000000-0000-0000-0000-000000000001';
  const dummyRoleId = '00000000-0000-0000-0000-000000000002';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({
      bodyParser: false,
    });
    configureApiApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated GET /admin/users/:id/roles with 401', async () => {
    const res = await request(app.getHttpServer()).get(
      `/admin/users/${dummyUserId}/roles`,
    );
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated POST /admin/users/:id/roles with 401', async () => {
    const res = await request(app.getHttpServer())
      .post(`/admin/users/${dummyUserId}/roles`)
      .send({ roleId: dummyRoleId });
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated DELETE /admin/users/:id/roles/:roleId with 401', async () => {
    const res = await request(app.getHttpServer()).delete(
      `/admin/users/${dummyUserId}/roles/${dummyRoleId}`,
    );
    expect(res.status).toBe(401);
  });

  it.skip('allows super_admin to get user roles (200)', async () => {
    // TODO: create session for super_admin, GET /admin/users/:id/roles, expect 200
  });

  it.skip('rejects non-admin user with 403 on GET user roles', async () => {
    // TODO: create session for non-admin, GET /admin/users/:id/roles, expect 403
  });

  it.skip('returns 404 when user not found', async () => {
    // TODO: create session for admin, GET /admin/users/non-existent-id/roles, expect 404
  });

  it.skip('admin cannot assign super_admin (403)', async () => {
    // TODO: create session for admin, POST with roleId of super_admin, expect 403
  });
});
