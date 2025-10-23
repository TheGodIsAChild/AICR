/**
 * AI 模块
 * 整合 AI 相关的所有功能
 */

import { Module } from '@nestjs/common'
import { AIController } from './controllers/ai.controller'
import { AIService } from './services/ai.service'
import { AITasksService } from './services/ai-tasks.service'
import { AIFactory } from './factories/ai.factory'
import { QueueModule } from '../queue.module'

/**
 * AI 模块
 */
@Module({
  imports: [QueueModule], // 导入队列模块
  controllers: [AIController],
  providers: [AIService, AIFactory, AITasksService],
  exports: [AIService, AIFactory, AITasksService],
})
export class AIModule {}

