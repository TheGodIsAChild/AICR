/**
 * 依赖注入类型定义
 * 
 * 这个文件定义了整个应用中所有依赖注入的标识符。
 * 使用 Symbol.for() 确保在整个应用中标识符的唯一性。
 * 
 * 为什么使用 Symbol？
 * 1. 避免字符串标识符的冲突
 * 2. 提供类型安全的依赖注入
 * 3. 便于重构和维护
 * 
 * 分类说明：
 * - Services: 业务服务层
 * - Repositories: 数据访问层
 * - Controllers: 控制器层
 * - Utils: 工具类和辅助服务
 * - External: 外部服务集成
 * 
 * 使用方式：
 * ```typescript
 * // 在容器中注册服务
 * container.bind<ILogger>(TYPES.Logger).to(LoggerService)
 * 
 * // 在构造函数中注入依赖
 * constructor(@inject(TYPES.Logger) private logger: ILogger) {}
 * ```
 */

// ================================
// 核心服务 (Core Services)
// ================================
/**
 * 核心服务类型定义
 * 
 * 这些是应用的基础设施服务，为整个应用提供通用功能：
 * - Logger: 统一的日志记录服务，支持不同级别的日志输出
 * - ConfigService: 配置管理服务，处理环境变量和应用配置
 * - CacheService: 缓存服务，提供数据缓存功能（预留扩展）
 * 
 * 特点：
 * - 单例模式：这些服务通常以单例形式存在
 * - 无状态：不依赖特定的业务状态
 * - 通用性：可被任何业务模块使用
 */
export const CORE_TYPES = {
  /**
   * 日志服务标识符
   * 
   * 功能：提供统一的日志记录功能
   * 实现：LoggerService 类
   * 作用域：单例 (Singleton)
   * 
   * 使用示例：
   * ```typescript
   * constructor(@inject(TYPES.Logger) private logger: ILogger) {}
   * this.logger.info('操作成功', 'ServiceName')
   * ```
   */
  Logger: Symbol.for('Logger'),

  /**
   * 配置服务标识符
   * 
   * 功能：管理应用配置和环境变量
   * 实现：ConfigService 类 (待实现)
   * 作用域：单例 (Singleton)
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.ConfigService) private config: IConfigService) {}
   * const dbUrl = this.config.get('DATABASE_URL')
   * ```
   */
  ConfigService: Symbol.for('ConfigService'),

  /**
   * 缓存服务标识符 (预留)
   * 
   * 功能：提供数据缓存功能
   * 实现：CacheService 类 (待实现)
   * 作用域：单例 (Singleton)
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.CacheService) private cache: ICacheService) {}
   * await this.cache.set('key', value, 3600) // 缓存1小时
   * ```
   */
  CacheService: Symbol.for('CacheService'),
} as const

// ================================
// 业务服务 (Business Services)
// ================================
/**
 * 业务服务类型定义
 * 
 * 这些是应用的核心业务逻辑服务，实现具体的业务功能：
 * - UserService: 用户管理相关的业务逻辑
 * - AuthService: 认证和授权相关的业务逻辑
 * - AIService: AI 模型集成和调用相关的业务逻辑
 * 
 * 特点：
 * - 业务导向：专注于特定的业务领域
 * - 可能有状态：可能依赖数据库或外部服务
 * - 模块化：每个服务负责特定的业务功能
 */
