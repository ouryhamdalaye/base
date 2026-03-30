import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { configureApiApp } from '../src/app-setup';
import { AppModule } from '../src/app.module';

/**
 * RBAC e2e smoke tests.
 *
 * Ces tests supposent que la base contient :
 * - au moins un utilisateur sans rôle admin (accès admin interdit)
 * - au moins un utilisateur avec rôle "admin" ou "super_admin" (accès admin autorisé)
 *
 * Pour l’instant on se contente de vérifier la chaîne de guards (401/403/200)
 * sans créer d’utilisateurs dédiés. À affiner quand une stratégie de fixtures
 * sera en place pour les e2e.
 */
describe('RBAC admin permissions (e2e)', () => {
  let app: INestApplication<App>;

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

  it('rejects anonymous access to admin permissions matrix with 401', async () => {
    const res = await request(app.getHttpServer()).get(
      '/api/admin/permissions/matrix',
    );

    expect(res.status).toBe(401);
  });

  // NOTE: ces deux scénarios nécessitent des sessions valides.
  // Ils sont laissés "skipped" tant qu’on n’a pas d’utilisateurs de test
  // et de helper pour créer des sessions Better Auth en e2e.

  it.skip('rejects non-admin user with 403 on admin permissions matrix', async () => {
    // TODO:
    // 1) Créer un utilisateur de test sans rôle admin.
    // 2) Obtenir un token de session Better Auth pour cet utilisateur.
    // 3) Appeler GET /api/admin/permissions/matrix avec Authorization: Bearer <token>.
    // 4) Vérifier que la réponse est 403.
  });

  it.skip('allows admin or super_admin user to access admin permissions matrix', async () => {
    // TODO:
    // 1) Créer un utilisateur de test avec rôle admin ou super_admin.
    // 2) Obtenir un token de session Better Auth pour cet utilisateur.
    // 3) Appeler GET /api/admin/permissions/matrix avec Authorization: Bearer <token>.
    // 4) Vérifier que la réponse est 200 et que la payload a la forme attendue.
  });
});

