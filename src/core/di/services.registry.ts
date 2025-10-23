/**
 * 统一服务注册配置文件
 * 
 * 这个文件集中管理所有服务的注册配置，让你清楚地看到：
 * 1. 应用中注册了哪些服务
 * 2. 每个服务的依赖关系
 * 3. 服务的作用域和优先级
 * 4. 服务的注册条件
 * 
 * 设计原则：
 * - 集中管理：所有服务注册配置都在这个文件中
 * - 清晰可见：一眼就能看到所有已注册的服务
 * - 易于维护：添加新服务只需在这里添加配置
 * - 配置驱动：通过配置定义服务的注册方式
 */

import { TYPES } from './types'
import type { ServiceRegistrationConfig } from './service-registry'

// ================================
// 核心基础设施服务
// ================================

/**
 * 核心服务注册配置
 * 
 * 这些是应用的基础服务，优先级最高，其他服务可能依赖它们
 */
export const coreServices: ServiceRegistrationConfig[] = [
  {
    identifier: TYPES.Logger,
    // 使用动态导入避免循环依赖
    implementation: async () => {
      const { LoggerService } = await import('@/shared/services/logger.service')
      return LoggerService
    },
    scope: 'singleton',
    dependencies: [], // 无依赖，最基础的服务
    tags: ['core', 'infrastructure', 'logging'],
    priority: 100, // 最高优先级
    description: '统一的日志记录服务，支持不同级别的日志输出',
    condition: () => true, // 总是注册
    lazy: false, // 立即初始化
  },

  {
    identifier: TYPES.ConfigService,
    implementation: async () => {
      const { ConfigService } = await import('@/shared/services/config.service')
      return ConfigService
    },
    scope: 'singleton',
    dependencies: [TYPES.Logger],
    tags: ['core', 'infrastructure', 'config'],
    priority: 95,
    description: '应用配置管理服务，处理环境变量和配置文件',
    condition: () => true,
    lazy: false,
  },
]

// ================================
// 队列服务
// ================================

/**
 * 队列服务注册配置
 * 
 * 包含统一队列服务和示例任务服务
 */
export const queueServices: ServiceRegistrationConfig[] = [
  {
    identifier: TYPES.QueueService,
    implementation: async () => {
      const { UnifiedQueueService } = await import('@/services/queue.service')
      return UnifiedQueueService
    },
    scope: 'singleton',
    dependencies: [TYPES.Logger, TYPES.ConfigService],
    tags: ['business', 'queue', 'bullmq'],
    priority: 80,
    description: '统一队列服务，提供完整的队列管理能力',
    condition: () => true,
    lazy: false,
  },

  {
    identifier: TYPES.ExampleTasksService,
    implementation: async () => {
      const { ExampleTasksService } = await import('@/services/example-tasks.service')
      return ExampleTasksService
    },
    scope: 'singleton',
    dependencies: [TYPES.Logger, TYPES.QueueService],
    tags: ['business', 'queue', 'example'],
    priority: 70,
    description: '示例任务服务，演示如何使用队列服务',
    condition: () => true,
    lazy: false,
  },
]

// ================================
// AI 服务
// ================================

/**
 * AI 服务注册配置
 * 
 * 包含 AI 服务、AI 工厂和 AI 任务服务
 * 注意：这些服务由 NestJS 的依赖注入管理，不需要在 Inversify 容器中注册
 */
export const aiServices: ServiceRegistrationConfig[] = [
  // AI 服务由 NestJS 管理，这里仅作为文档记录
  // 实际注册在 AIModule 中完成
  
  // {
  //   identifier: Symbol.for('AIService'),
  //   implementation: async () => {
  //     const { AIService } = await import('@/modules/ai/services/ai.service')
  //     return AIService
  //   },
  //   scope: 'singleton',
  //   dependencies: [],
  //   tags: ['business', 'ai'],
  //   priority: 60,
  //   description: 'AI 服务，提供统一的 AI 模型调用接口',
  //   condition: () => true,
  //   lazy: false,
  // },
]

// ================================
// 认证服务
// ================================

/**
 * 认证服务注册配置
 * 
 * 包含用户服务、认证服务等
 * 注意：这些服务由 NestJS 的依赖注入管理
 */
