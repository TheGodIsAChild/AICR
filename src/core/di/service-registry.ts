/**
 * 服务注册器
 * 
 * 这个文件提供服务注册器的实现，负责将服务配置应用到 Inversify 容器中。
 * 具体的服务注册配置请参见 services.registry.ts 文件。
 * 
 * 职责分离：
 * - services.registry.ts: 定义服务注册配置（What to register）
 * - service-registry.ts: 实现服务注册逻辑（How to register）
 * 
 * 设计原则：
 * - 配置驱动：通过配置定义服务的注册方式
 * - 类型安全：提供完整的 TypeScript 类型支持
 * - 易于维护：注册逻辑与配置分离
 */

import { Container } from 'inversify'

// ================================
// 服务注册配置接口
// ================================

/**
 * 服务注册配置接口
 * 
 * 定义了服务注册时的完整配置信息
 */
export interface ServiceRegistrationConfig<T = any> {
  /**
   * 服务标识符
   */
  identifier: symbol

  /**
   * 服务实现类或异步工厂函数
   * 
   * 支持两种方式：
   * 1. 直接提供类构造函数
   * 2. 提供异步工厂函数（用于动态导入，避免循环依赖）
   */
  implementation: (new (...args: any[]) => T) | (() => Promise<new (...args: any[]) => T>)

  /**
   * 服务作用域
   */
  scope: 'singleton' | 'transient' | 'request'

  /**
   * 服务依赖列表（用于文档和验证）
   */
  dependencies?: symbol[]

  /**
   * 服务标签（用于分组和查询）
   */
  tags?: string[]

  /**
   * 服务优先级（影响注册顺序）
   */
  priority?: number

  /**
   * 服务描述信息
   */
  description?: string

  /**
   * 条件注册（满足条件才注册）
   */
  condition?: () => boolean

  /**
   * 是否延迟初始化
   */
  lazy?: boolean
}

// ================================
// 服务注册配置已迁移
// ================================

/**
 * 注意：具体的服务注册配置已迁移到 services.registry.ts 文件
 * 
 * 本文件只保留服务注册器的实现逻辑
 * 请在 services.registry.ts 中查看和管理所有服务的注册配置
 */

// ================================
// 服务注册器类
// ================================

/**
 * 服务注册器
 * 
 * 负责将注册表中的配置应用到 Inversify 容器中
 */
export class ServiceRegistrar {
  private container: Container
  private registeredServices = new Set<symbol>()

  constructor(container: Container) {
    this.container = container
  }

  /**
   * 注册单个服务
   * 
   * @param config 服务注册配置
   */
  public async registerService<T>(config: ServiceRegistrationConfig<T>): Promise<void> {
    // 检查条件
    if (config.condition && !config.condition()) {
      console.log(`⏭️ 服务 ${this.getServiceName(config.identifier)} 不满足注册条件，跳过注册`)
      return
    }

    // 检查是否已注册
    if (this.registeredServices.has(config.identifier)) {
      console.warn(`⚠️ 服务 ${this.getServiceName(config.identifier)} 已经注册，跳过重复注册`)
      return
    }

    try {
      // 解析实现类（支持异步工厂函数）
      let implementationClass: new (...args: any[]) => T
      
      if (typeof config.implementation === 'function' && config.implementation.constructor.name === 'AsyncFunction') {
        // 异步工厂函数
        implementationClass = await (config.implementation as () => Promise<new (...args: any[]) => T>)()
      } else if (typeof config.implementation === 'function' && config.implementation.length === 0) {
        // 可能是同步工厂函数或异步工厂函数
        const result = (config.implementation as any)()
        if (result instanceof Promise) {
          implementationClass = await result
        } else {
          implementationClass = result
        }
      } else {
        // 直接是类构造函数
        implementationClass = config.implementation as new (...args: any[]) => T
      }

      // 绑定服务到容器
      const binding = this.container.bind<T>(config.identifier).to(implementationClass)

      // 设置作用域
      switch (config.scope) {
        case 'singleton':
          binding.inSingletonScope()
          break
        case 'transient':
          binding.inTransientScope()
          break
        case 'request':
          binding.inRequestScope()
          break
      }

      // 记录注册成功
      this.registeredServices.add(config.identifier)
      console.log(`✅ 服务注册成功: ${this.getServiceName(config.identifier)} (${config.scope})`)

    } catch (error) {
      console.error(`❌ 服务注册失败: ${this.getServiceName(config.identifier)}`, error)
      throw error
    }
  }

