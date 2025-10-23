# 🚀 统一队列服务使用指南

## 🎯 概述

经过整合，现在项目只保留了**日志服务**和**队列服务**两个核心功能，为开发者提供了简单易用的黑盒化队列能力。

## 📁 整合后的项目结构

```
src/
├── services/                      # 🎯 核心服务（整合后）
│   ├── queue.service.ts           # 统一队列服务（包含所有队列功能）
│   └── example-tasks.service.ts   # 示例任务服务（演示用法）
├── controllers/                   # 🎮 控制器
│   └── queue.controller.ts        # 统一队列控制器
├── modules/                       # 📦 NestJS 模块
│   ├── queue.module.ts            # 统一队列模块
│   └── app/                       # 应用主模块
├── shared/                        # 🤝 共享资源
│   ├── interfaces/                # 接口定义
│   │   ├── logger.interface.ts    # 日志接口
│   │   └── config.interface.ts    # 配置接口
│   ├── services/                  # 共享服务
│   │   ├── logger.service.ts      # 日志服务
│   │   └── config.service.ts      # 配置服务
│   └── providers/                 # NestJS 提供者
│       └── logger.provider.ts     # 日志提供者
├── core/                          # 🏗️ 核心基础设施
│   ├── di/                        # 依赖注入系统
│   └── server/                    # 服务器配置
└── main.ts                        # 🚪 应用入口
```

## 🎯 核心功能

### 1. **统一队列服务** (`src/services/queue.service.ts`)

**包含的功能**：
- ✅ 任务队列管理（入队、出队、状态管理）
- ✅ 任务处理器注册和自动执行
- ✅ 优先级和并发控制
- ✅ 完整的生命周期回调系统
- ✅ 任务重试和错误处理
- ✅ 统计和监控功能
- ✅ 批量任务处理

**整合了原来的**：
- `TaskQueueService` - 底层队列逻辑
- `MultiProcessManager` - 多进程管理
- `SimpleQueueService` - 简化接口
- `MemoryQueueService` - 内存队列实现

### 2. **日志服务** (`src/shared/services/logger.service.ts`)

**功能**：
- ✅ 结构化日志记录
- ✅ 多级别日志支持
- ✅ 上下文信息记录

## 🚀 开发者使用指南

### 基础用法

```typescript
import { injectable, inject } from 'inversify'
import { TYPES } from '@/core/di'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { IQueueService } from '@/services/queue.service'

@injectable()
export class MyService {
  constructor(
    @inject(TYPES.Logger) private logger: ILogger,
    @inject(TYPES.QueueService) private queueService: IQueueService
  ) {
    // 注册任务处理器
    this.registerTaskHandlers()
  }

  // 1. 注册任务处理器
  private registerTaskHandlers(): void {
    this.queueService.registerProcessor('my_task', async (data) => {
      this.logger.info(`处理任务: ${data.name}`, 'MyService')
      // 执行具体的任务逻辑
      await this.doSomething(data)
      return `任务 ${data.name} 处理完成`
    })
  }

  // 2. 添加任务（异步）
  async addTaskAsync(taskData: any): Promise<string> {
    const task = await this.queueService.addTask('my_task', taskData, {
      priority: 'normal',
      callbacks: {
        onComplete: (task, result) => {
          this.logger.info(`任务完成: ${result}`, 'MyService')
        },
        onError: (task, error) => {
          this.logger.error(`任务失败: ${error.message}`, 'MyService')
        }
      }
    })
    return task.id
  }

  // 3. 添加任务（同步等待结果）
  async addTaskSync(taskData: any): Promise<string> {
    const taskId = await this.addTaskAsync(taskData)
    return await this.queueService.waitForTask<string>(taskId)
  }

  private async doSomething(data: any): Promise<void> {
    // 你的业务逻辑
  }
}
```

### 高级用法