export const authServices: ServiceRegistrationConfig[] = [
  // 认证服务由 NestJS 管理，这里仅作为文档记录
  // 实际注册在 AuthModule 中完成
]

// ================================
// 数据访问层服务
// ================================

/**
 * 数据访问层服务注册配置
 * 
 * 包含各种 Repository 服务
 */
export const dataServices: ServiceRegistrationConfig[] = [
  // 待添加数据访问层服务
  // 例如：UserRepository, AuthRepository 等
]

// ================================
// 外部服务集成
// ================================

/**
 * 外部服务注册配置
 * 
 * 包含与外部系统的集成服务
 */
export const externalServices: ServiceRegistrationConfig[] = [
  // 待添加外部服务
  // 例如：DatabaseConnection, RedisConnection 等
]

// ================================
// 统一导出所有服务配置
// ================================

/**
 * 所有服务注册配置的统一导出
 * 
 * 这个数组包含了应用中所有需要通过 Inversify 容器注册的服务。
 * 按照依赖关系和优先级进行排序。
 * 
 * 注册顺序：
 * 1. 核心服务（优先级 100-90）- Logger, ConfigService
 * 2. 队列服务（优先级 80-70）- QueueService, ExampleTasksService
 * 3. 外部服务（优先级 60-50）
 * 4. 数据服务（优先级 50-40）
 * 5. 业务服务（优先级 40-30）
 * 
 * 如何添加新服务：
 * 1. 在对应的分类数组中添加服务配置
 * 2. 配置会自动合并到 allServices 数组中
 * 3. 容器初始化时会自动注册
 * 
 * 示例：
 * ```typescript
 * // 添加新的业务服务
 * export const businessServices: ServiceRegistrationConfig[] = [
 *   {
 *     identifier: TYPES.YourService,
 *     implementation: async () => {
 *       const { YourService } = await import('@/services/your.service')
 *       return YourService
 *     },
 *     scope: 'singleton',
 *     dependencies: [TYPES.Logger],
 *     tags: ['business'],
 *     priority: 50,
 *     description: '你的服务描述',
 *     condition: () => true,
 *     lazy: false,
 *   },
 * ]
 * ```
 */
export const allServices: ServiceRegistrationConfig[] = [
  ...coreServices,        // 核心基础设施服务
  ...queueServices,       // 队列服务
  ...externalServices,    // 外部服务集成
  ...dataServices,        // 数据访问层服务
  ...authServices,        // 认证服务
  ...aiServices,          // AI 服务
]

/**
 * 获取服务注册摘要
 * 
 * 用于调试和查看注册的服务列表
 */
export function getServiceRegistrationSummary(): {
  total: number
  byCategory: Record<string, number>
  services: Array<{
    name: string
    priority: number
    tags: string[]
    description: string
  }>
} {
  const byCategory: Record<string, number> = {
    core: coreServices.length,
    queue: queueServices.length,
    external: externalServices.length,
    data: dataServices.length,
    auth: authServices.length,
    ai: aiServices.length,
  }

  const services = allServices.map(config => ({
    name: config.identifier.toString().replace('Symbol(', '').replace(')', ''),
    priority: config.priority || 0,
    tags: config.tags || [],
    description: config.description || '',
  }))

  return {
    total: allServices.length,
    byCategory,
    services,
  }
}

/**
 * 打印服务注册摘要
 */
export function printServiceRegistrationSummary(): void {
  const summary = getServiceRegistrationSummary()
  
  console.log('\n📋 ===== 服务注册配置摘要 =====')
  console.log(`\n总计: ${summary.total} 个服务\n`)
  
  console.log('按分类统计:')
  Object.entries(summary.byCategory).forEach(([category, count]) => {
    if (count > 0) {
      console.log(`  - ${category}: ${count} 个服务`)
    }
  })
  
  console.log('\n服务列表:')
  summary.services
    .sort((a, b) => b.priority - a.priority)
    .forEach((service, index) => {
      console.log(`  ${index + 1}. ${service.name} (优先级: ${service.priority})`)
      console.log(`     标签: [${service.tags.join(', ')}]`)
      console.log(`     描述: ${service.description}`)
      console.log('')
    })
  
  console.log('============================\n')
}

