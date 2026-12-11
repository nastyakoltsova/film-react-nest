import { Module } from '@nestjs/common';
import { AppConfigModule } from '../app-config.module';
import { APP_CONFIG, AppConfig } from '../app.config.provider';
import { AfishaRepository } from './afisha.repository';
import { MemoryRepository } from './memory.repository';
import { MongoRepository } from './mongo.repository';

@Module({
  imports: [AppConfigModule],
  providers: [
    {
      provide: AfishaRepository,
      inject: [APP_CONFIG],
      useFactory: ({ database }: AppConfig) =>
        database.driver === 'mongodb'
          ? MongoRepository.create(database.url)
          : MemoryRepository.create(),
    },
  ],
  exports: [AfishaRepository],
})
export class RepositoryModule {}
