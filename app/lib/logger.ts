/**
 * Production-Safe Logger Utility
 * 
 * Provides conditional logging that only outputs in development mode.
 * Prevents sensitive data exposure in production builds.
 * 
 * Features:
 * - Automatic detection of development vs production
 * - Context-aware logging with prefixes
 * - All console methods supported (log, debug, info, warn, error)
 * - Tree-shakeable in production builds
 * - Optional structured logging for production error reporting
 * 
 * Usage:
 * ```typescript
 * import { logger } from '@/app/lib/logger';
 * 
 * // Development: logs to console
 * // Production: no-op (stripped by bundler)
 * logger.debug('User data:', userData);
 * logger.info('Form submitted successfully');
 * logger.warn('Validation issue:', error);
 * logger.error('API request failed:', error);
 * 
 * // With context prefix
 * const contextLogger = logger.createContext('CandidateForm');
 * contextLogger.debug('Step 1 data:', formData);
 * ```
 */

const isDevelopment = process.env.NODE_ENV === 'development';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LoggerOptions {
  context?: string;
  timestamp?: boolean;
}

class Logger {
  private context: string | undefined;

  constructor(context?: string) {
    this.context = context;
  }

  /**
   * Create a new logger instance with a specific context
   * Useful for component or service-specific logging
   */
  createContext(context: string): Logger {
    return new Logger(context);
  }

  private formatMessage(...args: any[]): any[] {
    if (this.context) {
      return [`[${this.context}]`, ...args];
    }
    return args;
  }

  /**
   * Debug level logging - only in development
   * Use for detailed debugging information
   */
  debug(...args: any[]): void {
    if (isDevelopment) {
      console.debug(...this.formatMessage(...args));
    }
  }

  /**
   * Info level logging - only in development
   * Use for general informational messages
   */
  info(...args: any[]): void {
    if (isDevelopment) {
      console.info(...this.formatMessage(...args));
    }
  }

  /**
   * Warning level logging - only in development
   * Use for non-critical issues that should be addressed
   */
  warn(...args: any[]): void {
    if (isDevelopment) {
      console.warn(...this.formatMessage(...args));
    }
  }

  /**
   * Error level logging
   * In development: logs to console
   * In production: can be integrated with error reporting service
   */
  error(...args: any[]): void {
    if (isDevelopment) {
      console.error(...this.formatMessage(...args));
    } else {
      // In production, you might want to send errors to a service like Sentry
      // Example: Sentry.captureException(args[0]);
      // For now, we silently suppress to avoid console pollution
    }
  }

  /**
   * Log - general purpose logging, only in development
   * Prefer using debug/info/warn/error for better categorization
   */
  log(...args: any[]): void {
    if (isDevelopment) {
      console.log(...this.formatMessage(...args));
    }
  }

  /**
   * Group - create a collapsible group in the console (development only)
   */
  group(label: string): void {
    if (isDevelopment) {
      console.group(this.formatMessage(label)[0]);
    }
  }

  /**
   * GroupEnd - end a console group (development only)
   */
  groupEnd(): void {
    if (isDevelopment) {
      console.groupEnd();
    }
  }

  /**
   * Table - display tabular data (development only)
   */
  table(data: any): void {
    if (isDevelopment) {
      if (this.context) {
        console.log(`[${this.context}]`);
      }
      console.table(data);
    }
  }

  /**
   * Time - start a timer (development only)
   */
  time(label: string): void {
    if (isDevelopment) {
      console.time(this.formatMessage(label)[0]);
    }
  }

  /**
   * TimeEnd - end a timer and log elapsed time (development only)
   */
  timeEnd(label: string): void {
    if (isDevelopment) {
      console.timeEnd(this.formatMessage(label)[0]);
    }
  }
}

// Export singleton instance
export const logger = new Logger();

// Export class for creating context loggers
export { Logger };

/**
 * Utility function to safely stringify objects for logging
 * Handles circular references and undefined values
 */
export function safeStringify(obj: any, space?: number): string {
  const seen = new WeakSet();
  return JSON.stringify(
    obj,
    (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) {
          return '[Circular]';
        }
        seen.add(value);
      }
      return value;
    },
    space
  );
}
