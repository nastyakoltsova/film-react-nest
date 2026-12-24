import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { JsonLogger } from './json.logger';
import { TskvLogger } from './tskv.logger';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('JsonLogger', () => {
  it('emits one JSON record with flat optional parameters', () => {
    const spy = jest.spyOn(console, 'log').mockImplementation(() => {});
    new JsonLogger().log({ count: 2 }, 'Films', 42);
    expect(spy).toHaveBeenCalledWith(
      '{"level":"log","message":{"count":2},"optionalParams":["Films",42]}',
    );
  });

  it('keeps valid JSON when an error or a circular object is logged', () => {
    const error = new Error('Invalid order');
    const data: { self?: unknown } = {};
    data.self = data;
    const line = new JsonLogger().formatMessage('error', error, data);
    expect(JSON.parse(line)).toMatchObject({
      level: 'error',
      message: { name: 'Error', message: 'Invalid order' },
      optionalParams: [{ self: '[Circular]' }],
    });
  });

  it('emits every Nest log level with the right severity', () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const debug = jest.spyOn(console, 'debug').mockImplementation(() => {});
    const logger = new JsonLogger();
    const levels = {
      log,
      warn,
      error,
      debug,
      verbose: log,
      fatal: error,
    } as const;
    for (const level of Object.keys(levels) as (keyof typeof levels)[]) {
      logger[level]('message');
      expect(levels[level]).toHaveBeenLastCalledWith(
        JSON.stringify({ level, message: 'message', optionalParams: [] }),
      );
    }
  });
});

describe('TskvLogger', () => {
  it('outputs one tab-delimited record and escapes control characters', () => {
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    new TskvLogger().warn('seat\tA\\B\r\nC', { row: 1 });
    expect(spy).toHaveBeenCalledWith(
      'level=warn\tmessage=seat\\tA\\\\B\\r\\nC\toptionalParams=[{"row":1}]',
    );
  });
});
