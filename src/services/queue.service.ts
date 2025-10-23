/**
 * 统一队列服务
 * 
 * 整合了所有队列相关功能的统一服务，为开发者提供黑盒化的队列能力
 * 
 * 功能特性：
 * - 简单易用的 API 接口
 * - 自动任务处理和生命周期管理
 * - 支持优先级和并发控制
 * - 完整的回调和事件系统
 * - 内置统计和监控功能
 */

import { injectable, inject } from 'inversify'
import { TYPES } from '@/core/di'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { IConfigService } from '@/shared/interfaces/config.interface'

// ================================
// 类型定义
// ================================

/**
 * 任务优先级
 */
export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent'

/**
 * 任务状态
 */
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'

/**
 * 任务接口
 */
export interface Task<T = any, R = any> {
  id: string
  type: string
  data: T
  status: TaskStatus
  priority: TaskPriority
  createdAt: Date
  startedAt?: Date
  completedAt?: Date
  result?: R
  error?: string
  retries: number
  maxRetries: number
  timeout: number
}

/**
 * 任务处理器函数类型
 */
export type TaskProcessor<T, R> = (data: T, task: Task<T, R>) => Promise<R>

/**
 * 任务生命周期回调
 */
export interface TaskCallbacks<T = any, R = any> {
  onStart?: (task: Task<T, R>) => void
  onProgress?: (task: Task<T, R>, progress: number) => void
  onComplete?: (task: Task<T, R>, result: R) => void
  onError?: (task: Task<T, R>, error: Error) => void
  onCancel?: (task: Task<T, R>) => void
}

/**
 * 队列状态
 */
export interface QueueStatus {
  pending: number
  processing: number
  completed: number
  failed: number
  cancelled: number
  total: number
  maxConcurrency: number
  maxSize: number
  isHealthy: boolean
}

/**
 * 队列统计
 */
export interface QueueStats {
  totalProcessed: number
  averageProcessingTime: number
  successRate: number
  errorRate: number
  throughputPerMinute: number
  uptime: number
}

// ================================
// 队列服务接口
// ================================

/**
 * 队列服务接口
 */
export interface IQueueService {
  // 任务管理
  addTask<T, R>(type: string, data: T, options?: TaskOptions<T, R>): Promise<Task<T, R>>
  getTask<T, R>(taskId: string): Promise<Task<T, R> | null>
  cancelTask(taskId: string): Promise<boolean>
  waitForTask<R>(taskId: string, timeout?: number): Promise<R>

  // 处理器管理
  registerProcessor<T, R>(type: string, processor: TaskProcessor<T, R>): void
  unregisterProcessor(type: string): void

  // 队列控制
  pause(): Promise<void>
  resume(): Promise<void>
  clear(): Promise<void>
  cleanup(olderThan?: number): Promise<number>

  // 状态查询
  getStatus(): Promise<QueueStatus>
  getStats(): Promise<QueueStats>
  getTasks<T, R>(status?: TaskStatus, limit?: number): Promise<Task<T, R>[]>
  
  // 批量操作
  addBatchTasks<T, R>(tasks: Array<{ type: string; data: T; options?: TaskOptions<T, R> }>): Promise<Task<T, R>[]>
  waitForBatch<R>(taskIds: string[], timeout?: number): Promise<R[]>
}

/**
 * 任务选项
 */
export interface TaskOptions<T = any, R = any> {
  priority?: TaskPriority
  timeout?: number
  maxRetries?: number
  callbacks?: TaskCallbacks<T, R>
}

// ================================
// 统一队列服务实现
// ================================

/**
 * 统一队列服务
 * 
 * 整合了任务队列、多进程管理、回调系统等所有功能
 */
@injectable()
export class UnifiedQueueService implements IQueueService {
  /**
   * 任务存储
   */
  private tasks = new Map<string, Task>()

  /**
   * 等待队列（按优先级排序）
   */
  private pendingQueue: Task[] = []

  /**
   * 处理中的任务
   */
  private processingTasks = new Map<string, Task>()

