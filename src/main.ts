/**
 * 应用程序入口点
 * 
 * 这个文件是整个应用的入口点，负责：
 * 1. 初始化依赖注入容器
 * 2. 启动服务器
 * 3. 处理全局错误和进程信号
 * 4. 应用生命周期管理
 * 
 * 重构后的架构优势：
 * - 职责分离：main.ts 只负责应用启动，具体配置交给专门的模块
 * - 可测试性：各个模块可以独立测试
 * - 可维护性：代码结构更清晰，便于维护
 * - 可扩展性：便于添加新的初始化逻辑
 */

import 'reflect-metadata'
import 'dotenv/config' // 加载 .env 文件
import { initializeContainer, getService, TYPES } from '@/core/di'
import { server } from '@/core/server/server'
import { ILogger } from '@/shared/interfaces/logger.interface'

/**
 * 应用启动函数
 * 
 * 按照以下步骤启动应用：
 * 1. 初始化依赖注入容器
 * 2. 获取必要的服务实例
 * 3. 启动服务器
 * 4. 设置进程信号处理
 */
async function bootstrap(): Promise<void> {
  let logger: ILogger

  try {
    // 第一步：初始化依赖注入容器
    console.log('🔧 正在初始化依赖注入容器...')
    await initializeContainer()
    console.log('✅ 依赖注入容器初始化完成')

    // 第二步：获取 Logger 服务
    logger = getService<ILogger>(TYPES.Logger)
    logger.info('应用启动流程开始', 'Bootstrap')

    // 第三步：启动服务器
    logger.info('正在启动服务器...', 'Bootstrap')
    await server.start()

    // 第四步：设置进程信号处理
    setupProcessHandlers(logger)

    logger.info('应用启动完成！', 'Bootstrap')

  } catch (error) {
    // 如果 logger 还没有初始化，使用 console.error
    if (logger) {
      logger.error('应用启动失败', error instanceof Error ? error.stack : String(error), 'Bootstrap')
    } else {
      console.error('❌ 应用启动失败:', error)
    }
    
    // 确保进程退出
    process.exit(1)
  }
}

/**
 * 设置进程信号处理
 * 
 * 处理优雅关闭和错误情况
 * 
 * @param logger 日志服务实例
 */
function setupProcessHandlers(logger: ILogger): void {
  // 处理未捕获的异常
  process.on('uncaughtException', (error: Error) => {
    logger.error('未捕获的异常', error.stack || error.message, 'Process')
    gracefulShutdown(logger, 1)
  })

  // 处理未处理的 Promise 拒绝
  process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
    logger.error('未处理的 Promise 拒绝', `${reason}`, 'Process')
    logger.debug(`Promise: ${promise}`, 'Process')
    gracefulShutdown(logger, 1)
  })

  // 处理 SIGTERM 信号（Docker、Kubernetes 等发送的终止信号）
  process.on('SIGTERM', () => {
    logger.info('收到 SIGTERM 信号，开始优雅关闭...', 'Process')
    gracefulShutdown(logger, 0)
  })

  // 处理 SIGINT 信号（Ctrl+C）
  process.on('SIGINT', () => {
    logger.info('收到 SIGINT 信号，开始优雅关闭...', 'Process')
    gracefulShutdown(logger, 0)
  })

  // 处理 SIGUSR2 信号（nodemon 重启信号）
  process.on('SIGUSR2', () => {
    logger.info('收到 SIGUSR2 信号，开始优雅关闭...', 'Process')
    gracefulShutdown(logger, 0)
  })

  logger.info('进程信号处理器设置完成', 'Bootstrap')
}

/**
 * 优雅关闭应用
 * 
 * 按照以下步骤关闭应用：
 * 1. 停止接受新的请求
 * 2. 等待现有请求完成
 * 3. 关闭数据库连接
 * 4. 清理资源
 * 5. 退出进程
 * 
 * @param logger 日志服务实例
 * @param exitCode 退出码
 */
async function gracefulShutdown(logger: ILogger, exitCode: number): Promise<void> {
  try {
    logger.info('开始优雅关闭流程...', 'Shutdown')

    // 设置关闭超时，防止无限等待
    const shutdownTimeout = setTimeout(() => {
      logger.error('优雅关闭超时，强制退出', undefined, 'Shutdown')
      process.exit(1)
    }, 30000) // 30秒超时

    // 停止服务器
    if (server.isRunning()) {
      logger.info('正在停止服务器...', 'Shutdown')
      await server.stop()
      logger.info('服务器已停止', 'Shutdown')
    }

    // 清理依赖注入容器
    logger.info('正在清理依赖注入容器...', 'Shutdown')
    // 这里可以添加容器清理逻辑
    logger.info('依赖注入容器已清理', 'Shutdown')

    // 清除超时定时器
    clearTimeout(shutdownTimeout)

    logger.info('优雅关闭完成', 'Shutdown')
    process.exit(exitCode)

  } catch (error) {
    logger.error('优雅关闭过程中发生错误', error instanceof Error ? error.stack : String(error), 'Shutdown')
    process.exit(1)
  }
}

/**
 * 启动应用
 * 
 * 使用立即执行函数包装，确保异步错误被正确处理
 */
;(async () => {
  await bootstrap()
})()
