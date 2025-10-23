/**
 * 共享模块
 * 提供应用范围内共享的服务和提供者
 */

import { Module, Global } from '@nestjs/common'
import { LoggerProvider } from './providers/logger.provider'
import { ConfigService } from './services/config.service'

export const CONFIG_TOKEN = 'CONFIG_SERVICE'

/**
 * 共享模块
 * 使用@Global装饰器，使其在整个应用中可用
 */
@Global()
@Module({
  providers: [
    LoggerProvider,
    ConfigService,
    {
      provide: CONFIG_TOKEN,
      useClass: ConfigService,
    },
  ],
  exports: [
    LoggerProvider,
    CONFIG_TOKEN,
  ],
})
export class SharedModule {}
