import { ConfigService } from '@nestjs/config';

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  database:
    | { driver: 'memory' }
    | { driver: 'postgres'; url: string; username: string; password: string };
  port: number;
}

export const configProvider = {
  provide: APP_CONFIG,
  inject: [ConfigService],
  useFactory: (env: ConfigService): AppConfig => {
    const driver = env.get<string>('DATABASE_DRIVER', 'memory');
    const port = Number(env.get<string>('PORT', '3000'));

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be an integer from 1 to 65535');
    }
    if (driver === 'memory') return { database: { driver }, port };
    if (driver !== 'postgres') {
      throw new Error('DATABASE_DRIVER must be memory or postgres');
    }

    const url = env.get<string>('DATABASE_URL');
    const username = env.get<string>('DATABASE_USERNAME');
    const password = env.get<string>('DATABASE_PASSWORD');
    if (!url || !username || password === undefined) {
      throw new Error(
        'DATABASE_URL, DATABASE_USERNAME and DATABASE_PASSWORD are required for postgres',
      );
    }
    return { database: { driver, url, username, password }, port };
  },
};
