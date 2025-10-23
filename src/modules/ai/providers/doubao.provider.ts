/**
 * 豆包 (Doubao/ByteDance) Provider 实现
 * 使用火山引擎的 Ark API
 */

import { BaseAIProvider } from './base.provider'
import {
  AIProvider,
  AIModel,
  IAIRequest,
  IAIResponse,
  IAIStreamChunk,
} from '../interfaces/ai.interface'

/**
 * 豆包 Provider
 * 豆包使用兼容 OpenAI 的 API 格式
 */
export class DoubaoProvider extends BaseAIProvider {
  readonly provider = AIProvider.DOUBAO
  readonly supportedModels = [
    'doubao-pro-4k',
    'doubao-pro-32k',
    'doubao-pro-128k',
    'doubao-lite-4k',
    'doubao-lite-32k',
    'doubao-lite-128k',
    'doubao-seed-1-6', // 添加你的接入点模型
  ]

  private apiKey: string | null = null
  private baseUrl: string = 'https://ark.cn-beijing.volces.com/api/v3'

  initialize(config: any): void {
    super.initialize(config)
    this.apiKey = config.apiKey
    
    // 如果配置了baseUrl，使用配置的，否则使用默认的
    if (config.baseUrl) {
      this.baseUrl = config.baseUrl.replace('/chat/completions', '')
    }
  }

  async chat(request: IAIRequest): Promise<IAIResponse> {
    this.ensureInitialized()
    
    const startTime = Date.now()
    const model = this.getModel(request)
    this.validateModel(model)

    try {
      const messages = this.buildMessages(request)
      
      // 构建请求体（兼容 OpenAI 格式）
      const requestBody = {
        model,
        messages: messages.map(msg => ({
          role: msg.role,
          content: typeof msg.content === 'string' 
            ? msg.content 
            : JSON.stringify(msg.content)
        })),
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens,
        top_p: request.topP,
        stream: false,
        ...request.extra,
      }

      // 发送请求
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const error = await response.text()
        throw new Error(`豆包 API 错误: ${response.status} - ${error}`)
      }

      const data = await response.json()
      const content = data.choices?.[0]?.message?.content || ''

      return this.createSuccessResponse(
        content,
        model,
        startTime,
        {
          promptTokens: data.usage?.prompt_tokens || 0,
          completionTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
        data
      )
    } catch (error) {
      return this.createErrorResponse(error, model, startTime)
    }
  }

  async *chatStream(request: IAIRequest): AsyncGenerator<IAIStreamChunk> {
    this.ensureInitialized()
    
    const model = this.getModel(request)
    this.validateModel(model)

    try {
      const messages = this.buildMessages(request)
      
      const requestBody = {
        model,
        messages: messages.map(msg => ({
          role: msg.role,
          content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
        })),
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens,
        stream: true,
        ...request.extra,
      }

      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        throw new Error(`豆包 API 错误: ${response.status}`)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('无法读取响应流')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
          break
        }

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || trimmed === 'data: [DONE]') {
            continue
          }

          if (trimmed.startsWith('data: ')) {
            try {
              const json = JSON.parse(trimmed.substring(6))
              const delta = json.choices?.[0]?.delta?.content || ''
              const finishReason = json.choices?.[0]?.finish_reason

              yield {
                delta,
                done: finishReason !== null && finishReason !== undefined,
                rawChunk: json,
              }

              if (finishReason) {
                return
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

      yield { delta: '', done: true, rawChunk: null }
    } catch (error) {
      yield {
        delta: '',
        done: true,
        rawChunk: { error: error instanceof Error ? error.message : String(error) },
      }
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      this.ensureInitialized()
      
      // 发送一个简单的请求测试连接
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.supportedModels[0],
          messages: [{ role: 'user', content: 'hi' }],
          max_tokens: 1,
        }),
      })

      return response.ok || response.status === 400 // 400 也表示连接正常
    } catch {
      return false
    }
  }
}

