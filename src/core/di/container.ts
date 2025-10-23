/**
 * IoC 容器配置
 * 
 * 这个文件是整个依赖注入系统的核心，负责：
 * 1. 创建和配置 Inversify 容器
 * 2. 注册所有依赖项的绑定关系
 * 3. 提供容器的生命周期管理
 * 4. 提供类型安全的依赖获取方法
 * 
 * 设计原则：
 * - 单一职责：只负责容器的配置和管理
 * - 开闭原则：通过模块化注册支持扩展
 * - 依赖倒置：面向接口编程
 * - 单例模式：确保容器的唯一性
 * 
 * 架构说明：
 * - DIContainer 类：封装 Inversify 容器，提供高级 API
 * - 模块化注册：按功能分类注册不同类型的服务
 * - 生命周期管理：支持容器的初始化、使用和销毁
 * - 错误处理：提供详细的错误信息和调试支持
 */

// ================================
// 外部依赖导入
// ================================
/**
 * Inversify 容器类
 * 
 * 来源：inversify 库
 * 用途：提供依赖注入容器的核心功能
 * 文档：https://inversify.io/
 */
import { Container } from 'inversify'

/**
 * 依赖注入类型定义
 * 
 * 来源：本地 types.ts 文件
 * 用途：提供所有服务的类型标识符
 * 包含：核心服务、业务服务、数据访问层等类型
 */
import { TYPES } from './types'

/**
 * Logger 服务接口
 * 
 * 来源：共享接口定义
 * 用途：定义日志服务的标准接口
 * 实现：LoggerService 类
 */
import { ILogger } from '@/shared/interfaces/logger.interface'

/**
 * 服务注册器和配置
 * 
 * 来源：服务注册模块
 * 用途：提供服务注册功能和配置
 */
import { ServiceRegistrar } from './service-registry'
import { allServices } from './services.registry'

/**
 * 依赖注入容器类
 * 
 * 这个类是整个依赖注入系统的核心，采用单例模式确保全局唯一性。
 * 它封装了 Inversify 容器，提供了更高级的 API 和生命周期管理。
 * 
 * 主要功能：
 * - 容器的创建和配置
 * - 服务的注册和绑定
 * - 依赖的解析和获取
 * - 生命周期的管理
 * - 错误处理和调试支持
 * 
 * 设计模式：
 * - 单例模式：确保全局只有一个容器实例
 * - 工厂模式：通过工厂方法创建和获取服务
 * - 策略模式：支持不同的服务注册策略
 * 
 * 使用流程：
 * 1. 获取容器实例：DIContainer.getInstance()
 * 2. 初始化容器：container.initialize()
 * 3. 获取服务：container.get<T>(serviceIdentifier)
 * 4. 销毁容器：container.dispose()
 */
class DIContainer {
  /**
   * 单例实例存储
   * 
   * 类型：DIContainer | undefined
   * 用途：存储唯一的容器实例
   * 访问：通过 getInstance() 方法获取
   */
  private static instance: DIContainer

  /**
   * Inversify 容器实例
   * 
   * 类型：Container (来自 inversify 库)
   * 用途：实际的依赖注入容器，处理服务的注册和解析
   * 特点：只读属性，防止外部直接修改
   */
  private readonly _container: Container

  /**
   * 服务注册器实例
   * 
   * 类型：ServiceRegistrar
   * 用途：使用注册表方式管理服务注册
   * 特点：配置驱动的服务注册
   */
  private readonly _serviceRegistrar: ServiceRegistrar

  /**
   * 容器初始化状态标志
   * 
   * 类型：boolean
   * 用途：跟踪容器是否已经完成初始化
   * 默认值：false
   * 作用：防止在初始化前使用容器，确保服务注册完成
   */
  private _isInitialized = false