```typescript
@injectable()
export class AdvancedService {
  constructor(
    @inject(TYPES.QueueService) private queueService: IQueueService
  ) {
    this.setupAdvancedHandlers()
  }

  private setupAdvancedHandlers(): void {
    // 复杂任务处理器
    this.queueService.registerProcessor('complex_task', async (data, task) => {
      // 可以访问完整的任务信息
      console.log(`处理任务 ${task.id}, 重试次数: ${task.retries}`)
      
      // 模拟长时间处理
      for (let i = 0; i < 10; i++) {
        await this.delay(1000)
        // 这里可以报告进度（如果需要的话）
      }
      
      return `复杂任务处理完成`
    })
  }

  // 批量处理
  async processBatch(items: any[]): Promise<string[]> {
    const tasks = await this.queueService.addBatchTasks(
      items.map(item => ({
        type: 'complex_task',
        data: item,
        options: { priority: 'high' }
      }))
    )

    const taskIds = tasks.map(task => task.id)
    
    // 等待所有任务完成
    const results = await this.queueService.waitForBatch<string>(taskIds)
    return results
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
```

## 📚 API 接口

### 队列管理接口

| 方法 | 端点 | 功能 | 示例 |
|------|------|------|------|
| GET | `/api/v1/queue/status` | 获取队列状态 | 查看队列健康状况 |
| GET | `/api/v1/queue/stats` | 获取统计信息 | 查看性能指标 |
| GET | `/api/v1/queue/health` | 健康检查 | 监控队列健康 |
| GET | `/api/v1/queue/tasks` | 获取任务列表 | 查看所有任务 |
| GET | `/api/v1/queue/tasks/{id}` | 获取任务详情 | 查看特定任务 |
| DELETE | `/api/v1/queue/tasks/{id}` | 取消任务 | 取消等待中的任务 |
| POST | `/api/v1/queue/pause` | 暂停队列 | 暂停任务处理 |
| POST | `/api/v1/queue/resume` | 恢复队列 | 恢复任务处理 |
| POST | `/api/v1/queue/cleanup` | 清理任务 | 清理已完成任务 |

### 示例任务接口

| 方法 | 端点 | 功能 | 说明 |
|------|------|------|------|
| POST | `/api/v1/queue/examples/email` | 邮件发送任务 | 演示异步任务处理 |
| POST | `/api/v1/queue/examples/file-process` | 文件处理任务 | 演示长时间任务 |
| POST | `/api/v1/queue/examples/batch` | 批量任务处理 | 演示批量操作 |

## 🎮 使用示例

### 1. 发送邮件任务

```bash
# 异步发送邮件
curl -X POST http://localhost:3000/api/v1/queue/examples/email \
  -H "Content-Type: application/json" \
  -d '{
    "to": "user@example.com",
    "subject": "测试邮件", 
    "content": "这是一封测试邮件",
    "priority": "normal"
  }'

# 响应
{
  "success": true,
  "message": "邮件任务已添加到队列",
  "taskId": "task_1760500729016_8dk4ec645",
  "estimatedTime": "1-3秒",
  "mode": "async"
}
```

### 2. 文件处理任务

```bash
curl -X POST http://localhost:3000/api/v1/queue/examples/file-process \
  -H "Content-Type: application/json" \
  -d '{
    "filePath": "/uploads/document.pdf",
    "operation": "compress",
    "options": {"quality": 80},
    "priority": "high"
  }'
```

### 3. 查看队列状态

```bash
curl -X GET http://localhost:3000/api/v1/queue/status

# 响应
{
  "pending": 2,
  "processing": 1,
  "completed": 15,
  "failed": 0,
  "cancelled": 0,
  "total": 18,
  "maxConcurrency": 6,
  "maxSize": 1000,
  "isHealthy": true
}
```

### 4. 获取任务详情

```bash
curl -X GET http://localhost:3000/api/v1/queue/tasks/task_1760500729016_8dk4ec645

# 响应
{
  "task": {
    "id": "task_1760500729016_8dk4ec645",
    "type": "send_email",
    "status": "completed",
    "priority": "normal",
    "createdAt": "2025-10-15T03:52:09.016Z",
    "startedAt": "2025-10-15T03:52:09.120Z",
    "completedAt": "2025-10-15T03:52:11.234Z",
    "retries": 0,
    "maxRetries": 3,
    "result": "邮件已发送到 user@example.com: 测试邮件"
  }
}
```

