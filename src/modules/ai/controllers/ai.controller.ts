/**
 * AI 控制器
 * 提供 AI 调用的 HTTP 接口（测试专用，无需认证）
 */

import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Inject,
  Res,
  Param,
} from '@nestjs/common'
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger'
import { Response } from 'express'
import { AIService } from '../services/ai.service'
import { AITasksService } from '../services/ai-tasks.service'
import {
  AIProvider,
  AIModel,
  IAIRequest,
  MessageRole,
} from '../interfaces/ai.interface'
import { Public } from '@/modules/auth/decorators/public.decorator'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'

/**
 * AI 控制器
 */
@ApiTags('AI 服务')
@Public() // 所有接口都是公开的，用于测试
@Controller('ai')
export class AIController {
  constructor(
    private readonly aiService: AIService,
    private readonly aiTasksService: AITasksService,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {}

  /**
   * 标准聊天接口
   */
  @Post('chat')
  @ApiOperation({
    summary: 'AI 聊天补全',
    description: '调用指定的 AI Provider 进行聊天补全',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        provider: {
          type: 'string',
          enum: Object.values(AIProvider),
          example: AIProvider.OPENAI,
          description: 'AI 提供商',
        },
        model: {
          type: 'string',
          example: AIModel.GPT_4O_MINI,
          description: '模型名称（可选）',
        },
        messages: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              role: { type: 'string', enum: Object.values(MessageRole) },
              content: { type: 'string' },
            },
          },
          example: [
            { role: 'user', content: '你好，请介绍一下你自己' },
          ],
        },
        systemPrompt: {
          type: 'string',
          description: '系统提示词（可选）',
        },
        temperature: {
          type: 'number',
          example: 0.7,
          description: '温度参数（可选）',
        },
        maxTokens: {
          type: 'number',
          example: 2000,
          description: '最大token数（可选）',
        },
      },
      required: ['provider', 'messages'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'AI 响应成功',
  })
  async chat(@Body() request: IAIRequest) {
    this.logger.info(`收到 AI 聊天请求: ${request.provider}`, 'AIController')

    try {
      const response = await this.aiService.chat(request)
      return {
        success: response.success,
        data: response,
      }
    } catch (error) {
      this.logger.error(
        'AI 聊天请求失败',
        error instanceof Error ? error.stack : String(error),
        'AIController'
      )
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 流式聊天接口
   */
  @Post('chat/stream')
  @ApiOperation({
    summary: 'AI 流式聊天',
    description: '调用 AI 进行流式聊天（Server-Sent Events）',
  })
  async chatStream(@Body() request: IAIRequest, @Res() res: Response) {
    this.logger.info(`收到流式 AI 聊天请求: ${request.provider}`, 'AIController')

    // 设置 SSE headers
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    try {
      for await (const chunk of this.aiService.chatStream(request)) {
        // 发送 SSE 格式的数据
        res.write(`data: ${JSON.stringify(chunk)}\n\n`)

        if (chunk.done) {
          break
        }
      }

      res.end()
    } catch (error) {
      this.logger.error(
        '流式 AI 聊天失败',
        error instanceof Error ? error.stack : String(error),
        'AIController'
      )
      res.write(`data: ${JSON.stringify({ error: 'Stream error', done: true })}\n\n`)
      res.end()
    }
  }

  /**
   * 简单对话接口（快捷测试）
   */
  @Post('simple')
  @ApiOperation({
    summary: '简单 AI 对话',
    description: '快速测试 AI 对话功能',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        provider: {
          type: 'string',
          enum: Object.values(AIProvider),
          example: AIProvider.OPENAI,
        },
        prompt: {
          type: 'string',
          example: '写一首关于春天的诗',
        },
        systemPrompt: {
          type: 'string',
          example: '你是一个专业的诗人',
        },
        model: {
          type: 'string',
          example: AIModel.GPT_4O_MINI,
        },
      },
      required: ['provider', 'prompt'],
    },
  })
  async simpleChat(
    @Body()
    body: {
      provider: AIProvider
      prompt: string
      systemPrompt?: string
      model?: string
    }
  ) {
    this.logger.info(`简单对话请求: ${body.provider}`, 'AIController')

    try {
      const content = await this.aiService.simpleChat(
        body.provider,
        body.prompt,
        body.systemPrompt,
        body.model
      )

      return {
        success: true,
        data: {
          provider: body.provider,
          model: body.model,
          content,
        },
      }
    } catch (error) {
      this.logger.error(
        '简单对话失败',
        error instanceof Error ? error.stack : String(error),
        'AIController'
      )
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 获取可用的 Provider 列表
   */
  @Get('providers')
  @ApiOperation({
    summary: '获取可用的 AI Provider',
    description: '列出所有已配置并可用的 AI Provider',
  })
  async getProviders() {
    try {
      const providers = this.aiService.getAvailableProviders()
      return {
        success: true,
        data: {
          providers,
          count: providers.length,
        },
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 检查 Provider 状态
   */
  @Get('providers/check')
  @ApiOperation({
    summary: '检查 Provider 状态',
    description: '检查指定 Provider 是否可用',
  })
  @ApiQuery({
    name: 'provider',
    enum: AIProvider,
    required: true,
  })
  async checkProvider(@Query('provider') provider: AIProvider) {
    try {
      const available = await this.aiService.checkProvider(provider)
      return {
        success: true,
        data: {
          provider,
          available,
        },
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 健康检查
   */
  @Get('health')
  @ApiOperation({
    summary: 'AI 服务健康检查',
    description: '检查 AI 服务和所有 Provider 的健康状态',
  })
  async healthCheck() {
    try {
      const health = await this.aiService.healthCheck()
      return {
        success: true,
        data: health,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 测试接口 - OpenAI
   */
  @Get('test/openai')
  @ApiOperation({
    summary: '测试 OpenAI',
    description: '快速测试 OpenAI 是否配置正确',
  })
  async testOpenAI() {
    try {
      const content = await this.aiService.simpleChat(
        AIProvider.OPENAI,
        '请用一句话介绍你自己'
      )

      return {
        success: true,
        message: 'OpenAI 测试成功',
        data: { content },
      }
    } catch (error) {
      return {
        success: false,
        message: 'OpenAI 测试失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 测试接口 - Claude
   */
  @Get('test/claude')
  @ApiOperation({
    summary: '测试 Claude',
    description: '快速测试 Claude 是否配置正确',
  })
  async testClaude() {
    try {
      const content = await this.aiService.simpleChat(
        AIProvider.CLAUDE,
        '请用一句话介绍你自己'
      )

      return {
        success: true,
        message: 'Claude 测试成功',
        data: { content },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Claude 测试失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 测试接口 - Gemini
   */
  @Get('test/gemini')
  @ApiOperation({
    summary: '测试 Gemini',
    description: '快速测试 Gemini 是否配置正确',
  })
  async testGemini() {
    try {
      const content = await this.aiService.simpleChat(
        AIProvider.GEMINI,
        '请用一句话介绍你自己'
      )

      return {
        success: true,
        message: 'Gemini 测试成功',
        data: { content },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Gemini 测试失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 测试接口 - 豆包（同步）
   */
  @Get('test/doubao')
  @ApiOperation({
    summary: '测试豆包（同步）',
    description: '快速测试豆包是否配置正确，同步等待结果',
  })
  async testDoubao() {
    try {
      const content = await this.aiService.simpleChat(
        AIProvider.DOUBAO,
        '请用一句话介绍你自己'
      )

      return {
        success: true,
        message: '豆包测试成功',
        data: { content },
      }
    } catch (error) {
      return {
        success: false,
        message: '豆包测试失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 测试接口 - 豆包队列（异步）
   */
  @Post('test/doubao/queue')
  @ApiOperation({
    summary: '测试豆包（队列异步）',
    description: '将豆包调用添加到队列中异步处理，适合长时间任务',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          example: '写一首关于秋天的诗',
          description: '用户输入',
        },
        systemPrompt: {
          type: 'string',
          example: '你是一个专业的诗人',
          description: '系统提示词（可选）',
        },
        model: {
          type: 'string',
          example: 'doubao-seed-1-6',
          description: '模型名称（可选，使用默认）',
        },
        waitForResult: {
          type: 'boolean',
          example: false,
          description: '是否等待结果（true=同步，false=异步）',
        },
        priority: {
          type: 'string',
          enum: ['low', 'normal', 'high', 'urgent'],
          example: 'normal',
          description: '任务优先级',
        },
      },
      required: ['prompt'],
    },
  })
  @ApiResponse({
    status: 200,
    description: '任务已添加到队列',
  })
  async testDoubaoQueue(
    @Body()
    body: {
      prompt: string
      systemPrompt?: string
      model?: string
      waitForResult?: boolean
      priority?: 'low' | 'normal' | 'high' | 'urgent'
    }
  ) {
    try {
      // 定义任务回调（用于日志和监控）
      const callbacks = {
        onStart: (taskId: string) => {
          this.logger.info(`🚀 豆包任务开始: ${taskId}`, 'AIController')
        },
        onSuccess: (taskId: string, result: any) => {
          this.logger.info(
            `✅ 豆包任务成功: ${taskId} - 内容长度: ${result.content?.length || 0} 字符`,
            'AIController'
          )
        },
        onError: (taskId: string, error: Error) => {
          this.logger.error(
            `❌ 豆包任务失败: ${taskId}`,
            error.stack,
            'AIController'
          )
        },
        onComplete: (taskId: string) => {
          this.logger.info(`🏁 豆包任务完成: ${taskId}`, 'AIController')
        },
      }

      // 添加任务到队列（带回调）
      const taskInfo = await this.aiTasksService.addSimpleChatTask(
        {
          provider: AIProvider.DOUBAO,
          prompt: body.prompt,
          systemPrompt: body.systemPrompt,
          model: body.model,
        },
        body.priority || 'normal',
        callbacks // 传入回调
      )

      // 如果需要等待结果
      if (body.waitForResult) {
        this.logger.info(`等待豆包任务完成: ${taskInfo.taskId}`, 'AIController')
        
        const result = await this.aiTasksService.waitForTask(taskInfo.taskId, 120000)

        return {
          success: true,
          message: '豆包任务处理完成',
          mode: 'sync',
          data: {
            taskId: taskInfo.taskId,
            result,
          },
        }
      } else {
        return {
          success: true,
          message: '豆包任务已添加到队列（后台处理中）',
          mode: 'async',
          data: {
            taskId: taskInfo.taskId,
            status: taskInfo.status,
            estimatedTime: '10-30秒',
            checkUrl: `/api/v1/ai/tasks/${taskInfo.taskId}`,
          },
        }
      }
    } catch (error) {
      this.logger.error(
        '豆包队列任务失败',
        error instanceof Error ? error.stack : String(error),
        'AIController'
      )
      return {
        success: false,
        message: '豆包队列任务失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 通用 AI 队列接口
   */
  @Post('queue')
  @ApiOperation({
    summary: 'AI 聊天队列（通用）',
    description: '将任意 AI Provider 的聊天请求添加到队列',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        provider: {
          type: 'string',
          enum: Object.values(AIProvider),
          example: AIProvider.DOUBAO,
        },
        prompt: { type: 'string', example: '介绍一下你自己' },
        systemPrompt: { type: 'string', example: '你是一个AI助手' },
        model: { type: 'string' },
        waitForResult: { type: 'boolean', example: false },
        priority: {
          type: 'string',
          enum: ['low', 'normal', 'high', 'urgent'],
          example: 'normal',
        },
      },
      required: ['provider', 'prompt'],
    },
  })
  async addAITaskToQueue(
    @Body()
    body: {
      provider: AIProvider
      prompt: string
      systemPrompt?: string
      model?: string
      waitForResult?: boolean
      priority?: 'low' | 'normal' | 'high' | 'urgent'
    }
  ) {
    try {
      // 定义任务回调
      const callbacks = {
        onStart: (taskId: string) => {
          this.logger.info(`🚀 AI 任务开始: ${taskId} [${body.provider}]`, 'AIController')
        },
        onSuccess: (taskId: string, result: any) => {
          this.logger.info(
            `✅ AI 任务成功: ${taskId} [${body.provider}] - 内容: ${result.content?.substring(0, 50)}...`,
            'AIController'
          )
        },
        onError: (taskId: string, error: Error) => {
          this.logger.error(
            `❌ AI 任务失败: ${taskId} [${body.provider}] - ${error.message}`,
            error.stack,
            'AIController'
          )
        },
        onComplete: (taskId: string) => {
          this.logger.info(`🏁 AI 任务完成: ${taskId} [${body.provider}]`, 'AIController')
        },
      }

      // 添加任务到队列（带回调）
      const taskInfo = await this.aiTasksService.addSimpleChatTask(
        {
          provider: body.provider,
          prompt: body.prompt,
          systemPrompt: body.systemPrompt,
          model: body.model,
        },
        body.priority || 'normal',
        callbacks
      )

      if (body.waitForResult) {
        const result = await this.aiTasksService.waitForTask(taskInfo.taskId)
        return {
          success: true,
          message: 'AI 任务处理完成',
          mode: 'sync',
          data: { taskId: taskInfo.taskId, result },
        }
      } else {
        return {
          success: true,
          message: 'AI 任务已添加到队列（后台处理中）',
          mode: 'async',
          data: {
            ...taskInfo,
            estimatedTime: '10-30秒',
            checkUrl: `/api/v1/ai/tasks/${taskInfo.taskId}`,
          },
        }
      }
    } catch (error) {
      return {
        success: false,
        message: 'AI 队列任务失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 获取 AI 任务状态
   */
  @Get('tasks/:taskId')
  @ApiOperation({
    summary: '获取 AI 任务状态',
    description: '查询队列中 AI 任务的处理状态和结果',
  })
  @ApiParam({ name: 'taskId', description: '任务ID' })
  @ApiResponse({ status: 200, description: '任务信息获取成功' })
  @ApiResponse({ status: 404, description: '任务不存在' })
  async getAITaskStatus(@Param('taskId') taskId: string) {
    try {
      const taskStatus = await this.aiTasksService.getTaskStatus(taskId)

      if (!taskStatus) {
        return {
          success: false,
          message: '任务不存在',
          taskId,
        }
      }

      return {
        success: true,
        message: '任务信息获取成功',
        data: taskStatus,
      }
    } catch (error) {
      return {
        success: false,
        message: '获取任务状态失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 等待 AI 任务完成
   */
  @Get('tasks/:taskId/wait')
  @ApiOperation({
    summary: '等待 AI 任务完成',
    description: '等待指定的 AI 任务完成并返回结果',
  })
  @ApiParam({ name: 'taskId', description: '任务ID' })
  @ApiQuery({
    name: 'timeout',
    required: false,
    type: 'number',
    description: '超时时间（毫秒），默认120秒',
  })
  @ApiResponse({ status: 200, description: '任务完成' })
  @ApiResponse({ status: 408, description: '等待超时' })
  async waitForAITask(
    @Param('taskId') taskId: string,
    @Query('timeout') timeout?: number
  ) {
    try {
      const result = await this.aiTasksService.waitForTask(
        taskId,
        timeout ? parseInt(timeout as any) : 120000
      )

      return {
        success: true,
        message: 'AI 任务完成',
        data: {
          taskId,
          result,
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'AI 任务等待失败或超时',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }
}

