import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  
  const configService = app.get(ConfigService);
  const logger = app.get(Logger);
  
  app.useLogger(logger);
  app.setGlobalPrefix('v1');
  
  // CORS configuration
  const allowedPattern = configService.get<string>(
    'CORS_ALLOWED_PATTERN',
    '\\.platform\\.com$',
  );
  const corsOriginRegex = new RegExp(allowedPattern);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || corsOriginRegex.test(origin) || origin.includes('localhost')) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  
  app.useGlobalFilters(new AllExceptionsFilter());
  
  const port = configService.get<number>('PORT', 3001);
  await app.listen(port);
  
  logger.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
