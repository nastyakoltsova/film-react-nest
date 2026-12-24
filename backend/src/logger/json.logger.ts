import { Injectable, LogLevel } from '@nestjs/common';
import { serialize, StructuredLogger } from './structured.logger';

@Injectable()
export class JsonLogger extends StructuredLogger {
  formatMessage(
    level: LogLevel,
    message: unknown,
    ...optionalParams: unknown[]
  ): string {
    return serialize({ level, message, optionalParams });
  }
}