  /**
   * 私有构造函数
   * 
   * 功能：创建 Inversify 容器实例
   * 访问级别：private，确保单例模式
   * 配置：使用默认配置创建容器
   * 
   * 为什么是私有的？
   * - 实现单例模式，防止外部直接创建实例
   * - 确保容器的唯一性和一致性
   * - 强制使用 getInstance() 方法获取实例
   */
  private constructor() {
    /**
     * 创建 Inversify 容器
     * 
     * 配置说明：
     * - 使用默认配置以保持兼容性
     * - 后续可以根据需要添加特定配置选项
     * - 支持的配置包括：defaultScope、skipBaseClassChecks 等
     */
    this._container = new Container()

    /**
     * 创建服务注册器
     * 
     * 功能：使用注册表方式管理服务注册
     * 优势：配置驱动、集中管理、易于维护
     */
    this._serviceRegistrar = new ServiceRegistrar(this._container)
  }

  /**
   * 获取容器单例实例
   * 
   * 功能：实现单例模式的核心方法，确保全局只有一个容器实例
   * 访问级别：public static，可以直接通过类名调用
   * 线程安全：在 JavaScript 单线程环境中是安全的
   * 
   * 实现逻辑：
   * 1. 检查是否已存在实例
   * 2. 如果不存在，创建新实例
   * 3. 返回唯一实例
   * 
   * 使用场景：
   * - 应用启动时获取容器实例
   * - 在任何需要访问容器的地方
   * - 测试环境中获取容器进行验证
   * 
   * @returns {DIContainer} 唯一的容器实例
   * 
   * @example
   * ```typescript
   * // 在应用启动时
   * const container = DIContainer.getInstance()
   * await container.initialize()
   * 
   * // 在服务中使用
   * const container = DIContainer.getInstance()
   * const logger = container.get<ILogger>(TYPES.Logger)
   * ```
   */
  public static getInstance(): DIContainer {
    if (!DIContainer.instance) {
      DIContainer.instance = new DIContainer()
    }
    return DIContainer.instance
  }

  /**
   * 获取原始 Inversify 容器
   * 
   * 功能：提供对底层 Inversify 容器的直接访问
   * 访问级别：public，但建议谨慎使用
   * 返回类型：Container (Inversify 原生容器)
   * 
   * 使用场景：
   * - 需要使用 Inversify 的高级功能时
   * - 与第三方库集成时
   * - 调试和测试时需要直接访问容器
   * 
   * 注意事项：
   * - 仅在特殊情况下使用
   * - 一般推荐使用封装的方法（get、getOptional 等）
   * - 直接操作可能会绕过我们的安全检查和日志记录
   * 
   * @returns {Container} Inversify 容器实例
   * 
   * @example
   * ```typescript
   * // 高级绑定配置
   * const rawContainer = container.container
   * rawContainer.bind(TYPES.Service)
   *   .to(ServiceImpl)
   *   .whenTargetNamed('special')
   *   .inSingletonScope()
   * ```
   */
  public get container(): Container {
    return this._container
  }

  /**
   * 检查容器是否已初始化
   * 
   * 功能：返回容器的初始化状态
   * 访问级别：public，只读属性
   * 返回类型：boolean
   * 
   * 用途：
   * - 防止在初始化前使用容器
   * - 条件性执行依赖于容器状态的操作
   * - 调试和状态检查
   * 
   * 状态说明：
   * - true：容器已完成初始化，所有服务已注册
   * - false：容器未初始化，不能安全使用
   * 
   * @returns {boolean} 初始化状态
   * 
   * @example
   * ```typescript
   * if (container.isInitialized) {
   *   const logger = container.get<ILogger>(TYPES.Logger)
   *   logger.info('容器已就绪')
   * } else {
   *   console.log('容器尚未初始化，请先调用 initialize()')
   * }
   * ```
   */
  public get isInitialized(): boolean {
    return this._isInitialized
  }

