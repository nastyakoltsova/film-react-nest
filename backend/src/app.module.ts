import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { AppConfigModule } from './app-config.module';
import { FilmsController } from './films/films.controller';
import { FilmsService } from './films/films.service';
import { LoggerModule } from './logger/logger.module';
import { OrderController } from './order/order.controller';
import { OrderService } from './order/order.service';
import { RepositoryModule } from './repository/repository.module';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule,
    RepositoryModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '../public/content/afisha'),
      serveRoot: '/content/afisha',
    }),
  ],
  controllers: [FilmsController, OrderController],
  providers: [FilmsService, OrderService],
})
export class AppModule {}
