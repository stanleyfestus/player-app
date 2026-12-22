import { NestFactory } from '@nestjs/core';
import { ValidationPipe, BadRequestException, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { validateEnv } from './config/env';
import helmet from 'helmet';

async function bootstrap() {
  validateEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Graceful shutdown. When Railway replaces the running version it sends
  // the old one a SIGTERM. With hooks enabled Nest then finishes the
  // requests in flight and closes the database connection (PrismaService's
  // onModuleDestroy) instead of cutting everything off mid-request.
  app.enableShutdownHooks();

  // On Railway, requests reach the app through Railway's proxy, so the
  // "client IP" Express sees is the proxy's, the same for every visitor.
  // Rate limiting works per IP, so without this line one person hammering
  // the login would lock out everybody (or the limit would never trigger
  // per person). 1 = trust exactly one proxy hop (Railway's), which makes
  // Express read the real visitor IP from X-Forwarded-For.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.enableCors({ origin: process.env.FRONTEND_URL});
  app.useGlobalPipes(new ValidationPipe({ 
    whitelist: true, 
    transform: true,
    exceptionFactory: (errors) => {
      const messages = errors.flatMap(err => Object.values(err.constraints ?? {}))
      new Logger('ValidationPipe').warn(`Validation failed: ${messages.join(', ')}`);
      return new BadRequestException(messages);

    },
  }));

  // This is what makes the frontend's types generation possible: Nest
  // reads every DTO and every @Api... decorator below and builds a full
  // OpenAPI spec from them. /docs is the human-readable page; /docs-json
  // is the raw spec the frontend's type generator reads from.
  if(process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
    .setTitle('Football Agency API')
    .setDescription('Player registration, admin approval, and auth')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Backend running on port ${port}`);
  if (process.env.NODE_ENV !== 'production') {
    console.log(`API docs at http://localhost:${port}/docs`);
  }
}
bootstrap();
