import { NestFactory } from '@nestjs/core';
import { APP_CONFIG, AppConfig } from './app.config.provider';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/afisha');
  app.enableCors();
  app.enableShutdownHooks();
  await app.listen(app.get<AppConfig>(APP_CONFIG).port);
}

bootstrap();