export const SERVICE_TYPES = {
  /**
   * 用户服务标识符
   * 
   * 功能：处理用户相关业务逻辑
   * 实现：UserService 类 (待实现)
   * 作用域：单例 (Singleton)
   * 依赖：UserRepository, Logger
   * 
   * 预期功能：
   * - 用户注册和登录验证
   * - 用户信息的 CRUD 操作
   * - 用户权限管理
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.UserService) private userService: IUserService) {}
   * const user = await this.userService.findById(userId)
   * ```
   */
  UserService: Symbol.for('UserService'),

  /**
   * 认证服务标识符
   * 
   * 功能：处理用户认证和授权
   * 实现：AuthService 类 (待实现)
   * 作用域：单例 (Singleton)
   * 依赖：UserService, ConfigService, Logger
   * 
   * 预期功能：
   * - JWT Token 生成和验证
   * - 用户登录状态管理
   * - 权限验证和角色管理
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.AuthService) private authService: IAuthService) {}
   * const token = await this.authService.generateToken(user)
   * ```
   */
  AuthService: Symbol.for('AuthService'),


  /**
   * 配置服务标识符
   * 
   * 功能：管理应用配置和环境变量
   * 实现：ConfigService 类
   * 作用域：单例 (Singleton)
   * 依赖：Logger
   */
  ConfigService: Symbol.for('ConfigService'),


  /**
   * 统一队列服务标识符
   * 
   * 功能：为开发者提供完整的队列服务能力
   * 实现：UnifiedQueueService 类
   * 作用域：单例 (Singleton)
   * 依赖：Logger, ConfigService
   */
  QueueService: Symbol.for('QueueService'),

  /**
   * 示例任务服务标识符
   * 
   * 功能：演示如何使用队列服务
   * 实现：ExampleTasksService 类
   * 作用域：单例 (Singleton)
   * 依赖：Logger, QueueService
   */
  ExampleTasksService: Symbol.for('ExampleTasksService'),

} as const

// ================================
// 数据访问层 (Data Access Layer)
// ================================
/**
 * 数据访问层类型定义
 * 
 * Repository 模式的实现，负责数据的持久化操作：
 * - UserRepository: 用户数据的 CRUD 操作
 * - AuthRepository: 认证相关数据的操作
 * 
 * 特点：
 * - 数据抽象：隐藏具体的数据存储实现
 * - 可测试性：便于进行单元测试和模拟
 * - 可替换性：可以轻松切换不同的数据存储方案
 */
export const REPOSITORY_TYPES = {
  /**
   * 用户数据仓库标识符
   * 
   * 功能：处理用户数据的 CRUD 操作
   * 实现：UserRepository 类 (待实现)
   * 作用域：单例 (Singleton)
   * 依赖：DatabaseConnection, Logger
   * 
   * 预期功能：
   * - 用户数据的增删改查
   * - 用户查询和过滤
   * - 数据验证和约束
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.UserRepository) private userRepo: IUserRepository) {}
   * const user = await this.userRepo.findById(id)
   * ```
   */
  UserRepository: Symbol.for('UserRepository'),

  /**
   * 认证数据仓库标识符
   * 
   * 功能：处理认证相关数据操作
   * 实现：AuthRepository 类 (待实现)
   * 作用域：单例 (Singleton)
   * 依赖：DatabaseConnection, Logger
   * 
   * 预期功能：
   * - 用户凭证存储和验证
   * - 会话和令牌管理
   * - 权限和角色数据操作
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.AuthRepository) private authRepo: IAuthRepository) {}
   * await this.authRepo.saveRefreshToken(userId, token)
   * ```
   */
  AuthRepository: Symbol.for('AuthRepository'),
} as const

// ================================
// 控制器 (Controllers)
// ================================
/**
 * 控制器类型定义
 * 
 * 控制器层负责处理 HTTP 请求和响应：
 * - AppController: 应用基础接口（健康检查、版本信息等）
 * - UserController: 用户相关的 REST API
 * - AuthController: 认证相关的 REST API
 * 
 * 注意：控制器通常不需要在 Inversify 容器中注册，
 * 因为 NestJS 有自己的依赖注入系统来管理控制器
 */
