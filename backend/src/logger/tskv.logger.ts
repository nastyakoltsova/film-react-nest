import { Injectable, LogLevel } from '@nestjs/common';
import { serialize, StructuredLogger } from './structured.logger';

function escape(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\t/g, '\\t')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\0/g, '\\0');
}

@Injectable()
export class TskvLogger extends StructuredLogger {
  formatMessage(
    level: LogLevel,
    message: unknown,
    ...optionalParams: unknown[]
  ): string {
    const text = typeof message === 'string' ? message : serialize(message);
    return [
      `level=${level}`,
      `message=${escape(text)}`,
      `optionalParams=${escape(serialize(optionalParams))}`,
    ].join('\t');
  }
}