  /**
   * 已完成的任务
   */
  private completedTasks = new Map<string, Task>()

  /**
   * 失败的任务
   */
  private failedTasks = new Map<string, Task>()

  /**
   * 已取消的任务
   */
  private cancelledTasks = new Map<string, Task>()

  /**
   * 任务处理器注册表
   */
  private processors = new Map<string, TaskProcessor<any, any>>()

  /**
   * 任务回调注册表
   */
  private taskCallbacks = new Map<string, TaskCallbacks<any, any>>()

  /**
   * 等待任务完成的 Promise 注册表
   */
  private waitingPromises = new Map<string, {
    resolve: (result: any) => void
    reject: (error: Error) => void
    timeout?: NodeJS.Timeout
  }>()

  /**
   * 队列配置
   */
  private config = {
    maxConcurrency: 6,
    maxSize: 1000,
    defaultTimeout: 30000,
    defaultMaxRetries: 3,
    enablePriority: true,
    cleanupInterval: 60000,
  }

  /**
   * 队列统计信息
   */
  private stats = {
    totalProcessed: 0,
    totalProcessingTime: 0,
    successCount: 0,
    errorCount: 0,
    startTime: Date.now(),
  }

  /**
   * 队列是否暂停
   */
  private isPaused = false

  /**
   * 处理循环定时器
   */
  private processingInterval?: NodeJS.Timeout

  /**
   * 清理定时器
   */
  private cleanupTimer?: NodeJS.Timeout

  constructor(
    @inject(TYPES.Logger) private logger: ILogger,
    @inject(TYPES.ConfigService) private configService: IConfigService
  ) {
    this.initializeService()
  }

  // ================================
  // 公共 API 方法
  // ================================

  /**
   * 添加任务到队列
   */
  async addTask<T, R>(
    type: string,
    data: T,
    options?: TaskOptions<T, R>
  ): Promise<Task<T, R>> {
    this.logger.debug(`添加任务到队列: ${type}`, 'UnifiedQueueService')

    // 检查队列是否已满
    if (this.tasks.size >= this.config.maxSize) {
      throw new Error('队列已满，无法添加新任务')
    }

    // 检查是否有注册的处理器
    if (!this.processors.has(type)) {
      throw new Error(`未找到任务类型 "${type}" 的处理器，请先使用 registerProcessor() 注册处理器`)
    }

    // 生成任务ID
    const taskId = this.generateTaskId()

    // 创建任务
    const task: Task<T, R> = {
      id: taskId,
      type,
      data,
      status: 'pending',
      priority: options?.priority || 'normal',
      createdAt: new Date(),
      retries: 0,
      maxRetries: options?.maxRetries || this.config.defaultMaxRetries,
      timeout: options?.timeout || this.config.defaultTimeout,
    }

    // 存储任务
    this.tasks.set(taskId, task)

    // 注册回调
    if (options?.callbacks) {
      this.taskCallbacks.set(taskId, options.callbacks)
    }

    // 添加到等待队列
    this.pendingQueue.push(task)

    // 如果启用优先级，对队列排序
    if (this.config.enablePriority) {
      this.sortPendingQueue()
    }

    this.logger.info(`任务已添加到队列: ${taskId} (${type})`, 'UnifiedQueueService')
    return task
  }

  /**
   * 注册任务处理器
   */
  registerProcessor<T, R>(type: string, processor: TaskProcessor<T, R>): void {
    this.logger.info(`注册任务处理器: ${type}`, 'UnifiedQueueService')
    this.processors.set(type, processor)
  }

  /**
   * 注销任务处理器
   */
  unregisterProcessor(type: string): void {
    this.logger.info(`注销任务处理器: ${type}`, 'UnifiedQueueService')
    this.processors.delete(type)
  }

  /**
   * 获取任务状态
   */
  async getTask<T, R>(taskId: string): Promise<Task<T, R> | null> {
    const task = this.tasks.get(taskId)
    return task ? { ...task } as Task<T, R> : null
  }