export const CONTROLLER_TYPES = {
  /**
   * 应用主控制器标识符
   * 
   * 功能：处理应用基础接口
   * 实现：AppController 类
   * 管理：由 NestJS 依赖注入系统管理
   * 
   * 提供的接口：
   * - GET / : Hello World 接口
   * - GET /health : 健康检查接口
   * 
   * 注意：此标识符主要用于文档和调试目的
   */
  AppController: Symbol.for('AppController'),

  /**
   * 用户控制器标识符
   * 
   * 功能：处理用户相关接口
   * 实现：UserController 类 (待实现)
   * 管理：由 NestJS 依赖注入系统管理
   * 
   * 预期接口：
   * - GET /users : 获取用户列表
   * - GET /users/:id : 获取用户详情
   * - POST /users : 创建用户
   * - PUT /users/:id : 更新用户
   * - DELETE /users/:id : 删除用户
   */
  UserController: Symbol.for('UserController'),

  /**
   * 认证控制器标识符
   * 
   * 功能：处理认证相关接口
   * 实现：AuthController 类 (待实现)
   * 管理：由 NestJS 依赖注入系统管理
   * 
   * 预期接口：
   * - POST /auth/login : 用户登录
   * - POST /auth/register : 用户注册
   * - POST /auth/refresh : 刷新令牌
   * - POST /auth/logout : 用户登出
   */
  AuthController: Symbol.for('AuthController'),
} as const

// ================================
// 外部服务 (External Services)
// ================================
/**
 * 外部服务类型定义
 * 
 * 这些是与外部系统集成的服务：
 * - DatabaseConnection: 数据库连接管理
 * - RedisConnection: Redis 缓存连接
 * - OpenAIClient: OpenAI API 客户端
 * 
 * 特点：
 * - 外部依赖：依赖外部系统和服务
 * - 连接管理：需要处理连接的建立、维护和关闭
 * - 错误处理：需要处理网络和外部服务的异常
 */
export const EXTERNAL_TYPES = {
  /**
   * 数据库连接标识符
   * 
   * 功能：MongoDB 数据库连接管理
   * 实现：数据库连接工厂函数 (待实现)
   * 作用域：单例 (Singleton)
   * 依赖：ConfigService, Logger
   * 
   * 预期功能：
   * - 数据库连接的建立和维护
   * - 连接池管理
   * - 连接健康检查
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.DatabaseConnection) private db: Connection) {}
   * const collection = this.db.collection('users')
   * ```
   */
  DatabaseConnection: Symbol.for('DatabaseConnection'),

  /**
   * Redis 连接标识符 (预留)
   * 
   * 功能：Redis 缓存连接管理
   * 实现：Redis 连接工厂函数 (待实现)
   * 作用域：单例 (Singleton)
   * 依赖：ConfigService, Logger
   * 
   * 预期功能：
   * - Redis 连接的建立和维护
   * - 连接重试和故障恢复
   * - 缓存操作的封装
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.RedisConnection) private redis: Redis) {}
   * await this.redis.set('key', 'value', 'EX', 3600)
   * ```
   */
  RedisConnection: Symbol.for('RedisConnection'),

  /**
   * OpenAI 客户端标识符 (预留)
   * 
   * 功能：OpenAI API 客户端管理
   * 实现：OpenAI 客户端工厂函数 (待实现)
   * 作用域：单例 (Singleton)
   * 依赖：ConfigService, Logger
   * 
   * 预期功能：
   * - OpenAI API 的调用封装
   * - 请求重试和错误处理
   * - API 密钥和配置管理
   * 
   * 预期用法：
   * ```typescript
   * constructor(@inject(TYPES.OpenAIClient) private openai: OpenAI) {}
   * const response = await this.openai.chat.completions.create({...})
   * ```
   */
  OpenAIClient: Symbol.for('OpenAIClient'),
} as const

// ================================
// 统一导出所有类型
// ================================
/**
 * 所有依赖注入类型的统一导出
 * 
 * 这个对象包含了应用中所有的依赖注入类型标识符，
 * 通过合并各个分类的类型定义来提供统一的访问接口。
 * 
 * 使用方式：
 * ```typescript
 * import { TYPES } from '@/core/di'
 * 
 * // 注册服务
 * container.bind<ILogger>(TYPES.Logger).to(LoggerService)
 * 
 * // 注入依赖
 * constructor(@inject(TYPES.Logger) private logger: ILogger) {}
 * ```
 * 
 * 包含的类型分类：
 * - CORE_TYPES: 核心基础设施服务
 * - SERVICE_TYPES: 业务逻辑服务
 * - REPOSITORY_TYPES: 数据访问层
 * - CONTROLLER_TYPES: 控制器层
 * - EXTERNAL_TYPES: 外部服务集成
 */
