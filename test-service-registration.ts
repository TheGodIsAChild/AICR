/**
 * 服务注册测试脚本
 * 
 * 用于验证新的服务注册系统是否正常工作
 */

import 'reflect-metadata'
import 'dotenv/config'
import { initializeContainer, getService, TYPES, printServiceRegistrationSummary } from './src/core/di'

async function testServiceRegistration() {
  console.log('🧪 开始测试服务注册...\n')

  try {
    // 1. 打印服务注册配置摘要
    console.log('1️⃣ 服务注册配置摘要:')
    printServiceRegistrationSummary()

    // 2. 初始化容器
    console.log('2️⃣ 初始化容器...')
    await initializeContainer()

    // 3. 测试获取各个服务
    console.log('\n3️⃣ 测试获取服务...')
    
    // 测试 Logger 服务
    const logger = getService<any>(TYPES.Logger)
    console.log('✅ Logger 服务获取成功:', logger.constructor.name)
    
    // 测试 ConfigService
    const configService = getService<any>(TYPES.ConfigService)
    console.log('✅ ConfigService 获取成功:', configService.constructor.name)
    
    // 测试 QueueService
    const queueService = getService<any>(TYPES.QueueService)
    console.log('✅ QueueService 获取成功:', queueService.constructor.name)
    
    // 测试 ExampleTasksService
    const exampleTasksService = getService<any>(TYPES.ExampleTasksService)
    console.log('✅ ExampleTasksService 获取成功:', exampleTasksService.constructor.name)

    console.log('\n✅ 所有测试通过！服务注册系统工作正常。\n')

  } catch (error) {
    console.error('\n❌ 测试失败:', error)
    process.exit(1)
  }
}

// 运行测试
testServiceRegistration()

