import { injectable } from 'inversify'
import { ILogger } from '@/shared/interfaces/logger.interface'

/**
 * Logger 服务实现
 * 使用 Inversify 依赖注入
 */
@injectable()
export class LoggerService implements ILogger {
  private readonly colors = {
    info: '\x1b[36m',    // 青色
    warn: '\x1b[33m',    // 黄色
    error: '\x1b[31m',   // 红色
    debug: '\x1b[35m',   // 紫色
    reset: '\x1b[0m'     // 重置
  }

  /**
   * 记录信息级别日志
   */
  info(message: string, context?: string): void {
    this.log('INFO', message, context, this.colors.info)
  }

  /**
   * 记录警告级别日志
   */
  warn(message: string, context?: string): void {
    this.log('WARN', message, context, this.colors.warn)
  }

  /**
   * 记录错误级别日志
   */
  error(message: string, trace?: string, context?: string): void {
    this.log('ERROR', message, context, this.colors.error)
    if (trace) {
      console.error(`${this.colors.error}[TRACE]${this.colors.reset}`, trace)
    }
  }

  /**
   * 记录调试级别日志
   */
  debug(message: string, context?: string): void {
    if (process.env.NODE_ENV === 'development') {
      this.log('DEBUG', message, context, this.colors.debug)
    }
  }

  /**
   * 通用日志记录方法
   */
  private log(level: string, message: string, context?: string, color?: string): void {
    const timestamp = new Date().toISOString()
    const contextStr = context ? `[${context}] ` : ''
    const colorStart = color || ''
    const colorEnd = this.colors.reset

    console.log(
      `${colorStart}[${level}]${colorEnd} ${timestamp} ${contextStr}${message}`
    )
  }
}
