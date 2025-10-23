/**
 * NestJS Logger 提供者
 * 
 * 这个文件创建了一个桥接，将 Inversify 容器中的 Logger 服务
 * 提供给 NestJS 的依赖注入系统使用
 */

import { Provider } from '@nestjs/common'
import { getService, TYPES } from '@/core/di'
import { ILogger } from '@/shared/interfaces/logger.interface'

/**
 * Logger 服务提供者
 * 将 Inversify 容器中的 Logger 服务桥接到 NestJS
 */
export const LoggerProvider: Provider = {
  provide: 'LOGGER',
  useFactory: () => {
    return getService<ILogger>(TYPES.Logger)
  },
}

/**
 * Logger 服务令牌
 * 用于在 NestJS 中注入 Logger 服务
 */
export const LOGGER_TOKEN = 'LOGGER'
