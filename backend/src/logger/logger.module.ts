import { LoggerService, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfigModule } from '../app-config.module';
import { DevLogger } from './dev.logger';
import { JsonLogger } from './json.logger';
import { TskvLogger } from './tskv.logger';

export const APP_LOGGER = Symbol('APP_LOGGER');

@Module({
  imports: [AppConfigModule],
  providers: [
    DevLogger,
    JsonLogger,
    TskvLogger,
    {
      provide: APP_LOGGER,
      inject: [ConfigService, DevLogger, JsonLogger, TskvLogger],
      useFactory: (
        config: ConfigService,
        dev: DevLogger,
        json: JsonLogger,
        tskv: TskvLogger,
      ): LoggerService => {
        const formats = { dev, json, tskv };
        const format = config.get<string>('LOG_FORMAT', 'dev');
        if (format !== 'dev' && format !== 'json' && format !== 'tskv') {
          throw new Error('LOG_FORMAT must be dev, json or tskv');
        }
        return formats[format];
      },
    },
  ],
  exports: [APP_LOGGER],
})
export class LoggerModule {}