  /**
   * 等待任务完成
   */
  async waitForTask<R>(taskId: string, timeout = 30000): Promise<R> {
    const task = this.tasks.get(taskId)
    if (!task) {
      throw new Error(`任务不存在: ${taskId}`)
    }

    // 如果任务已经完成
    if (task.status === 'completed') {
      return task.result as R
    }

    // 如果任务已经失败
    if (task.status === 'failed') {
      throw new Error(task.error || '任务处理失败')
    }

    // 如果任务已经取消
    if (task.status === 'cancelled') {
      throw new Error('任务已取消')
    }

    return new Promise<R>((resolve, reject) => {
      // 设置超时
      const timeoutHandle = setTimeout(() => {
        this.waitingPromises.delete(taskId)
        reject(new Error(`任务 ${taskId} 等待超时`))
      }, timeout)

      // 注册等待 Promise
      this.waitingPromises.set(taskId, {
        resolve,
        reject,
        timeout: timeoutHandle,
      })
    })
  }

  /**
   * 取消任务
   */
  async cancelTask(taskId: string): Promise<boolean> {
    const task = this.tasks.get(taskId)
    if (!task) {
      return false
    }

    // 只能取消等待中的任务
    if (task.status !== 'pending') {
      return false
    }

    // 更新任务状态
    task.status = 'cancelled'
    task.completedAt = new Date()

    // 从等待队列中移除
    const index = this.pendingQueue.findIndex(t => t.id === taskId)
    if (index !== -1) {
      this.pendingQueue.splice(index, 1)
    }

    // 移动到取消任务集合
    this.cancelledTasks.set(taskId, task)

    // 触发取消回调
    const callbacks = this.taskCallbacks.get(taskId)
    if (callbacks?.onCancel) {
      callbacks.onCancel(task)
    }

    // 清理等待的 Promise
    this.resolveWaitingPromise(taskId, null, new Error('任务已取消'))

    this.logger.info(`任务已取消: ${taskId}`, 'UnifiedQueueService')
    return true
  }

  /**
   * 获取队列状态
   */
  async getStatus(): Promise<QueueStatus> {
    return {
      pending: this.pendingQueue.length,
      processing: this.processingTasks.size,
      completed: this.completedTasks.size,
      failed: this.failedTasks.size,
      cancelled: this.cancelledTasks.size,
      total: this.tasks.size,
      maxConcurrency: this.config.maxConcurrency,
      maxSize: this.config.maxSize,
      isHealthy: this.pendingQueue.length < this.config.maxSize && this.processingTasks.size <= this.config.maxConcurrency,
    }
  }

  /**
   * 获取队列统计信息
   */
  async getStats(): Promise<QueueStats> {
    const runningTime = Date.now() - this.stats.startTime
    const throughputPerMinute = this.stats.totalProcessed / (runningTime / 60000)

    return {
      totalProcessed: this.stats.totalProcessed,
      averageProcessingTime: this.stats.totalProcessed > 0 
        ? Math.round(this.stats.totalProcessingTime / this.stats.totalProcessed)
        : 0,
      successRate: this.stats.totalProcessed > 0 
        ? Math.round((this.stats.successCount / this.stats.totalProcessed) * 100) / 100
        : 0,
      errorRate: this.stats.totalProcessed > 0 
        ? Math.round((this.stats.errorCount / this.stats.totalProcessed) * 100) / 100
        : 0,
      throughputPerMinute: Math.round(throughputPerMinute * 100) / 100,
      uptime: Math.round(runningTime / 1000), // 秒
    }
  }

  /**
   * 获取任务列表
   */
  async getTasks<T, R>(status?: TaskStatus, limit = 100): Promise<Task<T, R>[]> {
    let tasks: Task[] = []

    switch (status) {
      case 'pending':
        tasks = [...this.pendingQueue]
        break
      case 'processing':
        tasks = Array.from(this.processingTasks.values())
        break
      case 'completed':
        tasks = Array.from(this.completedTasks.values())
        break
      case 'failed':
        tasks = Array.from(this.failedTasks.values())
        break
      case 'cancelled':
        tasks = Array.from(this.cancelledTasks.values())
        break
      default:
        tasks = Array.from(this.tasks.values())
    }

    return tasks.slice(0, limit).map(task => ({ ...task })) as Task<T, R>[]
  }

