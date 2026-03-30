import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express from 'express';
import type { Request, Response } from 'express';

import { AppModule } from '../src/app.module';
import { configureApiApp } from '../src/app-setup';

let cachedApp: INestApplication | null = null;
type ExpressHandler = (req: Request, res: Response) => void;
let cachedExpressHandler: ExpressHandler | null = null;

async function getHandler(): Promise<ExpressHandler> {
  if (cachedExpressHandler) return cachedExpressHandler;

  const server = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(server), {
    bodyParser: false, // required for better-auth to work properly
  });

  configureApiApp(app);
  await app.init();

  cachedApp = app;
  cachedExpressHandler = server as ExpressHandler;
  return cachedExpressHandler;
}

export default async function handler(
  req: Request,
  res: Response,
): Promise<void> {
  const expressHandler = await getHandler();
  expressHandler(req, res);
}
