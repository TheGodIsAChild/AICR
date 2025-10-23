/**
 * Google Gemini Provider 实现
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { BaseAIProvider } from './base.provider'
import {
  AIProvider,
  AIModel,
  IAIRequest,
  IAIResponse,
  IAIStreamChunk,
} from '../interfaces/ai.interface'

/**
 * Gemini Provider
 */
export class GeminiProvider extends BaseAIProvider {
  readonly provider = AIProvider.GEMINI
  readonly supportedModels = [
    AIModel.GEMINI_PRO,
    AIModel.GEMINI_PRO_VISION,
  ]

  private client: GoogleGenerativeAI | null = null

  initialize(config: any): void {
    super.initialize(config)
    this.client = new GoogleGenerativeAI(config.apiKey)
  }

  async chat(request: IAIRequest): Promise<IAIResponse> {
    this.ensureInitialized()
    
    const startTime = Date.now()
    const model = this.getModel(request)
    this.validateModel(model)

    try {
      const messages = this.buildMessages(request)
      const genModel = this.client!.getGenerativeModel({ model })

      // 构建聊天历史
      const history = messages.slice(0, -1).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: typeof msg.content === 'string' 
          ? [{ text: msg.content }] 
          : msg.content.map(c => ({ text: c.text || '' }))
      }))

      const lastMessage = messages[messages.length - 1]
      const chat = genModel.startChat({ history })

      const result = await chat.sendMessage(
        typeof lastMessage.content === 'string'
          ? lastMessage.content
          : lastMessage.content.map(c => c.text).join('\n')
      )

      const response = await result.response
      const content = response.text()

      return this.createSuccessResponse(
        content,
        model,
        startTime,
        undefined,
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
      const genModel = this.client!.getGenerativeModel({ model })

      const history = messages.slice(0, -1).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: typeof msg.content === 'string' ? [{ text: msg.content }] : []
      }))

      const lastMessage = messages[messages.length - 1]
      const chat = genModel.startChat({ history })

      const result = await chat.sendMessageStream(
        typeof lastMessage.content === 'string' ? lastMessage.content : ''
      )

      for await (const chunk of result.stream) {
        const text = chunk.text()
        yield {
          delta: text,
          done: false,
          rawChunk: chunk,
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

