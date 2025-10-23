/**
 * 服务器启动和配置
 * 
 * 这个文件负责：
 * 1. NestJS 应用的创建和配置
 * 2. 中间件的设置
 * 3. Swagger 文档的配置
 * 4. 全局配置的应用
 * 5. 服务器的启动和关闭
 * 
 * 将服务器逻辑从 main.ts 分离的好处：
 * - 职责分离：main.ts 只负责应用入口，server.ts 负责服务器配置
 * - 可测试性：可以独立测试服务器配置逻辑
 * - 可重用性：可以在不同环境中重用服务器配置
 * - 可维护性：服务器配置逻辑集中管理
 */

import { NestFactory } from '@nestjs/core'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from '@/modules/app/app.module'
import { getService, TYPES } from '@/core/di'
import { ILogger } from '@/shared/interfaces/logger.interface'

/**
 * 服务器配置选项
 */
export interface ServerOptions {
  /**
   * 服务器端口
   */
  port?: number

  /**
   * 是否启用 CORS
   */
  enableCors?: boolean

  /**
   * 是否启用 Swagger 文档
   */
  enableSwagger?: boolean

  /**
   * API 全局前缀
   */
  globalPrefix?: string

  /**
   * Swagger 文档路径
   */
  swaggerPath?: string

  /**
   * 是否启用请求验证
   */
  enableValidation?: boolean

  /**
   * 是否启用日志
   */
  enableLogging?: boolean
}

/**
 * 默认服务器配置
 */
const DEFAULT_SERVER_OPTIONS: Required<ServerOptions> = {
  port: 3000,
  enableCors: true,
  enableSwagger: true,
  globalPrefix: 'api/v1',
  swaggerPath: 'api/docs',
  enableValidation: true,
  enableLogging: true,
}

/**
 * 服务器类
 * 
 * 封装了 NestJS 应用的创建、配置和生命周期管理
 */
export class Server {
  private app: INestApplication | null = null
  private logger: ILogger | null = null
  private readonly options: Required<ServerOptions>

  /**
   * 构造函数
   * 
   * @param options 服务器配置选项
   */
  constructor(options: ServerOptions = {}) {
    this.options = { ...DEFAULT_SERVER_OPTIONS, ...options }
  }

  /**
   * 获取 Logger 实例
   * 延迟获取，确保容器已初始化
   */
  private getLogger(): ILogger {
    if (!this.logger) {
      this.logger = getService<ILogger>(TYPES.Logger)
    }
    return this.logger
  }

  /**
   * 创建 NestJS 应用实例
   * 
   * @returns NestJS 应用实例
   */
  private async createApp(): Promise<INestApplication> {
    this.getLogger().info('正在创建 NestJS 应用实例...', 'Server')

    const app = await NestFactory.create(AppModule, {
      logger: this.options.enableLogging ? ['error', 'warn', 'log'] : false,
      cors: this.options.enableCors,
    })

    this.getLogger().info('NestJS 应用实例创建成功', 'Server')
    return app
  }

  /**
   * 配置 CORS
   * 
   * @param app NestJS 应用实例
   */
  private configureCors(app: INestApplication): void {
    if (!this.options.enableCors) {
      return
    }

    this.getLogger().info('正在配置 CORS...', 'Server')

    app.enableCors({
      origin: this.getCorsOrigins(),
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
    })

    this.getLogger().info('CORS 配置完成', 'Server')
  }

  /**
   * 获取 CORS 允许的源
   * 
   * @returns CORS 源配置
   */
  private getCorsOrigins(): string[] | boolean {
    const nodeEnv = process.env.NODE_ENV || 'development'

    switch (nodeEnv) {
      case 'production':
        // 生产环境：只允许特定域名
        return process.env.CORS_ORIGINS?.split(',') || ['https://yourdomain.com']
      case 'staging':
        // 预发布环境：允许测试域名
        return ['https://staging.yourdomain.com', 'https://test.yourdomain.com']
      case 'development':
      default:
        // 开发环境：允许所有源
        return true
    }
  }