## 🎨 开发者友好特性

### 1. **黑盒化设计**
- 开发者不需要了解内部队列实现
- 简单的 API 接口，隐藏复杂性
- 自动的任务处理和生命周期管理

### 2. **完整的回调系统**
```typescript
await queueService.addTask('my_task', data, {
  callbacks: {
    onStart: (task) => console.log('任务开始'),
    onComplete: (task, result) => console.log('任务完成'),
    onError: (task, error) => console.log('任务失败'),
    onCancel: (task) => console.log('任务取消'),
  }
})
```

### 3. **灵活的使用方式**
```typescript
// 异步方式 - 立即返回任务ID
const taskId = await queueService.addTask('send_email', emailData)

// 同步方式 - 等待任务完成
const result = await queueService.waitForTask<string>(taskId)

// 批量处理
const taskIds = await queueService.addBatchTasks([...])
const results = await queueService.waitForBatch<string>(taskIds)
```

### 4. **自动任务处理器注册**
```typescript
// 只需要注册一次处理器
queueService.registerProcessor('my_task_type', async (data) => {
  // 处理逻辑
  return result
})

// 然后就可以无限次添加这种类型的任务
await queueService.addTask('my_task_type', taskData)
```

## 🔧 配置选项

### 环境变量

```bash
# 队列配置
QUEUE_MAX_CONCURRENCY=6        # 最大并发数
QUEUE_MAX_SIZE=1000           # 队列最大大小
QUEUE_DEFAULT_TIMEOUT=30000   # 默认任务超时时间（毫秒）
QUEUE_DEFAULT_MAX_RETRIES=3   # 默认最大重试次数
QUEUE_ENABLE_PRIORITY=true    # 是否启用优先级处理
QUEUE_CLEANUP_INTERVAL=60000  # 清理间隔（毫秒）

# 日志配置
LOG_LEVEL=info                # 日志级别
```

## 📊 监控和统计

### 队列状态监控

```javascript
// 获取实时状态
const status = await fetch('/api/v1/queue/status').then(r => r.json())
console.log(`队列健康: ${status.isHealthy}`)
console.log(`等待任务: ${status.pending}`)
console.log(`处理中: ${status.processing}`)

// 获取性能统计
const stats = await fetch('/api/v1/queue/stats').then(r => r.json())
console.log(`成功率: ${stats.statistics.successRate * 100}%`)
console.log(`平均处理时间: ${stats.statistics.averageProcessingTime}ms`)
console.log(`吞吐量: ${stats.statistics.throughputPerMinute} 任务/分钟`)
```

## 🎯 最佳实践

### 1. 任务处理器设计

```typescript
// ✅ 好的设计
queueService.registerProcessor('process_order', async (orderData) => {
  // 1. 验证数据
  if (!orderData.orderId) {
    throw new Error('订单ID不能为空')
  }

  // 2. 执行业务逻辑
  const result = await processOrderLogic(orderData)

  // 3. 返回结果
  return {
    orderId: orderData.orderId,
    status: 'processed',
    processedAt: new Date(),
    result
  }
})

// ❌ 不好的设计
queueService.registerProcessor('bad_task', async (data) => {
  // 没有错误处理
  // 没有数据验证
  // 返回值不明确
  doSomething()
})
```

### 2. 错误处理

```typescript
// 使用回调处理错误
await queueService.addTask('risky_task', data, {
  maxRetries: 5,
  callbacks: {
    onError: (task, error) => {
      // 记录错误日志
      logger.error(`任务失败: ${task.id}`, error.stack)
      
      // 发送告警通知
      if (task.retries >= task.maxRetries) {
        sendAlert(`任务 ${task.id} 最终失败`)
      }
    }
  }
})
```

