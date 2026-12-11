import { ConfigService } from '@nestjs/config';

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  database: { driver: 'memory' } | { driver: 'mongodb'; url: string };
  port: number;
}

export const configProvider = {
  provide: APP_CONFIG,
  inject: [ConfigService],
  useFactory: (env: ConfigService): AppConfig => {
    const driver = env.get<string>('DATABASE_DRIVER', 'memory');
    const url = env.get<string>('DATABASE_URL');
    const port = Number(env.get<string>('PORT', '3000'));

    if (driver !== 'memory' && driver !== 'mongodb') {
      throw new Error('DATABASE_DRIVER must be memory or mongodb');
    }
    if (driver === 'mongodb' && !url) {
      throw new Error('DATABASE_URL is required for mongodb');
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be an integer from 1 to 65535');
    }

    return {
      database:
        driver === 'mongodb' && url ? { driver, url } : { driver: 'memory' },
      port,
    };
  },
};