  /**
   * 配置全局管道
   * 
   * @param app NestJS 应用实例
   */
  private configureGlobalPipes(app: INestApplication): void {
    if (!this.options.enableValidation) {
      return
    }

    this.getLogger().info('正在配置全局验证管道...', 'Server')

    app.useGlobalPipes(
      new ValidationPipe({
        // 自动转换类型
        transform: true,
        // 去除未定义的属性
        whitelist: true,
        // 禁止额外属性
        forbidNonWhitelisted: true,
        // 详细错误信息
        disableErrorMessages: process.env.NODE_ENV === 'production',
        // 验证嵌套对象
        validateCustomDecorators: true,
      })
    )

    this.getLogger().info('全局验证管道配置完成', 'Server')
  }

  /**
   * 配置全局前缀
   * 
   * @param app NestJS 应用实例
   */
  private configureGlobalPrefix(app: INestApplication): void {
    if (!this.options.globalPrefix) {
      return
    }

    this.getLogger().info(`正在设置全局前缀: ${this.options.globalPrefix}`, 'Server')

    app.setGlobalPrefix(this.options.globalPrefix, {
      exclude: [
        // 健康检查接口不使用前缀
        { path: 'health', method: 'GET' as any },
        // Swagger 文档不使用前缀
        { path: this.options.swaggerPath, method: 'GET' as any },
      ],
    })

    this.getLogger().info('全局前缀设置完成', 'Server')
  }