export const TYPES = {
  ...CORE_TYPES,
  ...SERVICE_TYPES,
  ...REPOSITORY_TYPES,
  ...CONTROLLER_TYPES,
  ...EXTERNAL_TYPES,
} as const

// ================================
// 类型辅助工具
// ================================

/**
 * 获取所有已定义的依赖注入类型
 * 
 * 功能：返回 TYPES 对象中所有的 Symbol 值
 * 用途：调试、开发时的类型检查、容器验证
 * 
 * 使用场景：
 * - 验证容器中是否注册了所有必需的服务
 * - 调试时查看所有可用的类型标识符
 * - 单元测试中验证类型定义的完整性
 * 
 * @returns {symbol[]} 包含所有类型标识符的数组
 * 
 * @example
 * ```typescript
 * const allTypes = getAllTypes()
 * console.log(`定义了 ${allTypes.length} 个依赖注入类型`)
 * 
 * // 验证容器注册完整性
 * allTypes.forEach(type => {
 *   if (!container.isBound(type)) {
 *     console.warn(`类型 ${getTypeString(type)} 未注册`)
 *   }
 * })
 * ```
 */
export const getAllTypes = (): symbol[] => {
  return Object.values(TYPES)
}

/**
 * 检查类型是否已定义
 * 
 * 功能：验证给定的 Symbol 是否在 TYPES 中定义
 * 用途：类型验证、防止使用未定义的类型标识符
 * 
 * 使用场景：
 * - 动态类型检查和验证
 * - 防止拼写错误导致的类型标识符问题
 * - 运行时类型安全检查
 * 
 * @param {symbol} type 要检查的类型标识符
 * @returns {boolean} 如果类型已定义返回 true，否则返回 false
 * 
 * @example
 * ```typescript
 * const customType = Symbol.for('CustomService')
 * 
 * if (isTypeRegistered(customType)) {
 *   console.log('类型已定义，可以安全使用')
 * } else {
 *   console.warn('类型未定义，请先在 TYPES 中添加')
 * }
 * 
 * // 在注册服务前进行验证
 * if (isTypeRegistered(TYPES.Logger)) {
 *   container.bind(TYPES.Logger).to(LoggerService)
 * }
 * ```
 */
export const isTypeRegistered = (type: symbol): boolean => {
  return getAllTypes().includes(type)
}

/**
 * 获取类型的字符串表示
 * 
 * 功能：将 Symbol 类型标识符转换为可读的字符串
 * 用途：调试输出、日志记录、错误信息显示
 * 
 * 使用场景：
 * - 调试时输出类型信息
 * - 错误日志中显示类型名称
 * - 开发工具中的类型信息展示
 * 
 * @param {symbol} type 类型标识符
 * @returns {string} 类型的字符串表示，格式为 "Symbol(TypeName)"
 * 
 * @example
 * ```typescript
 * const typeString = getTypeString(TYPES.Logger)
 * console.log(`正在注册服务: ${typeString}`) // 输出: 正在注册服务: Symbol(Logger)
 * 
 * // 在错误处理中使用
 * try {
 *   const service = container.get(TYPES.UserService)
 * } catch (error) {
 *   logger.error(`无法解析服务 ${getTypeString(TYPES.UserService)}: ${error.message}`)
 * }
 * 
 * // 在调试信息中使用
 * getAllTypes().forEach(type => {
 *   console.log(`类型: ${getTypeString(type)}, 已注册: ${container.isBound(type)}`)
 * })
 * ```
 */
export const getTypeString = (type: symbol): string => {
  return type.toString()
}
