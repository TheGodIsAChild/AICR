/**
 * AI 主服务
 * 提供统一的 AI 调用接口
 */

import { Injectable, Inject } from '@nestjs/common'
import { AIFactory } from '../factories/ai.factory'
import {
  AIProvider,
  IAIRequest,
  IAIResponse,
  IAIStreamChunk,
} from '../interfaces/ai.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'

/**
 * AI 服务
 */
@Injectable()
export class AIService {
  constructor(
    private readonly aiFactory: AIFactory,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {
    this.logger.info('AI 服务初始化', 'AIService')
  }

  /**
   * 聊天补全
   * @param request AI 请求参数
   * @returns AI 响应
   */
  async chat(request: IAIRequest): Promise<IAIResponse> {
    this.logger.info(
      `调用 AI: provider=${request.provider}, model=${request.model || '默认'}`,
      'AIService'
    )

    try {
      // 从工厂获取对应的 Provider
      const provider = this.aiFactory.getProvider(request.provider)

      // 调用 Provider 的 chat 方法
      const response = await provider.chat(request)

      // 记录日志
      if (response.success) {
        this.logger.info(
          `AI 调用成功: provider=${request.provider}, tokens=${response.usage?.totalTokens || 0}, duration=${response.duration}ms`,
          'AIService'
        )
      } else {
        this.logger.error(
          `AI 调用失败: provider=${request.provider}, error=${response.error}`,
          undefined,
          'AIService'
        )
      }

      return response
    } catch (error) {
      this.logger.error(
        `AI 调用异常: provider=${request.provider}`,
        error instanceof Error ? error.stack : String(error),
        'AIService'
      )

      // 返回错误响应
      return {
        success: false,
        provider: request.provider,
        model: request.model || 'unknown',
        content: '',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date(),
      }
    }
  }

  /**
   * 流式聊天
   * @param request AI 请求参数
   * @returns 异步生成器
   */
  async *chatStream(request: IAIRequest): AsyncGenerator<IAIStreamChunk> {
    this.logger.info(
      `调用流式 AI: provider=${request.provider}, model=${request.model || '默认'}`,
      'AIService'
    )

    try {
      const provider = this.aiFactory.getProvider(request.provider)

      for await (const chunk of provider.chatStream(request)) {
        yield chunk
      }

      this.logger.info(
        `流式 AI 调用完成: provider=${request.provider}`,
        'AIService'
      )
    } catch (error) {
      this.logger.error(
        `流式 AI 调用异常: provider=${request.provider}`,
        error instanceof Error ? error.stack : String(error),
        'AIService'
      )

      yield {
        delta: '',
        done: true,
        rawChunk: { error: error instanceof Error ? error.message : String(error) },
      }
    }
  }

  /**
   * 简单文本对话（快捷方法）
   * @param provider AI 提供商
   * @param prompt 用户输入
   * @param systemPrompt 系统提示词（可选）
   * @param model 模型（可选）
   * @returns AI 响应内容
   */
  async simpleChat(
    provider: AIProvider,
    prompt: string,
    systemPrompt?: string,
    model?: string
  ): Promise<string> {
    const request: IAIRequest = {
      provider,
      model,
      messages: [
        {
          role: 'user' as any,
          content: prompt,
        },
      ],
      systemPrompt,
    }

    const response = await this.chat(request)
    
    if (!response.success) {
      throw new Error(response.error || 'AI 调用失败')
    }

    return response.content
  }

  /**
   * 获取可用的 Provider 列表
   */
  getAvailableProviders(): AIProvider[] {
    return this.aiFactory.getAvailableProviders()
  }

  /**
   * 检查 Provider 是否可用
   */
  async checkProvider(provider: AIProvider): Promise<boolean> {
    return await this.aiFactory.isProviderAvailable(provider)
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<{
    status: string
    availableProviders: AIProvider[]
    providerStatus: Record<string, boolean>
  }> {
    this.logger.info('执行 AI 服务健康检查', 'AIService')

    const availableProviders = this.getAvailableProviders()
    const providerStatus: Record<string, boolean> = {}

    // 检查所有已配置的 Provider
    const allProviders = Object.values(AIProvider)
    
    for (const provider of allProviders) {
      try {
        providerStatus[provider] = await this.checkProvider(provider)
      } catch {
        providerStatus[provider] = false
      }
    }

    return {
      status: availableProviders.length > 0 ? 'healthy' : 'degraded',
      availableProviders,
      providerStatus,
    }
  }
}