  /**
   * 批量注册服务
   * 
   * @param configs 服务注册配置数组
   */
  public async registerServices(configs: ServiceRegistrationConfig[]): Promise<void> {
    // 按优先级排序
    const sortedConfigs = configs.sort((a, b) => (b.priority || 0) - (a.priority || 0))

    console.log(`📋 开始批量注册服务，共 ${sortedConfigs.length} 个服务`)

    let successCount = 0
    let skipCount = 0
    let errorCount = 0

    for (const config of sortedConfigs) {
      try {
        const beforeCount = this.registeredServices.size
        await this.registerService(config)
        
        if (this.registeredServices.size > beforeCount) {
          successCount++
        } else {
          skipCount++
        }
      } catch (error) {
        errorCount++
        console.error(`❌ 注册服务失败: ${this.getServiceName(config.identifier)}`, error)
      }
    }

    console.log(`📊 服务注册完成: 成功 ${successCount}, 跳过 ${skipCount}, 失败 ${errorCount}`)
  }

  /**
   * 获取已注册的服务数量
   */
  public getRegisteredCount(): number {
    return this.registeredServices.size
  }

  /**
   * 检查服务是否已注册
   */
  public isRegistered(identifier: symbol): boolean {
    return this.registeredServices.has(identifier)
  }

  /**
   * 获取所有已注册的服务标识符
   */
  public getRegisteredServices(): symbol[] {
    return Array.from(this.registeredServices)
  }

  /**
   * 按标签获取注册配置
   */
  public static getConfigsByTag(tag: string, configs: ServiceRegistrationConfig[]): ServiceRegistrationConfig[] {
    return configs.filter(config => config.tags?.includes(tag))
  }

  /**
   * 按优先级获取注册配置
   */
  public static getConfigsByPriority(minPriority: number, configs: ServiceRegistrationConfig[]): ServiceRegistrationConfig[] {
    return configs.filter(config => (config.priority || 0) >= minPriority)
  }

  /**
   * 获取服务名称（用于日志）
   */
  private getServiceName(identifier: symbol): string {
    return identifier.toString().replace('Symbol(', '').replace(')', '')
  }
}

// ================================
// 便捷方法
// ================================

/**
 * 根据标签获取服务注册配置
 * 
 * @param tag 服务标签
 * @param configs 服务配置数组
 * @returns 匹配标签的服务注册配置数组
 */
export const getRegistrationsByTag = (tag: string, configs: ServiceRegistrationConfig[]): ServiceRegistrationConfig[] => {
  return ServiceRegistrar.getConfigsByTag(tag, configs)
}

/**
 * 根据优先级获取服务注册配置
 * 
 * @param minPriority 最小优先级
 * @param configs 服务配置数组
 * @returns 优先级大于等于指定值的服务注册配置数组
 */
export const getRegistrationsByPriority = (minPriority: number, configs: ServiceRegistrationConfig[]): ServiceRegistrationConfig[] => {
  return ServiceRegistrar.getConfigsByPriority(minPriority, configs)
}

/**
 * 创建服务注册器实例
 * 
 * @param container Inversify 容器实例
 * @returns 服务注册器实例
 */
export const createServiceRegistrar = (container: Container): ServiceRegistrar => {
  return new ServiceRegistrar(container)
}
