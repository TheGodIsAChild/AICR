// Logger 服务接口定义
export interface ILogger {
  /**
   * 记录信息级别日志
   * @param message 日志消息
   * @param context 上下文信息
   */
  info(message: string, context?: string): void

  /**
   * 记录警告级别日志
   * @param message 日志消息
   * @param context 上下文信息
   */
  warn(message: string, context?: string): void

  /**
   * 记录错误级别日志
   * @param message 日志消息
   * @param trace 错误堆栈
   * @param context 上下文信息
   */
  error(message: string, trace?: string, context?: string): void

  /**
   * 记录调试级别日志
   * @param message 日志消息
   * @param context 上下文信息
   */
  debug(message: string, context?: string): void
}