  /**
   * 配置 Swagger 文档
   * 
   * @param app NestJS 应用实例
   */
  private configureSwagger(app: INestApplication): void {
    if (!this.options.enableSwagger) {
      return
    }

    this.getLogger().info('正在配置 Swagger 文档...', 'Server')

    const config = new DocumentBuilder()
      .setTitle('KOA-AICR API')
      .setDescription(
        '基于 NestJS + Inversify.js + TypeScript 的现代化后端应用 API 文档\n\n' +
          '## 特性\n' +
          '- 🏗️ 模块化架构设计\n' +
          '- 💉 依赖注入支持\n' +
          '- 📖 自动生成文档\n' +
          '- 🔒 JWT 认证授权\n' +
          '- 🤖 AI 模型集成\n' +
          '- 📊 数据持久化'
      )
      .setVersion('1.0.0')
      .setContact('开发团队', 'https://github.com/your-org/koa-aicr', 'dev@yourdomain.com')
      .setLicense('MIT', 'https://opensource.org/licenses/MIT')
      .addServer(`http://localhost:${this.options.port}`, '本地开发服务器')
      .addServer('https://api.yourdomain.com', '生产服务器')
      .addTag('应用', '应用基础接口')
      .addTag('用户', '用户管理相关接口')
      .addTag('认证', '认证授权相关接口')
      .addTag('AI', 'AI 模型相关接口')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: '请输入 JWT Token',
          in: 'header',
        },
        'JWT-auth'
      )
      .addApiKey(
        {
          type: 'apiKey',
          name: 'X-API-Key',
          in: 'header',
          description: '请输入 API Key',
        },
        'API-Key'
      )
      .build()

    const document = SwaggerModule.createDocument(app, config, {
      operationIdFactory: (controllerKey: string, methodKey: string) =>
        `${controllerKey}_${methodKey}`,
    })

    SwaggerModule.setup(this.options.swaggerPath, app, document, {
      swaggerOptions: {
        // 持久化认证信息
        persistAuthorization: true,
        // 标签排序
        tagsSorter: 'alpha',
        // 操作排序
        operationsSorter: 'alpha',
        // 显示请求持续时间
        displayRequestDuration: true,
        // 默认展开级别
        docExpansion: 'list',
        // 过滤器
        filter: true,
        // 显示扩展
        showExtensions: true,
        // 显示通用扩展
        showCommonExtensions: true,
      },
      customSiteTitle: 'KOA-AICR API 文档',
      customfavIcon: '/favicon.ico',
      customJs: [
        'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui-bundle.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui-standalone-preset.min.js',
      ],
      customCssUrl: [
        'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.15.5/swagger-ui.min.css',
      ],
    })

    this.getLogger().info(`Swagger 文档配置完成: /${this.options.swaggerPath}`, 'Server')
  }

  /**
   * 配置应用
   * 
   * @param app NestJS 应用实例
   */
  private async configureApp(app: INestApplication): Promise<void> {
    this.getLogger().info('正在配置应用...', 'Server')

    // 配置 CORS
    this.configureCors(app)

    // 配置全局管道
    this.configureGlobalPipes(app)

    // 配置全局前缀
    this.configureGlobalPrefix(app)

    // 配置 Swagger 文档
    this.configureSwagger(app)

    // 启用关闭钩子
    app.enableShutdownHooks()

    this.getLogger().info('应用配置完成', 'Server')
  }

  /**
   * 启动服务器
   * 
   * @returns 启动成功的应用实例
   */
  public async start(): Promise<INestApplication> {
    try {
      this.getLogger().info('正在启动服务器...', 'Server')

      // 创建应用实例
      this.app = await this.createApp()

      // 配置应用
      await this.configureApp(this.app)

      // 启动监听
      await this.app.listen(this.options.port)

      // 记录启动信息
      this.logStartupInfo()

      return this.app
    } catch (error) {
      this.getLogger().error('服务器启动失败', error instanceof Error ? error.stack : String(error), 'Server')
      throw error
    }
  }

  /**
   * 记录启动信息
   */
  private logStartupInfo(): void {
    const baseUrl = `http://localhost:${this.options.port}`

    this.getLogger().info('🚀 服务器启动成功！', 'Server')
    this.getLogger().info(`🌐 应用地址: ${baseUrl}/${this.options.globalPrefix}`, 'Server')

    if (this.options.enableSwagger) {
      this.getLogger().info(`📖 API 文档: ${baseUrl}/${this.options.swaggerPath}`, 'Server')
    }

    this.getLogger().info(`📦 Node.js 版本: ${process.version}`, 'Server')
    this.getLogger().info(`🔧 环境: ${process.env.NODE_ENV || 'development'}`, 'Server')
    this.getLogger().info(`⚡ 端口: ${this.options.port}`, 'Server')

    // 输出可用的路由信息（开发环境）
    if (process.env.NODE_ENV === 'development') {
      this.getLogger().info('📋 主要接口:', 'Server')
      this.getLogger().info(`   GET  ${baseUrl}/${this.options.globalPrefix} - Hello World`, 'Server')
      this.getLogger().info(`   GET  ${baseUrl}/${this.options.globalPrefix}/health - 健康检查`, 'Server')
    }
  }

  /**
   * 停止服务器
   */
  public async stop(): Promise<void> {
    if (!this.app) {
      this.getLogger().warn('服务器未启动，无需停止', 'Server')
      return
    }

    try {
      this.getLogger().info('正在停止服务器...', 'Server')

      await this.app.close()
      this.app = null

      this.getLogger().info('服务器已停止', 'Server')
    } catch (error) {
      this.getLogger().error('停止服务器时发生错误', error instanceof Error ? error.stack : String(error), 'Server')
      throw error
    }
  }

  /**
   * 获取应用实例
   * 
   * @returns NestJS 应用实例
   */
  public getApp(): INestApplication | null {
    return this.app
  }

  /**
   * 检查服务器是否正在运行
   * 
   * @returns 是否正在运行
   */
  public isRunning(): boolean {
    return this.app !== null
  }
}

/**
 * 创建并启动服务器的便捷函数
 * 
 * @param options 服务器配置选项
 * @returns 服务器实例
 */
export const createServer = async (options?: ServerOptions): Promise<Server> => {
  const server = new Server(options)
  await server.start()
  return server
}

/**
 * 默认服务器实例
 * 可以在应用中直接使用
 */
export const server = new Server()
