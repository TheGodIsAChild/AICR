import { Controller, Get, Inject } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { Public } from '@/modules/auth/decorators/public.decorator'

/**
 * 应用主控制器
 * 提供基础的 Hello World 接口
 */
@ApiTags('应用')
@Controller()
export class AppController {
  constructor(
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {}

  /**
   * Hello World 接口
   * @returns 欢迎消息
   */
  @Public() // 公开接口，不需要登录
  @Get()
  @ApiOperation({ summary: 'Hello World 接口' })
  @ApiResponse({ 
    status: 200, 
    description: '返回欢迎消息',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Hello World from KOA-AICR!' },
        timestamp: { type: 'string', example: '2024-01-01T00:00:00.000Z' },
        version: { type: 'string', example: '1.0.0' }
      }
    }
  })
  getHello(): object {
    this.logger.info('Hello World 接口被调用', 'AppController')
    
    return {
      message: 'Hello World from KOA-AICR!',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      description: '基于 NestJS + Inversify.js + TypeScript 的现代化后端应用'
    }
  }

  /**
   * 健康检查接口
   * @returns 应用状态信息
   */
  @Public() // 公开接口，不需要登录
  @Get('health')
  @ApiOperation({ summary: '健康检查接口' })
  @ApiResponse({ 
    status: 200, 
    description: '返回应用健康状态',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        uptime: { type: 'number', example: 12345 },
        timestamp: { type: 'string', example: '2024-01-01T00:00:00.000Z' }
      }
    }
  })
  getHealth(): object {
    this.logger.info('健康检查接口被调用', 'AppController')
    
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version
    }
  }
}