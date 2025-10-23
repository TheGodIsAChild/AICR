/**
 * AI Provider 工厂
 * 负责创建和管理不同的 AI Provider 实例
 */

import { Injectable, Inject } from '@nestjs/common'
import {
  AIProvider,
  IAIProvider,
  IAIProviderConfig,
} from '../interfaces/ai.interface'
import { OpenAIProvider } from '../providers/openai.provider'
import { ClaudeProvider } from '../providers/claude.provider'
import { GeminiProvider } from '../providers/gemini.provider'
import { DoubaoProvider } from '../providers/doubao.provider'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { IConfigService } from '@/shared/interfaces/config.interface'
import { CONFIG_TOKEN } from '@/shared/shared.module'

/**
 * AI 工厂服务
 */
@Injectable()
export class AIFactory {
  /**
   * Provider 实例缓存
   */
  private providers: Map<AIProvider, IAIProvider> = new Map()

  constructor(
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger,
    @Inject(CONFIG_TOKEN) private readonly configService: IConfigService
  ) {
    this.logger.info('AI 工厂初始化', 'AIFactory')
  }

  /**
   * 获取 Provider 实例
   */
  getProvider(provider: AIProvider): IAIProvider {
    // 如果已经创建过，直接返回缓存的实例
    if (this.providers.has(provider)) {
      return this.providers.get(provider)!
    }

    // 创建新的 Provider 实例
    const instance = this.createProvider(provider)
    
    // 初始化 Provider
    const config = this.getProviderConfig(provider)
    instance.initialize(config)

    // 缓存实例
    this.providers.set(provider, instance)

    this.logger.info(`${provider} Provider 已创建并初始化`, 'AIFactory')

    return instance
  }

  /**
   * 创建 Provider 实例
   */
  private createProvider(provider: AIProvider): IAIProvider {
    switch (provider) {
      case AIProvider.OPENAI:
        return new OpenAIProvider()
      
      case AIProvider.CLAUDE:
        return new ClaudeProvider()
      
      case AIProvider.GEMINI:
        return new GeminiProvider()
      
      case AIProvider.DOUBAO:
        return new DoubaoProvider()
      
      // 可以继续添加其他 Provider
      case AIProvider.QIANWEN:
      case AIProvider.DEEPSEEK:
      case AIProvider.ERNIE:
      case AIProvider.CHATGLM:
      case AIProvider.SPARK:
        throw new Error(`${provider} Provider 尚未实现`)
      
      default:
        throw new Error(`未知的 AI Provider: ${provider}`)
    }
  }

  /**
   * 获取 Provider 配置
   */
  private getProviderConfig(provider: AIProvider): IAIProviderConfig {
    const envPrefix = provider.toUpperCase()

    const apiKey = this.configService.get(`${envPrefix}_API_KEY`)
    if (!apiKey) {
      throw new Error(`${provider} API Key 未配置`)
    }

    const config: IAIProviderConfig = {
      apiKey,
      baseUrl: this.configService.get(`${envPrefix}_BASE_URL`, undefined),
      defaultModel: this.configService.get(`${envPrefix}_DEFAULT_MODEL`, undefined),
      timeout: this.configService.getNumber(`${envPrefix}_TIMEOUT`, 60000),
      maxRetries: this.configService.getNumber(`${envPrefix}_MAX_RETRIES`, 3),
    }

    return config
  }

  /**
   * 获取所有已初始化的 Provider
   */
  getAvailableProviders(): AIProvider[] {
    return Array.from(this.providers.keys())
  }

  /**
   * 检查 Provider 是否可用
   */
  async isProviderAvailable(provider: AIProvider): Promise<boolean> {
    try {
      const instance = this.getProvider(provider)
      return await instance.healthCheck()
    } catch (error) {
      this.logger.warn(
        `Provider ${provider} 不可用: ${error instanceof Error ? error.message : String(error)}`,
        'AIFactory'
      )
      return false
    }
  }

  /**
   * 清除 Provider 缓存
   */
  clearCache(provider?: AIProvider): void {
    if (provider) {
      this.providers.delete(provider)
      this.logger.info(`已清除 ${provider} Provider 缓存`, 'AIFactory')
    } else {
      this.providers.clear()
      this.logger.info('已清除所有 Provider 缓存', 'AIFactory')
    }
  }
}

