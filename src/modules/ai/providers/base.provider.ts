/**
 * AI Provider 基类
 * 提供通用的功能实现
 */

import {
  AIProvider,
  IAIProvider,
  IAIProviderConfig,
  IAIRequest,
  IAIResponse,
  IAIStreamChunk,
  MessageRole,
  IMessage,
} from '../interfaces/ai.interface'

/**
 * AI Provider 抽象基类
 */
export abstract class BaseAIProvider implements IAIProvider {
  /**
   * 提供商名称
   */
  abstract readonly provider: AIProvider

  /**
   * 支持的模型列表
   */
  abstract readonly supportedModels: string[]

  /**
   * 配置信息
   */
  protected config: IAIProviderConfig | null = null

  /**
   * 是否已初始化
   */
  protected initialized = false

  /**
   * 初始化
   */
  initialize(config: IAIProviderConfig): void {
    this.config = config
    this.initialized = true
  }

  /**
   * 检查是否已初始化
   */
  protected ensureInitialized(): void {
    if (!this.initialized || !this.config) {
      throw new Error(`${this.provider} provider 未初始化`)
    }
  }

  /**
   * 聊天补全（抽象方法，子类必须实现）
   */
  abstract chat(request: IAIRequest): Promise<IAIResponse>

  /**
   * 流式聊天（抽象方法，子类必须实现）
   */
  abstract chatStream(request: IAIRequest): AsyncGenerator<IAIStreamChunk>

  /**
   * 健康检查
   */
  async healthCheck(): Promise<boolean> {
    try {
      this.ensureInitialized()
      return true
    } catch {
      return false
    }
  }

  /**
   * 构建消息列表（添加 system prompt）
   */
  protected buildMessages(request: IAIRequest): IMessage[] {
    const messages: IMessage[] = []

    // 如果有 systemPrompt，添加到消息开头
    if (request.systemPrompt) {
      messages.push({
        role: MessageRole.SYSTEM,
        content: request.systemPrompt,
      })
    }

    // 添加用户消息
    messages.push(...request.messages)

    return messages
  }

  /**
   * 获取默认模型
   */
  protected getModel(request: IAIRequest): string {
    return request.model || this.config?.defaultModel || this.supportedModels[0]
  }

  /**
   * 创建成功响应
   */
  protected createSuccessResponse(
    content: string,
    model: string,
    startTime: number,
    usage?: { promptTokens: number; completionTokens: number; totalTokens: number },
    rawResponse?: any
  ): IAIResponse {
    return {
      success: true,
      provider: this.provider,
      model,
      content,
      usage,
      rawResponse,
      timestamp: new Date(),
      duration: Date.now() - startTime,
    }
  }

  /**
   * 创建错误响应
   */
  protected createErrorResponse(error: any, model: string, startTime: number): IAIResponse {
    const errorMessage = error instanceof Error ? error.message : String(error)
    
    return {
      success: false,
      provider: this.provider,
      model,
      content: '',
      error: errorMessage,
      timestamp: new Date(),
      duration: Date.now() - startTime,
    }
  }

  /**
   * 验证模型是否支持
   */
  protected validateModel(model: string): void {
    if (!this.supportedModels.includes(model)) {
      throw new Error(
        `模型 ${model} 不被 ${this.provider} 支持。支持的模型: ${this.supportedModels.join(', ')}`
      )
    }
  }
}

