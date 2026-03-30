import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

import { configureApiApp } from '../src/app-setup';
import { AppModule } from './../src/app.module';

describe('Auth rate limit (e2e)', () => {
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

  it('limits repeated sign-in attempts', async () => {
    let gotRateLimited = false;
    const ip = '203.0.113.10';

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .set('x-forwarded-for', ip)
        .send({
          email: 'unknown-user@example.com',
          password: 'WrongPassword1!',
        });

      if (res.status === 429) {
        gotRateLimited = true;
        break;
      }

      expect([400, 401, 403, 404]).toContain(res.status);
    }

    expect(gotRateLimited).toBe(true);
  });
});
