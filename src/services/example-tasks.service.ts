/**
 * 示例任务服务
 * 
 * 展示如何使用统一队列服务的完整示例
 */

import { injectable, inject } from 'inversify'
import { TYPES } from '@/core/di'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { IQueueService, TaskHandler } from '@/services/queue.service'

/**
 * 示例任务服务
 * 
 * 演示各种任务类型的处理方式
 */
@injectable()
export class ExampleTasksService {
  constructor(
    @inject(TYPES.Logger) private logger: ILogger,
    @inject(TYPES.QueueService) private queueService: IQueueService
  ) {
    this.initializeTaskHandlers()
  }

  // ================================
  // 开发者友好的公共方法
  // ================================

  /**
   * 发送邮件（异步）
   */
  async sendEmailAsync(emailData: {
    to: string
    subject: string
    content: string
    priority?: 'low' | 'normal' | 'high' | 'urgent'
  }): Promise<string> {
    const task = await this.queueService.addTask('send_email', emailData, {
      priority: emailData.priority || 'normal',
    })
    return task.id
  }

  /**
   * 发送邮件（同步）
   */
  async sendEmailSync(emailData: {
    to: string
    subject: string
    content: string
    priority?: 'low' | 'normal' | 'high' | 'urgent'
  }): Promise<string> {
    const taskId = await this.sendEmailAsync(emailData)
    return await this.queueService.waitForTask<string>(taskId)
  }

  /**
   * 处理文件（异步）
   */
  async processFileAsync(fileData: {
    filePath: string
    operation: 'compress' | 'convert' | 'analyze'
    options?: Record<string, any>
  }): Promise<string> {
    const task = await this.queueService.addTask('process_file', fileData, {
      priority: 'high',
      timeout: 60000,
    })
    return task.id
  }

  /**
   * 批量处理任务
   */
  async processBatch(tasks: Array<{
    type: string
    data: any
    priority?: 'low' | 'normal' | 'high' | 'urgent'
  }>): Promise<string[]> {
    const addedTasks = await this.queueService.addBatchTasks(
      tasks.map(({ type, data, priority }) => ({
        type,
        data,
        options: { priority: priority || 'normal' }
      }))
    )
    return addedTasks.map(task => task.id)
  }

  // ================================
  // 私有方法 - 任务处理器初始化
  // ================================

  /**
   * 初始化任务处理器
   */
  private initializeTaskHandlers(): void {
    this.logger.info('初始化示例任务处理器', 'ExampleTasksService')

    // 注册邮件发送处理器
    this.queueService.registerProcessor('send_email', async (data: {
      to: string
      subject: string
      content: string
    }) => {
      this.logger.debug(`处理邮件任务: ${data.to}`, 'ExampleTasksService')

      // 模拟邮件发送
      await this.delay(1000 + Math.random() * 2000)

      // 模拟偶尔失败（10%概率）
      if (Math.random() < 0.1) {
        throw new Error('邮件服务器连接失败')
      }

      const result = `邮件已发送到 ${data.to}: ${data.subject}`
      this.logger.debug(`邮件发送结果: ${result}`, 'ExampleTasksService')
      return result
    })

    // 注册文件处理处理器
    this.queueService.registerProcessor('process_file', async (data: {
      filePath: string
      operation: 'compress' | 'convert' | 'analyze'
      options?: Record<string, any>
    }) => {
      this.logger.debug(`处理文件任务: ${data.filePath} (${data.operation})`, 'ExampleTasksService')

      // 模拟文件处理过程
      const steps = 10
      for (let i = 1; i <= steps; i++) {
        await this.delay(500)
        // 这里可以触发进度回调
        const progress = (i / steps) * 100
        this.logger.debug(`文件处理进度: ${progress}%`, 'ExampleTasksService')
      }

      const result = `文件 ${data.filePath} ${data.operation} 处理完成`
      this.logger.debug(`文件处理结果: ${result}`, 'ExampleTasksService')
      return result
    })

    // 注册数据分析处理器
    this.queueService.registerProcessor('analyze_data', async (data: {
      dataset: string
      analysisType: 'summary' | 'detailed' | 'trend'
      parameters?: Record<string, any>
    }) => {
      this.logger.debug(`处理数据分析任务: ${data.dataset}`, 'ExampleTasksService')

      // 模拟数据分析
      await this.delay(2000 + Math.random() * 3000)

      const result = `数据集 ${data.dataset} 的 ${data.analysisType} 分析已完成`
      this.logger.debug(`数据分析结果: ${result}`, 'ExampleTasksService')
      return result
    })

    // 注册报告生成处理器
    this.queueService.registerProcessor('generate_report', async (data: {
      reportType: 'daily' | 'weekly' | 'monthly'
      dateRange: { start: string; end: string }
      recipients: string[]
    }) => {
      this.logger.debug(`处理报告生成任务: ${data.reportType}`, 'ExampleTasksService')

      // 模拟报告生成
      await this.delay(3000 + Math.random() * 5000)

      const result = `${data.reportType} 报告生成完成，发送给 ${data.recipients.length} 个收件人`
      this.logger.debug(`报告生成结果: ${result}`, 'ExampleTasksService')
      return result
    })

    this.logger.info('示例任务处理器初始化完成', 'ExampleTasksService')
  }

  /**
   * 延迟工具方法
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
