import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { configureApiApp } from './app-setup';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false, // required for better-auth to work properly
  });
  configureApiApp(app);

  const configService = app.get(ConfigService);
  const port = Number(configService.get('PORT') ?? 3009);
  await app.listen(port);
}
void bootstrap();
