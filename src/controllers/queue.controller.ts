/**
 * 统一队列控制器
 * 
 * 提供完整的队列管理和任务处理 API
 */

import { 
  Controller, 
  Get, 
  Post, 
  Delete,
  Param, 
  Body,
  Query,
  Inject 
} from '@nestjs/common'
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiBearerAuth
} from '@nestjs/swagger'
import { IQueueService, TaskStatus, TaskPriority } from '@/services/queue.service'
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { UserRole } from '@/modules/auth/interfaces/user.interface'
import { Public } from '@/modules/auth/decorators/public.decorator'

/**
 * 队列管理控制器
 * 需要JWT认证才能访问
 */
@ApiTags('任务队列')
@ApiBearerAuth('JWT-auth')
@Controller('queue')
export class QueueController {
  constructor(
    @Inject('QUEUE_SERVICE') private queueService: IQueueService,
    @Inject('LOGGER') private logger: any
  ) {}

  // ================================
  // 队列状态和管理 API
  // ================================

  /**
   * 获取队列状态
   * 普通用户可访问
   */
  @Get('status')
  @ApiOperation({ 
    summary: '获取队列状态',
    description: '获取任务队列的当前状态和统计信息'
  })
  @ApiResponse({ 
    status: 200, 
    description: '队列状态获取成功',
    schema: {
      type: 'object',
      properties: {
        pending: { type: 'number', description: '等待中的任务数' },
        processing: { type: 'number', description: '处理中的任务数' },
        completed: { type: 'number', description: '已完成的任务数' },
        failed: { type: 'number', description: '失败的任务数' },
        cancelled: { type: 'number', description: '已取消的任务数' },
        total: { type: 'number', description: '总任务数' },
        maxConcurrency: { type: 'number', description: '最大并发数' },
        maxSize: { type: 'number', description: '队列最大大小' },
        isHealthy: { type: 'boolean', description: '队列是否健康' }
      }
    }
  })
  async getQueueStatus() {
    this.logger.debug('获取队列状态', 'QueueController')
    return await this.queueService.getStatus()
  }

  /**
   * 获取队列统计信息
   */
  @Get('stats')
  @ApiOperation({ 
    summary: '获取队列统计信息',
    description: '获取队列的性能统计信息'
  })
  @ApiResponse({ status: 200, description: '统计信息获取成功' })
  async getQueueStats() {
    this.logger.debug('获取队列统计信息', 'QueueController')
    
    const stats = await this.queueService.getStats()
    const status = await this.queueService.getStatus()
    
    return {
      statistics: stats,
      currentStatus: status,
      timestamp: new Date(),
    }
  }

