/**
 * 依赖注入模块统一导出
 * 
 * 这个文件作为依赖注入模块的入口点，统一导出所有相关的类型、装饰器和工具函数。
 * 这样做的好处：
 * 1. 提供清晰的 API 界面
 * 2. 隐藏内部实现细节
 * 3. 便于重构和维护
 * 4. 提供一致的导入体验
 */

// ================================
// 核心容器导出
// ================================
export {
  container,
  initializeContainer,
  getService,
  getOptionalService,
  isServiceRegistered,
} from './container'

// ================================
// 类型定义导出
// ================================
export {
  TYPES,
  CORE_TYPES,
  SERVICE_TYPES,
  REPOSITORY_TYPES,
  CONTROLLER_TYPES,
  EXTERNAL_TYPES,
  getAllTypes,
  isTypeRegistered,
  getTypeString,
} from './types'

// ================================
// 装饰器导出
// ================================
export {
  // 基础装饰器
  injectable,
  inject,
  optional,
  multiInject,
  
  // 自定义装饰器
  autoInject,
  conditionalInject,
  lazyInject,
  envInject,
  
  // 属性注入装饰器
  injectProperty,
  injectOptionalProperty,
  
  // 方法注入装饰器
  injectMethod,
  
  // 类型辅助装饰器
  Service,
  Controller,
  Repository,
} from './decorators'

// ================================
// 类型定义
// ================================

/**
 * 依赖注入配置选项
 */
export interface DIOptions {
  /**
   * 是否启用调试模式
   */
  debug?: boolean
  
  /**
   * 默认作用域
   */
  defaultScope?: 'Singleton' | 'Transient' | 'Request'
  
  /**
   * 是否自动绑定可注入类
   */
  autoBindInjectable?: boolean
}

/**
 * 服务生命周期接口
 * 实现此接口的服务可以在容器销毁时执行清理操作
 */
export interface IDisposable {
  /**
   * 清理资源
   */
  dispose(): Promise<void> | void
}

/**
 * 服务初始化接口
 * 实现此接口的服务可以在容器初始化后执行初始化操作
 */
export interface IInitializable {
  /**
   * 初始化服务
   */
  initialize(): Promise<void> | void
}

// ================================
// 工具函数
// ================================

/**
 * 创建服务标识符
 * 用于动态创建服务标识符
 * 
 * @param name 服务名称
 * @returns 服务标识符
 */
export const createServiceIdentifier = <T = any>(name: string): symbol => {
  return Symbol.for(name)
}

/**
 * 检查对象是否实现了 IDisposable 接口
 * 
 * @param obj 要检查的对象
 * @returns 是否实现了 IDisposable 接口
 */
export const isDisposable = (obj: any): obj is IDisposable => {
  return obj && typeof obj.dispose === 'function'
}

/**
 * 检查对象是否实现了 IInitializable 接口
 * 
 * @param obj 要检查的对象
 * @returns 是否实现了 IInitializable 接口
 */
export const isInitializable = (obj: any): obj is IInitializable => {
  return obj && typeof obj.initialize === 'function'
}

// ================================
// 服务注册表导出
// ================================

/**
 * 服务注册器相关导出
 * 
 * 提供服务注册的实现逻辑
 */
export {
  /**
   * 服务注册配置接口
   */
  ServiceRegistrationConfig,

  /**
   * 服务注册器类
   */
  ServiceRegistrar,

  /**
   * 工具函数
   */
  getRegistrationsByTag,
  getRegistrationsByPriority,
  createServiceRegistrar,
} from './service-registry'

/**
 * 服务注册配置导出
 * 
 * 提供所有服务的注册配置，集中管理
 */
export {
  /**
   * 所有服务注册配置
   */
  allServices,

  /**
   * 分类服务注册配置
   */
  coreServices,
  queueServices,
  aiServices,
  authServices,
  dataServices,
  externalServices,

  /**
   * 工具函数
   */
  getServiceRegistrationSummary,
  printServiceRegistrationSummary,
} from './services.registry'
