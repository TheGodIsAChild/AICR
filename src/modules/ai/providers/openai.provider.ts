/**
 * OpenAI Provider 实现
 */

import OpenAI from 'openai'
import { BaseAIProvider } from './base.provider'
import {
  AIProvider,
  AIModel,
  IAIRequest,
  IAIResponse,
  IAIStreamChunk,
  MessageRole,
} from '../interfaces/ai.interface'

/**
 * OpenAI Provider
 */
export class OpenAIProvider extends BaseAIProvider {
  readonly provider = AIProvider.OPENAI
  readonly supportedModels = [
    AIModel.GPT_4O,
    AIModel.GPT_4O_MINI,
    AIModel.GPT_4_TURBO,
    AIModel.GPT_4,
    AIModel.GPT_35_TURBO,
  ]

  private client: OpenAI | null = null

  initialize(config: any): void {
    super.initialize(config)
    
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl,
      timeout: config.timeout || 60000,
      maxRetries: config.maxRetries || 3,
    })
  }

  async chat(request: IAIRequest): Promise<IAIResponse> {
    this.ensureInitialized()
    
    const startTime = Date.now()
    const model = this.getModel(request)
    this.validateModel(model)

    try {
      const messages = this.buildMessages(request)
      
      const completion = await this.client!.chat.completions.create({
        model,
        messages: messages.map(msg => {
          const role = msg.role as 'system' | 'user' | 'assistant'
          const content = typeof msg.content === 'string' 
            ? msg.content 
            : msg.content.map(c => {
                if (c.type === 'text') {
                  return { type: 'text' as const, text: c.text! }
                } else if (c.type === 'image') {
                  return {
                    type: 'image_url' as const,
                    image_url: { url: c.imageUrl! }
                  }
                }
                return { type: 'text' as const, text: '' }
              })
          
          return { role, content } as any
        }),
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens,
        top_p: request.topP,
        stream: false,
        ...request.extra,
      })

      const content = completion.choices[0]?.message?.content || ''
      
      return this.createSuccessResponse(
        content,
        model,
        startTime,
        {
          promptTokens: completion.usage?.prompt_tokens || 0,
          completionTokens: completion.usage?.completion_tokens || 0,
          totalTokens: completion.usage?.total_tokens || 0,
        },
        completion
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
      
      const stream = await this.client!.chat.completions.create({
        model,
        messages: messages.map(msg => ({
          role: msg.role as 'system' | 'user' | 'assistant',
          content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
        })),
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens,
        stream: true,
        ...request.extra,
      })

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content || ''
        const done = chunk.choices[0]?.finish_reason !== null

        yield {
          delta,
          done,
          rawChunk: chunk,
        }

        if (done) break
      }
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
      await this.client!.models.list()
      return true
    } catch {
      return false
    }
  }
}

