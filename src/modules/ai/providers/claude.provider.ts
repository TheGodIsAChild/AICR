/**
 * Claude (Anthropic) Provider 实现
 */

import Anthropic from '@anthropic-ai/sdk'
import { BaseAIProvider } from './base.provider'
import {
  AIProvider,
  AIModel,
  IAIRequest,
  IAIResponse,
  IAIStreamChunk,
} from '../interfaces/ai.interface'

/**
 * Claude Provider
 */
export class ClaudeProvider extends BaseAIProvider {
  readonly provider = AIProvider.CLAUDE
  readonly supportedModels = [
    AIModel.CLAUDE_35_SONNET,
    AIModel.CLAUDE_3_OPUS,
    AIModel.CLAUDE_3_SONNET,
    AIModel.CLAUDE_3_HAIKU,
  ]

  private client: Anthropic | null = null

  initialize(config: any): void {
    super.initialize(config)
    
    this.client = new Anthropic({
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
      
      // 提取 system 消息
      const systemMessages = messages.filter(m => m.role === 'system')
      const userMessages = messages.filter(m => m.role !== 'system')
      
      const systemPrompt = systemMessages.length > 0
        ? (typeof systemMessages[0].content === 'string' 
            ? systemMessages[0].content 
            : JSON.stringify(systemMessages[0].content))
        : undefined

      const response = await this.client!.messages.create({
        model,
        system: systemPrompt,
        messages: userMessages.map(msg => ({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: typeof msg.content === 'string'
            ? msg.content
            : msg.content.map(c => {
                if (c.type === 'text') {
                  return { type: 'text', text: c.text! }
                } else if (c.type === 'image') {
                  return {
                    type: 'image',
                    source: {
                      type: 'url',
                      url: c.imageUrl!
                    }
                  }
                }
                return { type: 'text', text: '' }
              })
        })),
        max_tokens: request.maxTokens || 4096,
        temperature: request.temperature ?? 0.7,
        top_p: request.topP,
        ...request.extra,
      })

      const content = response.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map(block => block.text)
        .join('\n')

      return this.createSuccessResponse(
        content,
        model,
        startTime,
        {
          promptTokens: response.usage.input_tokens,
          completionTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
        response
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
      
      const systemMessages = messages.filter(m => m.role === 'system')
      const userMessages = messages.filter(m => m.role !== 'system')
      
      const systemPrompt = systemMessages.length > 0
        ? (typeof systemMessages[0].content === 'string' ? systemMessages[0].content : '')
        : undefined

      const stream = await this.client!.messages.stream({
        model,
        system: systemPrompt,
        messages: userMessages.map(msg => ({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
        })),
        max_tokens: request.maxTokens || 4096,
        temperature: request.temperature ?? 0.7,
        ...request.extra,
      })

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          yield {
            delta: event.delta.text,
            done: false,
            rawChunk: event,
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
}