### 3. 批量处理优化

```typescript
// 分批处理大量任务
async function processManyItems(items: any[]): Promise<void> {
  const batchSize = 50
  
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize)
    
    const tasks = await queueService.addBatchTasks(
      batch.map(item => ({
        type: 'process_item',
        data: item,
        options: { priority: 'normal' }
      }))
    )

    // 等待这批任务完成再处理下一批
    await queueService.waitForBatch(tasks.map(t => t.id))
    
    console.log(`已处理 ${Math.min(i + batchSize, items.length)} / ${items.length} 项`)
  }
}
```

## 🎉 整合优势

### 简化前 vs 简化后

| 方面 | 简化前 | 简化后 |
|------|--------|--------|
| **文件数量** | 15+ 个队列相关文件 | 3 个核心文件 |
| **学习成本** | 需要理解多层架构 | 只需要学会使用 API |
| **使用复杂度** | 需要了解内部实现 | 黑盒化，简单易用 |
| **维护成本** | 多个文件需要同步维护 | 单一文件，集中维护 |
| **功能完整性** | 功能分散在多个文件 | 功能集中，接口统一 |

### 开发者体验提升

1. **🎯 专注业务逻辑**: 不需要关心队列内部实现
2. **📝 简单 API**: 只需要学会几个核心方法
3. **🔄 完整生命周期**: 自动处理任务状态转换
4. **📊 内置监控**: 自动收集统计信息
5. **🛡️ 错误处理**: 自动重试和错误恢复

## 🚀 快速开始示例

### 创建你的第一个任务服务

```typescript
// 1. 创建服务类
@injectable()
export class MyBusinessService {
  constructor(
    @inject(TYPES.Logger) private logger: ILogger,
    @inject(TYPES.QueueService) private queueService: IQueueService
  ) {
    this.initTaskHandlers()
  }

  // 2. 注册任务处理器
  private initTaskHandlers(): void {
    this.queueService.registerProcessor('send_notification', async (data: {
      userId: string
      message: string
      type: 'email' | 'sms' | 'push'
    }) => {
      // 你的通知发送逻辑
      await this.sendNotification(data)
      return `通知已发送给用户 ${data.userId}`
    })
  }

  // 3. 提供业务方法
  async notifyUser(userId: string, message: string, type: 'email' | 'sms' | 'push'): Promise<string> {
    const task = await this.queueService.addTask('send_notification', {
      userId, message, type
    }, {
      priority: 'high',
      callbacks: {
        onComplete: (task, result) => {
          this.logger.info(`通知发送成功: ${result}`, 'MyBusinessService')
        }
      }
    })
    
    return task.id
  }

  private async sendNotification(data: any): Promise<void> {
    // 实现你的通知发送逻辑
  }
}
```

### 在控制器中使用

```typescript
@Controller('notifications')
export class NotificationController {
  constructor(
    @Inject('MY_BUSINESS_SERVICE') private businessService: MyBusinessService
  ) {}

  @Post('send')
  async sendNotification(@Body() data: {
    userId: string
    message: string
    type: 'email' | 'sms' | 'push'
  }) {
    const taskId = await this.businessService.notifyUser(
      data.userId, 
      data.message, 
      data.type
    )
    
    return {
      success: true,
      message: '通知任务已添加到队列',
      taskId
    }
  }
}
```

---

**🎊 现在你有了一个简单、强大、易用的队列系统！只需要关注你的业务逻辑，队列的复杂性都被隐藏了。**

## 📋 核心概念总结

- **📥 入队**: `addTask()` - 添加任务到队列
- **📤 出队**: 自动处理，无需手动操作
- **🔄 回调**: 任务生命周期的完整回调支持
- **⏳ 等待**: `waitForTask()` - 同步等待任务完成
- **📊 监控**: 内置的状态和统计信息
- **🎯 黑盒**: 隐藏复杂实现，提供简单接口

**开发者只需要：注册处理器 → 添加任务 → 获取结果！** 🚀

