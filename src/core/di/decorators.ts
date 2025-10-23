/**
 * 依赖注入装饰器
 * 
 * 这个文件提供了一系列装饰器，用于简化依赖注入的使用：
 * 1. 自动注入装饰器
 * 2. 条件注入装饰器
 * 3. 多实例注入装饰器
 * 4. 延迟注入装饰器
 * 
 * 这些装饰器封装了 Inversify 的复杂性，提供更简洁的 API
 */

import { inject, injectable, multiInject, optional, LazyServiceIdentifier } from 'inversify'
import { container } from './container'

// ================================
// 基础装饰器导出
// ================================

/**
 * 标记类为可注入的
 * 这是 Inversify 的基础装饰器，所有需要依赖注入的类都必须使用
 */
export { injectable }

/**
 * 基础依赖注入装饰器
 * 用于构造函数参数的依赖注入
 */
export { inject }

/**
 * 可选依赖注入装饰器
 * 如果依赖项不存在，注入 undefined 而不是抛出异常
 */
export { optional }

/**
 * 多实例注入装饰器
 * 注入某个标识符的所有实现
 */
export { multiInject }

// ================================
// 自定义装饰器
// ================================

/**
 * 自动注入装饰器
 * 简化常用服务的注入，无需手动指定类型标识符
 * 
 * 使用示例：
 * ```typescript
 * @injectable()
 * class UserService {
 *   constructor(
 *     @autoInject('Logger') private logger: ILogger
 *   ) {}
 * }
 * ```
 */
export function autoInject(serviceKey: string) {
  return function (target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    // 根据服务键自动查找对应的类型标识符
    const serviceIdentifier = getServiceIdentifierByKey(serviceKey)
    if (!serviceIdentifier) {
      throw new Error(`Unknown service key: ${serviceKey}`)
    }
    
    return inject(serviceIdentifier)(target, propertyKey, parameterIndex)
  }
}

/**
 * 条件注入装饰器
 * 根据条件决定是否注入依赖项
 * 
 * @param condition 注入条件函数
 * @param serviceIdentifier 服务标识符
 */
export function conditionalInject<T>(
  condition: () => boolean,
  serviceIdentifier: symbol
) {
  return function (target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    if (condition()) {
      return inject(serviceIdentifier)(target, propertyKey, parameterIndex)
    } else {
      return optional()(target, propertyKey, parameterIndex)
    }
  }
}

/**
 * 延迟注入装饰器
 * 延迟到实际使用时才解析依赖项，避免循环依赖问题
 * 
 * @param serviceIdentifier 服务标识符
 */
export function lazyInject<T>(serviceIdentifier: symbol) {
  return function (target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    const lazyIdentifier = new LazyServiceIdentifier(() => serviceIdentifier)
    return inject(lazyIdentifier)(target, propertyKey, parameterIndex)
  }
}

/**
 * 环境条件注入装饰器
 * 根据环境变量决定注入不同的实现
 * 
 * @param envKey 环境变量键
 * @param implementations 不同环境对应的实现映射
 */
export function envInject<T>(
  envKey: string,
  implementations: Record<string, symbol>
) {
  return function (target: any, propertyKey: string | symbol | undefined, parameterIndex: number) {
    const envValue = process.env[envKey] || 'default'
    const serviceIdentifier = implementations[envValue] || implementations.default
    
    if (!serviceIdentifier) {
      throw new Error(`No implementation found for environment ${envValue}`)
    }
    
    return inject(serviceIdentifier)(target, propertyKey, parameterIndex)
  }
}

// ================================
// 属性注入装饰器
// ================================

/**
 * 属性注入装饰器
 * 用于属性级别的依赖注入，而不是构造函数注入
 * 
 * 使用示例：
 * ```typescript
 * @injectable()
 * class UserService {
 *   @injectProperty(TYPES.Logger)
 *   private logger!: ILogger
 * }
 * ```
 */
export function injectProperty<T>(serviceIdentifier: symbol) {
  return function (target: any, propertyKey: string | symbol) {
    // 定义属性的 getter，延迟解析依赖项
    Object.defineProperty(target, propertyKey, {
      get: function () {
        return container.get<T>(serviceIdentifier)
      },
      enumerable: true,
      configurable: true,
    })
  }
}

/**
 * 可选属性注入装饰器
 * 如果依赖项不存在，属性值为 undefined
 */
export function injectOptionalProperty<T>(serviceIdentifier: symbol) {
  return function (target: any, propertyKey: string | symbol) {
    Object.defineProperty(target, propertyKey, {
      get: function () {
        return container.getOptional<T>(serviceIdentifier)
      },
      enumerable: true,
      configurable: true,
    })
  }
}

// ================================
// 方法注入装饰器
// ================================

/**
 * 方法注入装饰器
 * 在方法调用时自动注入依赖项作为参数
 * 
 * 使用示例：
 * ```typescript
 * @injectable()
 * class UserService {
 *   @injectMethod([TYPES.Logger])
 *   processUser(user: User, logger: ILogger) {
 *     logger.info('Processing user', 'UserService')
 *   }
 * }
 * ```
 */
export function injectMethod(serviceIdentifiers: symbol[]) {
  return function (target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = function (...args: any[]) {
      // 解析所有依赖项
      const injectedServices = serviceIdentifiers.map(id => container.get(id))
      
      // 将注入的服务添加到参数列表末尾
      const allArgs = [...args, ...injectedServices]
      
      return originalMethod.apply(this, allArgs)
    }
    
    return descriptor
  }
}

// ================================
// 辅助函数
// ================================

/**
 * 根据服务键获取服务标识符
 * 用于自动注入装饰器的内部实现
 * 
 * @param serviceKey 服务键
 * @returns 服务标识符或 undefined
 */
function getServiceIdentifierByKey(serviceKey: string): symbol | undefined {
  // 这里可以维护一个服务键到标识符的映射
  // 为了简化，这里返回基于键的 Symbol
  return Symbol.for(serviceKey)
}

// ================================
// 类型辅助装饰器
// ================================

/**
 * 服务装饰器
 * 标记类为服务，并自动注册到容器中
 * 
 * @param identifier 可选的服务标识符
 * @param scope 可选的作用域
 */
export function Service<T>(
  identifier?: symbol,
  scope: 'Singleton' | 'Transient' | 'Request' = 'Singleton'
) {
  return function <T extends new (...args: any[]) => {}>(constructor: T) {
    // 标记为可注入
    injectable()(constructor)
    
    // 如果提供了标识符，自动注册到容器
    if (identifier && container.isInitialized) {
      const binding = container.container.bind(identifier).to(constructor as any)
      
      switch (scope) {
        case 'Singleton':
          binding.inSingletonScope()
          break
        case 'Transient':
          binding.inTransientScope()
          break
        case 'Request':
          binding.inRequestScope()
          break
      }
    }
    
    return constructor
  }
}

/**
 * 控制器装饰器
 * 专门用于标记控制器类
 */
export function Controller(identifier?: symbol) {
  return Service(identifier, 'Singleton')
}

/**
 * 仓库装饰器
 * 专门用于标记仓库类
 */
export function Repository(identifier?: symbol) {
  return Service(identifier, 'Singleton')
}