  /**
   * 批量添加任务
   */
  async addBatchTasks<T, R>(
    tasks: Array<{ type: string; data: T; options?: TaskOptions<T, R> }>
  ): Promise<Task<T, R>[]> {
    this.logger.info(`批量添加任务，数量: ${tasks.length}`, 'UnifiedQueueService')

    const addedTasks = await Promise.all(
      tasks.map(({ type, data, options }) => this.addTask<T, R>(type, data, options))
    )

    return addedTasks
  }

  /**
   * 等待批量任务完成
   */
  async waitForBatch<R>(taskIds: string[], timeout = 60000): Promise<R[]> {
    this.logger.info(`等待批量任务完成，数量: ${taskIds.length}`, 'UnifiedQueueService')

    const results = await Promise.allSettled(
      taskIds.map(taskId => this.waitForTask<R>(taskId, timeout))
    )

    return results.map(result => {
      if (result.status === 'fulfilled') {
        return result.value
      } else {
        throw result.reason
      }
    })
  }

  /**
   * 清理已完成的任务
   */
  async cleanup(olderThan = 300000): Promise<number> {
    const cutoffTime = Date.now() - olderThan
    let cleanedCount = 0

    // 清理已完成的任务
    for (const [taskId, task] of this.completedTasks.entries()) {
      if (task.completedAt && task.completedAt.getTime() < cutoffTime) {
        this.removeTask(taskId)
        cleanedCount++
      }
    }

    // 清理失败的任务
    for (const [taskId, task] of this.failedTasks.entries()) {
      if (task.completedAt && task.completedAt.getTime() < cutoffTime) {
        this.removeTask(taskId)
        cleanedCount++
      }
    }

    // 清理取消的任务
    for (const [taskId, task] of this.cancelledTasks.entries()) {
      if (task.completedAt && task.completedAt.getTime() < cutoffTime) {
        this.removeTask(taskId)
        cleanedCount++
      }
    }

    this.logger.info(`清理了 ${cleanedCount} 个旧任务`, 'UnifiedQueueService')
    return cleanedCount
  }

  /**
   * 暂停队列处理
   */
  async pause(): Promise<void> {
    this.logger.info('暂停队列处理', 'UnifiedQueueService')
    this.isPaused = true
  }

  /**
   * 恢复队列处理
   */
  async resume(): Promise<void> {
    this.logger.info('恢复队列处理', 'UnifiedQueueService')
    this.isPaused = false
  }

  /**
   * 清空队列
   */
  async clear(): Promise<void> {
    this.logger.warn('清空队列中的所有任务', 'UnifiedQueueService')

    // 取消所有等待中的任务
    for (const task of this.pendingQueue) {
      await this.cancelTask(task.id)
    }

    // 清理所有数据
    this.tasks.clear()
    this.pendingQueue.length = 0
    this.processingTasks.clear()
    this.completedTasks.clear()
    this.failedTasks.clear()
    this.cancelledTasks.clear()
    this.taskCallbacks.clear()
    this.waitingPromises.clear()
  }

  // ================================
  // 私有方法
  // ================================

  /**
   * 初始化服务
   */
  private initializeService(): void {
    this.logger.info('初始化统一队列服务', 'UnifiedQueueService')

    // 从配置中读取设置
    this.loadConfiguration()

    // 启动任务处理循环
    this.startTaskProcessing()

    // 启动清理定时器
    this.startCleanupTimer()

    this.logger.info(`统一队列服务初始化完成，最大并发: ${this.config.maxConcurrency}`, 'UnifiedQueueService')
  }