  /**
   * 队列健康检查
   */
  @Get('health')
  @ApiOperation({ 
    summary: '队列健康检查',
    description: '检查任务队列的健康状态'
  })
  @ApiResponse({ status: 200, description: '健康检查完成' })
  async queueHealthCheck() {
    this.logger.debug('执行队列健康检查', 'QueueController')
    
    try {
      const status = await this.queueService.getStatus()
      const stats = await this.queueService.getStats()
      
      return {
        status: status.isHealthy ? 'healthy' : 'degraded',
        lastCheck: new Date(),
        details: {
          queueStatus: status,
          statistics: stats,
        },
      }
    } catch (error) {
      return {
        status: 'unhealthy',
        lastCheck: new Date(),
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  // ================================
  // 任务管理 API
  // ================================

  /**
   * 获取任务列表
   */
  @Get('tasks')
  @ApiOperation({ 
    summary: '获取任务列表',
    description: '获取队列中的任务列表，支持按状态过滤'
  })
  @ApiQuery({ 
    name: 'status', 
    required: false, 
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    description: '可选的任务状态过滤'
  })
  @ApiQuery({ 
    name: 'limit', 
    required: false, 
    type: 'number',
    description: '返回任务数量限制，默认100'
  })
  @ApiResponse({ status: 200, description: '任务列表获取成功' })
  async getTasks(
    @Query('status') status?: TaskStatus,
    @Query('limit') limit?: number
  ) {
    this.logger.debug(`获取任务列表，状态过滤: ${status || '全部'}`, 'QueueController')
    
    const tasks = await this.queueService.getTasks(status, limit || 100)
    
    return {
      tasks: tasks.map(task => ({
        id: task.id,
        type: task.type,
        status: task.status,
        priority: task.priority,
        createdAt: task.createdAt,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
        retries: task.retries,
        maxRetries: task.maxRetries,
        error: task.error,
        // 不返回敏感的任务数据和结果
      })),
      total: tasks.length,
      filter: status || 'all',
    }
  }

  /**
   * 获取特定任务详情
   */
  @Get('tasks/:taskId')
  @ApiOperation({ 
    summary: '获取任务详情',
    description: '获取指定任务的详细信息'
  })
  @ApiParam({ name: 'taskId', description: '任务 ID' })
  @ApiResponse({ status: 200, description: '任务详情获取成功' })
  @ApiResponse({ status: 404, description: '任务不存在' })
  async getTask(@Param('taskId') taskId: string) {
    this.logger.debug(`获取任务详情: ${taskId}`, 'QueueController')
    
    const task = await this.queueService.getTask(taskId)
    
    if (!task) {
      return {
        error: '任务不存在',
        taskId,
      }
    }

    return { 
      task: {
        ...task,
        // 隐藏敏感数据，只显示基本信息
        data: task.data ? '任务数据已隐藏' : undefined,
      }
    }
  }

  /**
   * 取消任务
   * 仅管理员可取消他人任务
   */
  @Roles(UserRole.ADMIN, UserRole.USER)
  @Delete('tasks/:taskId')
  @ApiOperation({ 
    summary: '取消任务',
    description: '取消指定的任务（仅限等待中的任务）'
  })
  @ApiParam({ name: 'taskId', description: '任务 ID' })
  @ApiResponse({ status: 200, description: '任务取消成功' })
  @ApiResponse({ status: 400, description: '任务无法取消' })
  async cancelTask(@Param('taskId') taskId: string) {
    this.logger.info(`取消任务: ${taskId}`, 'QueueController')
    
    const success = await this.queueService.cancelTask(taskId)
    
    return {
      success,
      message: success ? '任务取消成功' : '任务无法取消（可能已在处理中或已完成）',
      taskId,
    }
  }

  // ================================
  // 队列控制 API
  // ================================

  /**
   * 暂停队列处理
   * 仅管理员可访问
   */
  @Roles(UserRole.ADMIN)
  @Post('pause')
  @ApiOperation({ 
    summary: '暂停队列处理',
    description: '暂停队列的任务处理，已在处理的任务会继续完成'
  })
  @ApiResponse({ status: 200, description: '队列已暂停' })
  async pauseQueue() {
    this.logger.info('暂停队列处理', 'QueueController')
    
    await this.queueService.pause()
    
    return {
      success: true,
      message: '队列处理已暂停',
      timestamp: new Date(),
    }
  }

  /**
   * 恢复队列处理
   * 仅管理员可访问
   */
  @Roles(UserRole.ADMIN)
  @Post('resume')
  @ApiOperation({ 
    summary: '恢复队列处理',
    description: '恢复队列的任务处理'
  })
  @ApiResponse({ status: 200, description: '队列已恢复' })
  async resumeQueue() {
    this.logger.info('恢复队列处理', 'QueueController')
    
    await this.queueService.resume()
    
    return {
      success: true,
      message: '队列处理已恢复',
      timestamp: new Date(),
    }
  }

  /**
   * 清理已完成的任务
   * 仅管理员可访问
   */
  @Roles(UserRole.ADMIN)
  @Post('cleanup')
  @ApiOperation({ 
    summary: '清理已完成任务',
    description: '手动触发已完成任务的清理'
  })
  @ApiBody({
    required: false,
    schema: {
      type: 'object',
      properties: {
        olderThan: { type: 'number', description: '清理多久之前的任务（毫秒），默认5分钟' }
      }
    }
  })
  @ApiResponse({ status: 200, description: '清理完成' })
  async cleanupTasks(@Body() body?: { olderThan?: number }) {
    this.logger.info('手动清理已完成任务', 'QueueController')
    
    try {
      const cleanedCount = await this.queueService.cleanup(body?.olderThan)
      
      return {
        success: true,
        message: '任务清理完成',
        cleanedCount,
        timestamp: new Date(),
      }
    } catch (error) {
      this.logger.error(
        '任务清理失败',
        error instanceof Error ? error.stack : String(error),
        'QueueController'
      )
      
      return {
        success: false,
        message: '任务清理失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 清空队列
   * 仅管理员可访问（危险操作）
   */
  @Roles(UserRole.ADMIN)
  @Post('clear')
  @ApiOperation({ 
    summary: '清空队列',
    description: '清空队列中的所有任务（危险操作）'
  })
  @ApiResponse({ status: 200, description: '队列已清空' })
  async clearQueue() {
    this.logger.warn('清空队列中的所有任务', 'QueueController')
    
    try {
      await this.queueService.clear()
      
      return {
        success: true,
        message: '队列已清空',
        timestamp: new Date(),
      }
    } catch (error) {
      return {
        success: false,
        message: '清空队列失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  // ================================
  // 示例任务 API（演示用法）
  // ================================

  /**
   * 添加邮件发送任务（异步）
   */
  @Post('examples/email')
  @ApiOperation({ 
    summary: '发送邮件任务示例',
    description: '演示如何使用队列服务处理邮件发送任务'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        to: { type: 'string', example: 'user@example.com' },
        subject: { type: 'string', example: '测试邮件' },
        content: { type: 'string', example: '这是一封测试邮件' },
        priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'], example: 'normal' },
        sync: { type: 'boolean', description: '是否同步等待结果', example: false }
      },
      required: ['to', 'subject', 'content']
    }
  })
  @ApiResponse({ status: 200, description: '邮件任务处理完成' })
  async sendEmail(@Body() emailData: {
    to: string
    subject: string
    content: string
    priority?: TaskPriority
    sync?: boolean
  }) {
    this.logger.info(`处理邮件发送请求: ${emailData.to}`, 'QueueController')
    
    try {
      // 添加任务到队列
      const task = await this.queueService.addTask('send_email', emailData, {
        priority: emailData.priority || 'normal',
        callbacks: {
          onStart: (task) => {
            this.logger.info(`开始发送邮件: ${task.id}`, 'QueueController')
          },
          onComplete: (task, result) => {
            this.logger.info(`邮件发送完成: ${task.id}`, 'QueueController')
          },
          onError: (task, error) => {
            this.logger.error(`邮件发送失败: ${task.id}`, error.stack, 'QueueController')
          },
        },
      })

      // 如果是同步模式，等待结果
      if (emailData.sync) {
        const result = await this.queueService.waitForTask(task.id)
        return {
          success: true,
          message: '邮件发送完成',
          taskId: task.id,
          result,
          mode: 'sync'
        }
      } else {
        return {
          success: true,
          message: '邮件任务已添加到队列',
          taskId: task.id,
          estimatedTime: '1-3秒',
          mode: 'async'
        }
      }

    } catch (error) {
      return {
        success: false,
        message: '邮件任务处理失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 添加文件处理任务
   */
  @Post('examples/file-process')
  @ApiOperation({ 
    summary: '文件处理任务示例',
    description: '演示如何使用队列服务处理文件'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', example: '/uploads/document.pdf' },
        operation: { type: 'string', enum: ['compress', 'convert', 'analyze'], example: 'compress' },
        options: { type: 'object', example: { quality: 80 } },
        priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'], example: 'high' }
      },
      required: ['filePath', 'operation']
    }
  })
  @ApiResponse({ status: 200, description: '文件处理任务已添加' })
  async processFile(@Body() fileData: {
    filePath: string
    operation: 'compress' | 'convert' | 'analyze'
    options?: Record<string, any>
    priority?: TaskPriority
  }) {
    this.logger.info(`添加文件处理任务: ${fileData.filePath}`, 'QueueController')
    
    try {
      const task = await this.queueService.addTask('process_file', fileData, {
        priority: fileData.priority || 'high',
        timeout: 60000, // 文件处理可能需要更长时间
        callbacks: {
          onStart: (task) => {
            this.logger.info(`开始处理文件: ${task.data.filePath}`, 'QueueController')
          },
          onComplete: (task, result) => {
            this.logger.info(`文件处理完成: ${task.id}`, 'QueueController')
          },
        },
      })

      return {
        success: true,
        message: '文件处理任务已添加到队列',
        taskId: task.id,
        estimatedTime: '5-10秒',
      }

    } catch (error) {
      return {
        success: false,
        message: '文件处理任务添加失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 批量添加任务
   */
  @Post('examples/batch')
  @ApiOperation({ 
    summary: '批量任务处理示例',
    description: '演示如何批量添加和处理任务'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', example: 'send_email' },
              data: { type: 'object', example: { to: 'user@example.com', subject: '批量邮件' } },
              priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'] }
            }
          }
        },
        waitForAll: { type: 'boolean', description: '是否等待所有任务完成', example: false }
      },
      required: ['tasks']
    }
  })
  @ApiResponse({ status: 200, description: '批量任务处理完成' })
  async processBatchTasks(@Body() batchData: {
    tasks: Array<{
      type: string
      data: any
      priority?: TaskPriority
    }>
    waitForAll?: boolean
  }) {
    this.logger.info(`批量添加任务，数量: ${batchData.tasks.length}`, 'QueueController')
    
    try {
      // 批量添加任务
      const tasks = await this.queueService.addBatchTasks(
        batchData.tasks.map(({ type, data, priority }) => ({
          type,
          data,
          options: { priority: priority || 'normal' }
        }))
      )

      const taskIds = tasks.map(task => task.id)

      // 如果需要等待所有任务完成
      if (batchData.waitForAll) {
        try {
          const results = await this.queueService.waitForBatch(taskIds, 60000)
          return {
            success: true,
            message: '批量任务全部完成',
            taskIds,
            results,
            mode: 'sync'
          }
        } catch (error) {
          return {
            success: false,
            message: '部分批量任务失败',
            taskIds,
            error: error instanceof Error ? error.message : String(error),
            mode: 'sync'
          }
        }
      } else {
        return {
          success: true,
          message: '批量任务已添加到队列',
          taskIds,
          totalTasks: tasks.length,
          mode: 'async'
        }
      }

    } catch (error) {
      return {
        success: false,
        message: '批量任务添加失败',
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * 等待任务完成
   */
  @Get('tasks/:taskId/wait')
  @ApiOperation({ 
    summary: '等待任务完成',
    description: '等待指定任务完成并返回结果'
  })
  @ApiParam({ name: 'taskId', description: '任务 ID' })
  @ApiQuery({ 
    name: 'timeout', 
    required: false, 
    type: 'number',
    description: '超时时间（毫秒），默认30秒'
  })
  @ApiResponse({ status: 200, description: '任务完成' })
  @ApiResponse({ status: 408, description: '等待超时' })
  async waitForTask(
    @Param('taskId') taskId: string,
    @Query('timeout') timeout?: number
  ) {
    this.logger.debug(`等待任务完成: ${taskId}`, 'QueueController')
    
    try {
      const result = await this.queueService.waitForTask(taskId, timeout || 30000)
      
      return {
        success: true,
        message: '任务完成',
        taskId,
        result,
      }
    } catch (error) {
      return {
        success: false,
        message: '任务等待失败',
        taskId,
        error: error instanceof Error ? error.message : String(error),
      }
    }
  }
}
