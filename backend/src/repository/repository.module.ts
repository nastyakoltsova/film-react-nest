import { Module } from '@nestjs/common';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { AppConfigModule } from '../app-config.module';
import { APP_CONFIG, AppConfig } from '../app.config.provider';
import { AfishaRepository } from './afisha.repository';
import { Film } from './entities/film.entity';
import { Schedule } from './entities/schedule.entity';
import { MemoryRepository } from './memory.repository';
import { PostgresRepository } from './postgres.repository';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [APP_CONFIG],
      useFactory: ({ database }: AppConfig): TypeOrmModuleOptions => {
        if (database.driver === 'memory') {
          return { type: 'postgres', manualInitialization: true };
        }

        const url = new URL(database.url);
        url.username = encodeURIComponent(database.username);
        url.password = encodeURIComponent(database.password);
        return {
          type: 'postgres',
          url: url.href,
          autoLoadEntities: true,
          synchronize: false,
        };
      },
    }),
    TypeOrmModule.forFeature([Film, Schedule]),
  ],
  providers: [
    PostgresRepository,
    {
      provide: AfishaRepository,
      inject: [APP_CONFIG, PostgresRepository],
      useFactory: ({ database }: AppConfig, postgres: PostgresRepository) =>
        database.driver === 'postgres' ? postgres : MemoryRepository.create(),
    },
  ],
  exports: [AfishaRepository],
})
export class RepositoryModule {}