  /**
   * 加载配置
   */
  private loadConfiguration(): void {
    this.config.maxConcurrency = this.configService.get('QUEUE_MAX_CONCURRENCY', 6)
    this.config.maxSize = this.configService.get('QUEUE_MAX_SIZE', 1000)
    this.config.defaultTimeout = this.configService.get('QUEUE_DEFAULT_TIMEOUT', 30000)
    this.config.defaultMaxRetries = this.configService.get('QUEUE_DEFAULT_MAX_RETRIES', 3)
    this.config.enablePriority = this.configService.get('QUEUE_ENABLE_PRIORITY', 'true') === 'true'
    this.config.cleanupInterval = this.configService.get('QUEUE_CLEANUP_INTERVAL', 60000)

    this.logger.debug(`队列配置: ${JSON.stringify(this.config)}`, 'UnifiedQueueService')
  }

  /**
   * 启动任务处理循环
   */
  private startTaskProcessing(): void {
    this.processingInterval = setInterval(async () => {
      if (this.isPaused) {
        return
      }

      // 检查是否可以处理更多任务
      if (this.processingTasks.size >= this.config.maxConcurrency) {
        return
      }

      // 从队列中获取任务
      const task = this.pendingQueue.shift()
      if (!task) {
        return
      }

      // 开始处理任务
      await this.processTask(task)
    }, 100) // 每100ms检查一次
  }

