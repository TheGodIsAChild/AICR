/**
 * AI 任务处理服务
 * 将 AI 调用集成到队列系统中
 */

import { Injectable, Inject } from '@nestjs/common'
import { AIService } from './ai.service'
import { IQueueService } from '@/services/queue.service'
import { IAIRequest, IAIResponse } from '../interfaces/ai.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'

/**
 * AI 任务类型
 */
export const AI_TASK_TYPES = {
  AI_CHAT: 'ai_chat',
  AI_CHAT_STREAM: 'ai_chat_stream',
  AI_SIMPLE_CHAT: 'ai_simple_chat',
} as const

/**
 * AI 简单聊天任务数据
 */
export interface ISimpleChatTaskData {
  provider: string
  prompt: string
  systemPrompt?: string
  model?: string
}

/**
 * AI 任务处理服务
 */
@Injectable()
export class AITasksService {
  constructor(
    private readonly aiService: AIService,
    @Inject('QUEUE_SERVICE') private readonly queueService: IQueueService,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {
    this.registerTaskHandlers()
  }

  /**
   * 注册任务处理器
   */
  private registerTaskHandlers(): void {
    this.logger.info('注册 AI 任务处理器', 'AITasksService')

    // 注册 AI 聊天任务处理器
    this.queueService.registerProcessor(AI_TASK_TYPES.AI_CHAT, async (data: IAIRequest) => {
      this.logger.info(`处理 AI 聊天任务: ${data.provider}`, 'AITasksService')
      const response = await this.aiService.chat(data)
      
      if (!response.success) {
        throw new Error(response.error || 'AI 调用失败')
      }

      return response
    })

    // 注册简单聊天任务处理器
    this.queueService.registerProcessor(
      AI_TASK_TYPES.AI_SIMPLE_CHAT,
      async (data: ISimpleChatTaskData) => {
        this.logger.info(`处理简单 AI 聊天任务: ${data.provider}`, 'AITasksService')
        
        const content = await this.aiService.simpleChat(
          data.provider as any,
          data.prompt,
          data.systemPrompt,
          data.model
        )

        return {
          provider: data.provider,
          model: data.model,
          prompt: data.prompt,
          content,
          timestamp: new Date(),
        }
      }
    )

    this.logger.info('AI 任务处理器注册完成', 'AITasksService')
  }

  /**
   * 添加 AI 聊天任务到队列
   */
  async addChatTask(
    request: IAIRequest,
    priority: 'low' | 'normal' | 'high' | 'urgent' = 'normal',
    callbacks?: {
      onStart?: (taskId: string) => void
      onSuccess?: (taskId: string, result: any) => void
      onError?: (taskId: string, error: Error) => void
      onComplete?: (taskId: string) => void
    }
  ) {
    this.logger.info(`添加 AI 聊天任务到队列: ${request.provider}`, 'AITasksService')

    const task = await this.queueService.addTask(AI_TASK_TYPES.AI_CHAT, request, {
      priority,
      timeout: 120000, // AI 任务可能需要更长时间
      callbacks: {
        onStart: (task) => {
          this.logger.info(
            `AI 聊天任务开始: ${task.id} [${request.provider}]`,
            'AITasksService'
          )
          callbacks?.onStart?.(task.id)
        },
        onComplete: (task, result) => {
          this.logger.info(
            `AI 聊天任务完成: ${task.id} [${request.provider}]`,
            'AITasksService'
          )
          callbacks?.onSuccess?.(task.id, result)
          callbacks?.onComplete?.(task.id)
        },
        onError: (task, error) => {
          this.logger.error(
            `AI 聊天任务失败: ${task.id} [${request.provider}]`,
            error.stack,
            'AITasksService'
          )
          callbacks?.onError?.(task.id, error)
          callbacks?.onComplete?.(task.id)
        },
      },
    })

    return {
      taskId: task.id,
      status: task.status,
      provider: request.provider,
      model: request.model,
    }
  }

  /**
   * 添加简单聊天任务到队列
   */
  async addSimpleChatTask(
    data: ISimpleChatTaskData,
    priority: 'low' | 'normal' | 'high' | 'urgent' = 'normal',
    callbacks?: {
      onStart?: (taskId: string) => void
      onSuccess?: (taskId: string, result: any) => void
      onError?: (taskId: string, error: Error) => void
      onComplete?: (taskId: string) => void
    }
  ) {
    this.logger.info(`添加简单 AI 聊天任务到队列: ${data.provider}`, 'AITasksService')

    const task = await this.queueService.addTask(AI_TASK_TYPES.AI_SIMPLE_CHAT, data, {
      priority,
      timeout: 120000,
      callbacks: {
        onStart: (task) => {
          this.logger.info(
            `AI 任务开始: ${task.id} [${data.provider}] - "${data.prompt.substring(0, 30)}..."`,
            'AITasksService'
          )
          callbacks?.onStart?.(task.id)
        },
        onComplete: (task, result) => {
          this.logger.info(
            `AI 任务成功: ${task.id} [${data.provider}] - 用时 ${Date.now() - task.createdAt.getTime()}ms`,
            'AITasksService'
          )
          callbacks?.onSuccess?.(task.id, result)
          callbacks?.onComplete?.(task.id)
        },
        onError: (task, error) => {
          this.logger.error(
            `AI 任务失败: ${task.id} [${data.provider}] - ${error.message}`,
            error.stack,
            'AITasksService'
          )
          callbacks?.onError?.(task.id, error)
          callbacks?.onComplete?.(task.id)
        },
        onCancel: (task) => {
          this.logger.warn(
            `AI 任务取消: ${task.id} [${data.provider}]`,
            'AITasksService'
          )
          callbacks?.onComplete?.(task.id)
        },
      },
    })

    return {
      taskId: task.id,
      status: task.status,
      provider: data.provider,
    }
  }

  /**
   * 等待任务完成并获取结果
   */
  async waitForTask(taskId: string, timeout: number = 120000): Promise<any> {
    this.logger.debug(`等待 AI 任务完成: ${taskId}`, 'AITasksService')
    return await this.queueService.waitForTask(taskId, timeout)
  }

  /**
   * 获取任务状态
   */
  async getTaskStatus(taskId: string) {
    const task = await this.queueService.getTask(taskId)
    
    if (!task) {
      return null
    }

    return {
      id: task.id,
      type: task.type,
      status: task.status,
      createdAt: task.createdAt,
      startedAt: task.startedAt,
      completedAt: task.completedAt,
      result: task.result,
      error: task.error,
    }
  }
}