  /**
   * 初始化容器
   * 
   * 功能：注册所有依赖项的绑定关系，完成容器的初始化
   * 访问级别：public，应用启动时调用
   * 返回类型：Promise<void>，支持异步初始化
   * 
   * 初始化流程：
   * 1. 检查是否已初始化，防止重复初始化
   * 2. 按顺序注册各类服务：
   *    - 核心服务（Logger、Config 等基础设施）
   *    - 业务服务（User、Auth、AI 等业务逻辑）
   *    - 数据访问层（Repository 等数据操作）
   *    - 控制器（Controller 等 API 层）
   *    - 外部服务（Database、Redis 等外部集成）
   * 3. 设置初始化状态标志
   * 4. 记录初始化完成日志
   * 
   * 错误处理：
   * - 如果已初始化，抛出错误
   * - 如果注册过程中出错，包装错误信息重新抛出
   * 
   * 注册顺序的重要性：
   * - 核心服务优先：其他服务可能依赖 Logger、Config
   * - 业务服务次之：可能依赖核心服务和数据访问层
   * - 外部服务最后：通常被其他服务依赖
   * 
   * @throws {Error} 如果容器已初始化或初始化过程中出错
   * 
   * @example
   * ```typescript
   * // 在应用启动时
   * const container = DIContainer.getInstance()
   * try {
   *   await container.initialize()
   *   console.log('容器初始化成功')
   * } catch (error) {
   *   console.error('容器初始化失败:', error.message)
   *   process.exit(1)
   * }
   * ```
   */
  public async initialize(): Promise<void> {
    // 防止重复初始化
    if (this._isInitialized) {
      throw new Error('Container has already been initialized')
    }

    try {
      /**
       * 使用注册表方式统一注册所有服务
       * 
       * 新的注册流程：
       * 1. 从 services.registry.ts 加载所有服务配置
       * 2. 按优先级和依赖关系排序
       * 3. 批量注册到容器中
       * 4. 自动处理条件注册和作用域设置
       * 
       * 优势：
       * - 配置驱动：所有注册逻辑通过配置定义
       * - 集中管理：服务注册配置集中在 services.registry.ts 中
       * - 自动化：自动处理优先级、条件、作用域等
       * - 可维护：便于添加新服务和修改配置
       * - 清晰可见：一眼就能看到所有已注册的服务
       */
      console.log('📋 使用统一注册表注册服务...')
      console.log(`📦 准备注册 ${allServices.length} 个服务`)
      
      await this._serviceRegistrar.registerServices(allServices)

      // 标记为已初始化
      this._isInitialized = true

      // 记录初始化完成日志
      const logger = this.get<ILogger>(TYPES.Logger)
      logger.info('依赖注入容器初始化完成', 'DIContainer')
      logger.info(`已注册 ${this._serviceRegistrar.getRegisteredCount()} 个服务`, 'DIContainer')
      
      // 输出注册摘要
      this.logRegistrationSummary(logger)

    } catch (error) {
      // 包装错误信息，提供更好的调试体验
      throw new Error(`Container initialization failed: ${error}`)
    }
  }

  /**
   * 输出注册摘要
   * 
   * @param logger Logger 实例
   */
  private logRegistrationSummary(logger: ILogger): void {
    logger.info('=== 服务注册摘要 ===', 'DIContainer')
    
    // 按标签分组显示服务
    const registeredIds = this._serviceRegistrar.getRegisteredServices()
    
    // 按分类统计
    const categories = {
      core: registeredIds.filter(id => 
        allServices.find(config => config.identifier === id)?.tags?.includes('core')
      ),
      queue: registeredIds.filter(id => 
        allServices.find(config => config.identifier === id)?.tags?.includes('queue')
      ),
      business: registeredIds.filter(id => 
        allServices.find(config => config.identifier === id)?.tags?.includes('business')
      ),
      data: registeredIds.filter(id => 
        allServices.find(config => config.identifier === id)?.tags?.includes('data')
      ),
      external: registeredIds.filter(id => 
        allServices.find(config => config.identifier === id)?.tags?.includes('external')
      ),
    }
    
    Object.entries(categories).forEach(([category, services]) => {
      if (services.length > 0) {
        const serviceNames = services.map(s => s.toString().replace('Symbol(', '').replace(')', '')).join(', ')
        logger.info(`${category.toUpperCase()} (${services.length}): ${serviceNames}`, 'DIContainer')
      }
    })

    logger.info('==================', 'DIContainer')
  }

