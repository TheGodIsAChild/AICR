/**
 * 统一队列模块
 * 
 * 整合所有队列相关功能的 NestJS 模块
 */

import { Module } from '@nestjs/common'
import { QueueController } from '@/controllers/queue.controller'

// 创建队列服务提供者
import { Provider } from '@nestjs/common'
import { getService, TYPES } from '@/core/di'

/**
 * 队列服务提供者
 */
export const QueueServiceProvider: Provider = {
  provide: 'QUEUE_SERVICE',
  useFactory: () => getService(TYPES.QueueService),
}

/**
 * 示例任务服务提供者
 */
export const ExampleTasksServiceProvider: Provider = {
  provide: 'EXAMPLE_TASKS_SERVICE',
  useFactory: () => getService(TYPES.ExampleTasksService),
}

/**
 * Logger 服务提供者
 */
export const LoggerProvider: Provider = {
  provide: 'LOGGER',
  useFactory: () => getService(TYPES.Logger),
}

/**
 * 队列模块
 */
@Module({
  imports: [],
  controllers: [QueueController],
  providers: [
    QueueServiceProvider,
    ExampleTasksServiceProvider,
    LoggerProvider,
  ],
  exports: [
    QueueServiceProvider,
    ExampleTasksServiceProvider,
    LoggerProvider,
  ],
})
export class QueueModule {}