  /**
   * 启动清理定时器
   */
  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(async () => {
      await this.cleanup()
    }, this.config.cleanupInterval)
  }

  /**
   * 处理单个任务
   */
  private async processTask(task: Task): Promise<void> {
    const startTime = Date.now()
    const processor = this.processors.get(task.type)
    const callbacks = this.taskCallbacks.get(task.id)

    if (!processor) {
      const error = `未找到任务类型 "${task.type}" 的处理器`
      await this.failTaskInternal(task, error)
      return
    }

    try {
      // 更新任务状态
      task.status = 'processing'
      task.startedAt = new Date()
      this.processingTasks.set(task.id, task)

      // 触发开始回调
      if (callbacks?.onStart) {
        callbacks.onStart(task)
      }

      this.logger.debug(`开始处理任务: ${task.id} (${task.type})`, 'UnifiedQueueService')

      // 设置任务超时
      const timeoutHandle = setTimeout(() => {
        this.failTaskInternal(task, '任务执行超时')
      }, task.timeout)

      // 执行任务处理器
      const result = await processor(task.data, task)

      // 清除超时
      clearTimeout(timeoutHandle)

      // 完成任务
      await this.completeTaskInternal(task, result)

      // 更新统计
      const processingTime = Date.now() - startTime
      this.updateStats(true, processingTime)

      this.logger.debug(`任务处理完成: ${task.id}, 耗时: ${processingTime}ms`, 'UnifiedQueueService')

    } catch (error) {
      const processingTime = Date.now() - startTime
      const errorMessage = error instanceof Error ? error.message : String(error)

      // 检查是否需要重试
      if (task.retries < task.maxRetries) {
        task.retries++
        task.status = 'pending'
        this.processingTasks.delete(task.id)
        this.pendingQueue.unshift(task) // 重新加入队列头部
        this.logger.warn(`任务重试: ${task.id}, 第 ${task.retries} 次重试`, 'UnifiedQueueService')
      } else {
        // 失败任务
        await this.failTaskInternal(task, errorMessage)
      }

      // 更新统计
      this.updateStats(false, processingTime)

      this.logger.error(`任务处理失败: ${task.id}`, error instanceof Error ? error.stack : String(error), 'UnifiedQueueService')
    }
  }

  /**
   * 完成任务（内部方法）
   */
  private async completeTaskInternal(task: Task, result: any): Promise<void> {
    task.status = 'completed'
    task.completedAt = new Date()
    task.result = result

    // 移动到已完成集合
    this.processingTasks.delete(task.id)
    this.completedTasks.set(task.id, task)

    // 触发完成回调
    const callbacks = this.taskCallbacks.get(task.id)
    if (callbacks?.onComplete) {
      callbacks.onComplete(task, result)
    }

    // 解析等待的 Promise
    this.resolveWaitingPromise(task.id, result)
  }

  /**
   * 失败任务（内部方法）
   */
  private async failTaskInternal(task: Task, errorMessage: string): Promise<void> {
    task.status = 'failed'
    task.completedAt = new Date()
    task.error = errorMessage

    // 移动到失败集合
    this.processingTasks.delete(task.id)
    this.failedTasks.set(task.id, task)

    // 触发错误回调
    const callbacks = this.taskCallbacks.get(task.id)
    if (callbacks?.onError) {
      callbacks.onError(task, new Error(errorMessage))
    }

    // 拒绝等待的 Promise
    this.resolveWaitingPromise(task.id, null, new Error(errorMessage))
  }

  /**
   * 解析等待的 Promise
   */
  private resolveWaitingPromise(taskId: string, result?: any, error?: Error): void {
    const waiting = this.waitingPromises.get(taskId)
    if (waiting) {
      if (waiting.timeout) {
        clearTimeout(waiting.timeout)
      }
      
      if (error) {
        waiting.reject(error)
      } else {
        waiting.resolve(result)
      }
      
      this.waitingPromises.delete(taskId)
    }
  }

  /**
   * 移除任务
   */
  private removeTask(taskId: string): void {
    this.tasks.delete(taskId)
    this.completedTasks.delete(taskId)
    this.failedTasks.delete(taskId)
    this.cancelledTasks.delete(taskId)
    this.taskCallbacks.delete(taskId)
  }

  /**
   * 对等待队列按优先级排序
   */
  private sortPendingQueue(): void {
    const priorityOrder = { urgent: 4, high: 3, normal: 2, low: 1 }
    this.pendingQueue.sort((a, b) => {
      const aPriority = priorityOrder[a.priority] || 2
      const bPriority = priorityOrder[b.priority] || 2
      if (bPriority !== aPriority) {
        return bPriority - aPriority
      }
      // 相同优先级按创建时间排序
      return a.createdAt.getTime() - b.createdAt.getTime()
    })
  }

  /**
   * 生成任务ID
   */
  private generateTaskId(): string {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * 更新统计信息
   */
  private updateStats(success: boolean, processingTime: number): void {
    this.stats.totalProcessed++
    this.stats.totalProcessingTime += processingTime

    if (success) {
      this.stats.successCount++
    } else {
      this.stats.errorCount++
    }
  }

  /**
   * 销毁服务
   */
  destroy(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval)
    }
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
    }
    
    // 清理所有等待的 Promise
    for (const [taskId, waiting] of this.waitingPromises.entries()) {
      if (waiting.timeout) {
        clearTimeout(waiting.timeout)
      }
      waiting.reject(new Error('队列服务已关闭'))
    }
    this.waitingPromises.clear()

    this.logger.info('统一队列服务已销毁', 'UnifiedQueueService')
  }
}

// ================================
// 便捷装饰器
// ================================

/**
 * 任务处理器装饰器
 */
export function TaskHandler(taskType: string) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value

    // 在服务初始化时自动注册处理器
    if (!target._taskHandlers) {
      target._taskHandlers = []
    }
    target._taskHandlers.push({ taskType, method: originalMethod })

    return descriptor
  }
}

/**
 * 自动注册任务处理器的类装饰器
 */
export function AutoRegisterTaskHandlers<T extends { new(...args: any[]): {} }>(constructor: T) {
  return class extends constructor {
    constructor(...args: any[]) {
      super(...args)

      // 延迟注册，确保依赖注入完成
      setTimeout(() => {
        const handlers = (this as any)._taskHandlers
        if (handlers && Array.isArray(handlers)) {
          const queueService = (this as any).queueService as IQueueService
          if (queueService && typeof queueService.registerProcessor === 'function') {
            handlers.forEach(({ taskType, method }) => {
              queueService.registerProcessor(taskType, method.bind(this))
            })
          }
        }
      }, 100)
    }
  }
}