  /**
   * 获取服务注册器
   * 
   * @returns 服务注册器实例
   */
  public get serviceRegistrar(): ServiceRegistrar {
    return this._serviceRegistrar
  }


  /**
   * 获取依赖项实例
   * 提供类型安全的依赖获取方法
   * 
   * @param serviceIdentifier 服务标识符
   * @returns 服务实例
   */
  public get<T>(serviceIdentifier: symbol): T {
    if (!this._isInitialized) {
      throw new Error('Container must be initialized before getting services')
    }

    try {
      return this._container.get<T>(serviceIdentifier)
    } catch (error) {
      throw new Error(`Failed to resolve service ${String(serviceIdentifier)}: ${error}`)
    }
  }

  /**
   * 获取可选依赖项实例
   * 如果依赖项不存在，返回 undefined 而不是抛出异常
   * 
   * @param serviceIdentifier 服务标识符
   * @returns 服务实例或 undefined
   */
  public getOptional<T>(serviceIdentifier: symbol): T | undefined {
    if (!this._isInitialized) {
      return undefined
    }

    try {
      return this._container.isBound(serviceIdentifier)
        ? this._container.get<T>(serviceIdentifier)
        : undefined
    } catch {
      return undefined
    }
  }

  /**
   * 检查服务是否已注册
   * 
   * @param serviceIdentifier 服务标识符
   * @returns 是否已注册
   */
  public isBound<T>(serviceIdentifier: symbol): boolean {
    return this._container.isBound(serviceIdentifier)
  }

  /**
   * 获取已注册服务的数量
   * 
   * 功能：返回通过注册表注册的服务数量
   * 用途：调试、监控、状态检查
   * 
   * @returns 已注册服务的数量
   */
  public getRegisteredServicesCount(): number {
    return this._serviceRegistrar.getRegisteredCount()
  }

  /**
   * 重置容器
   * 主要用于测试环境
   */
  public reset(): void {
    this._container.unbindAll()
    this._isInitialized = false
  }

  /**
   * 销毁容器
   * 清理资源，主要用于应用关闭时
   */
  public async dispose(): Promise<void> {
    try {
      // 获取所有需要清理的服务
      const disposableServices = this._container.getAll<{ dispose?(): Promise<void> }>(Symbol.for('*'))
      
      // 并行执行所有清理操作
      await Promise.all(
        disposableServices
          .filter(service => service && typeof service.dispose === 'function')
          .map(service => service.dispose!())
      )

      // 重置容器
      this.reset()
    } catch (error) {
      throw new Error(`Failed to dispose container: ${error}`)
    }
  }
}

// ================================
// 导出容器实例和便捷方法
// ================================

/**
 * 全局容器实例
 * 整个应用中的唯一依赖注入容器
 */
export const container = DIContainer.getInstance()

/**
 * 初始化依赖注入容器
 * 应用启动时调用
 */
export const initializeContainer = async (): Promise<void> => {
  await container.initialize()
}

/**
 * 获取服务实例的便捷方法
 * 
 * @param serviceIdentifier 服务标识符
 * @returns 服务实例
 */
export const getService = <T>(serviceIdentifier: symbol): T => {
  return container.get<T>(serviceIdentifier)
}

/**
 * 获取可选服务实例的便捷方法
 * 
 * @param serviceIdentifier 服务标识符
 * @returns 服务实例或 undefined
 */
export const getOptionalService = <T>(
  serviceIdentifier: symbol
): T | undefined => {
  return container.getOptional<T>(serviceIdentifier)
}

/**
 * 检查服务是否已注册的便捷方法
 * 
 * @param serviceIdentifier 服务标识符
 * @returns 是否已注册
 */
export const isServiceRegistered = <T>(serviceIdentifier: symbol): boolean => {
  return container.isBound(serviceIdentifier)
}
