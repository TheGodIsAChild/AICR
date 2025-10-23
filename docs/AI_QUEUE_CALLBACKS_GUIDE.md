# AI 队列回调机制使用指南

## 📋 概述

AI 队列任务支持完整的生命周期回调，帮助你监控和管理 AI 任务的执行过程。

## 🎯 支持的回调

### 1. onStart - 任务开始回调

当任务从队列中取出并开始执行时触发。

```typescript
onStart: (taskId: string) => {
  console.log(`任务开始: ${taskId}`)
  // 可以发送通知、更新UI状态等
}
```

**使用场景**：
- 更新用户界面状态
- 发送开始处理的通知
- 记录开始时间
- 更新数据库状态

---

### 2. onSuccess - 任务成功回调

当任务成功完成时触发。

```typescript
onSuccess: (taskId: string, result: any) => {
  console.log(`任务成功: ${taskId}`)
  console.log(`结果: ${result.content}`)
  // 保存结果、发送通知等
}
```

**使用场景**：
- 保存AI生成的内容到数据库
- 发送成功通知给用户
- 触发下一步工作流
- 更新缓存

---

### 3. onError - 任务失败回调

当任务执行失败时触发。

```typescript
onError: (taskId: string, error: Error) => {
  console.error(`任务失败: ${taskId}`)
  console.error(`错误: ${error.message}`)
  // 记录错误、重试、通知等
}
```

**使用场景**：
- 记录错误日志
- 发送失败通知
- 触发告警
- 决定是否重试

---

### 4. onComplete - 任务完成回调

无论任务成功或失败，最终都会触发（在 onSuccess 或 onError 之后）。

```typescript
onComplete: (taskId: string) => {
  console.log(`任务完成（无论成功失败）: ${taskId}`)
  // 清理资源、更新统计等
}
```

**使用场景**：
- 清理临时资源
- 更新统计数据
- 释放连接
- 最终状态同步

---

## 💻 完整示例

### 示例 1：在控制器中使用回调

当前的豆包测试接口已经实现了完整的回调：

```typescript
// 定义回调
const callbacks = {
  onStart: (taskId: string) => {
    this.logger.info(`🚀 豆包任务开始: ${taskId}`, 'AIController')
  },
  onSuccess: (taskId: string, result: any) => {
    this.logger.info(
      `✅ 豆包任务成功: ${taskId} - 内容长度: ${result.content?.length} 字符`,
      'AIController'
    )
  },
  onError: (taskId: string, error: Error) => {
    this.logger.error(
      `❌ 豆包任务失败: ${taskId}`,
      error.stack,
      'AIController'
    )
  },
  onComplete: (taskId: string) => {
    this.logger.info(`🏁 豆包任务完成: ${taskId}`, 'AIController')
  },
}

// 添加任务（带回调）
const taskInfo = await aiTasksService.addSimpleChatTask(
  {
    provider: AIProvider.DOUBAO,
    prompt: '写一首诗',
  },
  'normal',
  callbacks
)
```

---

### 示例 2：保存结果到数据库

```typescript
import { Injectable } from '@nestjs/common'
import { AITasksService } from '@/modules/ai/services/ai-tasks.service'
import { AIProvider } from '@/modules/ai/interfaces/ai.interface'

@Injectable()
export class ContentService {
  constructor(
    private readonly aiTasksService: AITasksService,
    private readonly contentRepository: ContentRepository
  ) {}

  async generateContent(userId: string, prompt: string) {
    // 定义回调
    const callbacks = {
      onStart: (taskId: string) => {
        // 记录任务开始
        console.log(`用户 ${userId} 的AI任务开始: ${taskId}`)
      },
      
      onSuccess: async (taskId: string, result: any) => {
        // 保存AI生成的内容到数据库
        await this.contentRepository.save({
          userId,
          taskId,
          content: result.content,
          provider: result.provider,
          createdAt: new Date(),
        })
        
        console.log(`内容已保存: ${taskId}`)
        
        // 发送通知给用户
        await this.notificationService.send(userId, {
          title: 'AI 内容生成完成',
          message: '您的内容已生成，请查看',
          link: `/content/${taskId}`
        })
      },
      
      onError: async (taskId: string, error: Error) => {
        // 记录失败
        await this.contentRepository.markAsFailed(taskId, error.message)
        
        // 通知用户失败
        await this.notificationService.send(userId, {
          title: 'AI 内容生成失败',
          message: error.message,
        })
      },
      
      onComplete: (taskId: string) => {
        // 清理临时数据
        this.cleanupTempData(taskId)
      }
    }

    // 添加任务
    const taskInfo = await this.aiTasksService.addSimpleChatTask(
      {
        provider: AIProvider.DOUBAO,
        prompt,
        systemPrompt: '你是一个内容创作助手',
      },
      'normal',
      callbacks
    )

    return {
      taskId: taskInfo.taskId,
      message: '内容生成任务已创建，请稍后查看'
    }
  }
}
```

---

### 示例 3：实时统计

```typescript
@Injectable()
export class AIAnalyticsService {
  private stats = {
    totalTasks: 0,
    successTasks: 0,
    failedTasks: 0,
    totalProcessingTime: 0,
  }

  async processAIRequest(prompt: string) {
    const startTime = Date.now()

    const callbacks = {
      onStart: (taskId: string) => {
        this.stats.totalTasks++
        console.log(`总任务数: ${this.stats.totalTasks}`)
      },
      
      onSuccess: (taskId: string, result: any) => {
        this.stats.successTasks++
        this.stats.totalProcessingTime += Date.now() - startTime
        
        const avgTime = this.stats.totalProcessingTime / this.stats.successTasks
        console.log(`成功率: ${(this.stats.successTasks / this.stats.totalTasks * 100).toFixed(2)}%`)
        console.log(`平均耗时: ${avgTime.toFixed(2)}ms`)
      },
      
      onError: (taskId: string, error: Error) => {
        this.stats.failedTasks++
        console.log(`失败率: ${(this.stats.failedTasks / this.stats.totalTasks * 100).toFixed(2)}%`)
      },
    }

    return await this.aiTasksService.addSimpleChatTask(
      {
        provider: AIProvider.DOUBAO,
        prompt,
      },
      'normal',
      callbacks
    )
  }

  getStats() {
    return {
      ...this.stats,
      successRate: (this.stats.successTasks / this.stats.totalTasks * 100).toFixed(2) + '%',
      averageTime: (this.stats.totalProcessingTime / this.stats.successTasks).toFixed(2) + 'ms',
    }
  }
}
```

---

### 示例 4：Webhook 集成

```typescript
@Injectable()
export class WebhookService {
  async handleExternalWebhook(webhookData: any) {
    // 提取需要AI处理的内容
    const prompt = webhookData.content

    // 定义回调 - 处理完成后回调原系统
    const callbacks = {
      onSuccess: async (taskId: string, result: any) => {
        // AI处理成功后，回调原系统
        await fetch(webhookData.callbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            taskId,
            status: 'success',
            content: result.content,
            timestamp: new Date(),
          })
        })
        
        console.log(`已回调原系统: ${webhookData.callbackUrl}`)
      },
      
      onError: async (taskId: string, error: Error) => {
        // AI处理失败，通知原系统
        await fetch(webhookData.callbackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            taskId,
            status: 'error',
            error: error.message,
            timestamp: new Date(),
          })
        })
      }
    }

    // 添加任务（带回调）
    return await this.aiTasksService.addSimpleChatTask(
      {
        provider: AIProvider.DOUBAO,
        prompt,
      },
      'high', // Webhook通常优先级较高
      callbacks
    )
  }
}
```

---

## 🎯 实际应用场景

### 场景 1：用户内容生成

```typescript
// 用户提交内容生成请求
async createContent(userId: string, prompt: string) {
  const callbacks = {
    onSuccess: async (taskId, result) => {
      // 保存到数据库
      await db.contents.create({
        userId,
        taskId,
        content: result.content
      })
      
      // 发送邮件通知
      await emailService.send(userId, '内容生成完成')
      
      // 推送通知
      await pushService.notify(userId, '您的内容已生成')
    }
  }

  return await aiTasksService.addSimpleChatTask(data, 'normal', callbacks)
}
```

### 场景 2：批量处理

```typescript
async processBatch(items: string[]) {
  let completed = 0
  let failed = 0

  for (const item of items) {
    await aiTasksService.addSimpleChatTask(
      { provider: AIProvider.DOUBAO, prompt: item },
      'normal',
      {
        onSuccess: () => { completed++ },
        onError: () => { failed++ },
        onComplete: () => {
          console.log(`进度: ${completed + failed}/${items.length}`)
        }
      }
    )
  }
}
```

### 场景 3：实时监控

```typescript
const monitor = {
  activeTasks: new Set<string>(),
  
  callbacks: {
    onStart: (taskId) => {
      monitor.activeTasks.add(taskId)
      console.log(`当前活跃任务: ${monitor.activeTasks.size}`)
    },
    onComplete: (taskId) => {
      monitor.activeTasks.delete(taskId)
      console.log(`剩余任务: ${monitor.activeTasks.size}`)
    }
  }
}
```

---

## 📊 日志输出示例

启动服务器后，当你调用豆包队列接口，会看到以下日志：

```
[INFO] 添加简单 AI 聊天任务到队列: doubao
[INFO] 🚀 豆包任务开始: task_1729000000_abc123
[INFO] 🚀 AI 任务开始: task_1729000000_abc123 [doubao]
[INFO] 处理简单 AI 聊天任务: doubao
[INFO] 调用 AI: provider=doubao, model=默认
[INFO] doubao Provider 已创建并初始化
[INFO] AI 调用成功: provider=doubao, tokens=50, duration=1234ms
[INFO] ✅ 豆包任务成功: task_xxx - 内容长度: 200 字符
[INFO] ✅ AI 任务成功: task_xxx [doubao] - 内容: 你好！我是豆包...
[INFO] 🏁 豆包任务完成: task_xxx
[INFO] 🏁 AI 任务完成: task_xxx [doubao]
```

---

## 🧪 测试回调功能

### 在 Swagger 中测试

1. 访问 `http://localhost:3000/api/docs`
2. 找到 `POST /api/v1/ai/test/doubao/queue`
3. 点击 "Try it out"
4. 输入：
   ```json
   {
     "prompt": "写一首关于春天的诗",
     "systemPrompt": "你是一个诗人",
     "waitForResult": false,
     "priority": "high"
   }
   ```
5. 点击 "Execute"
6. **查看服务器日志**，你会看到所有回调触发的日志：
   - 🚀 任务开始
   - ✅ 任务成功
   - 🏁 任务完成

---

### 使用 curl 测试

```bash
# 异步模式 - 查看日志中的回调输出
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "你好",
    "waitForResult": false
  }'

# 然后观察服务器终端的日志输出
```

---

## 🔔 回调执行顺序

### 成功场景

```
1. onStart    → 任务开始执行
2. (AI处理中)
3. onSuccess  → AI返回成功结果
4. onComplete → 任务最终完成
```

### 失败场景

```
1. onStart    → 任务开始执行
2. (AI处理中)
3. onError    → AI调用失败
4. onComplete → 任务最终完成
```

### 取消场景

```
1. onStart    → 任务开始执行
2. (用户取消)
3. onCancel   → 任务被取消
4. onComplete → 任务最终完成
```

---

## 💡 最佳实践

### 1. 异常处理

回调函数应该自己处理异常，避免影响队列处理：

```typescript
const callbacks = {
  onSuccess: async (taskId, result) => {
    try {
      await saveToDatabase(result)
      await sendNotification(userId)
    } catch (error) {
      console.error('回调处理失败:', error)
      // 不要抛出异常
    }
  }
}
```

### 2. 避免阻塞

回调应该快速执行，避免阻塞队列：

```typescript
// ❌ 不好 - 阻塞队列
onSuccess: async (taskId, result) => {
  await slowDatabaseOperation(result) // 可能很慢
}

// ✅ 好 - 异步处理
onSuccess: (taskId, result) => {
  // 立即返回，后台处理
  setImmediate(async () => {
    await slowDatabaseOperation(result)
  })
}
```

### 3. 日志记录

使用统一的日志格式：

```typescript
const callbacks = {
  onStart: (taskId) => {
    logger.info(`🚀 [${provider}] 任务开始: ${taskId}`)
  },
  onSuccess: (taskId, result) => {
    logger.info(`✅ [${provider}] 任务成功: ${taskId}`)
  },
  onError: (taskId, error) => {
    logger.error(`❌ [${provider}] 任务失败: ${taskId} - ${error.message}`)
  }
}
```

---

## 📈 监控和统计

### 实现任务统计

```typescript
@Injectable()
export class AIMonitorService {
  private metrics = {
    started: 0,
    succeeded: 0,
    failed: 0,
    totalTime: 0,
  }

  getCallbacks() {
    return {
      onStart: (taskId: string) => {
        this.metrics.started++
      },
      
      onSuccess: (taskId: string, result: any) => {
        this.metrics.succeeded++
        this.metrics.totalTime += result.duration || 0
      },
      
      onError: (taskId: string, error: Error) => {
        this.metrics.failed++
      },
    }
  }

  getMetrics() {
    return {
      ...this.metrics,
      successRate: ((this.metrics.succeeded / this.metrics.started) * 100).toFixed(2) + '%',
      averageTime: (this.metrics.totalTime / this.metrics.succeeded).toFixed(2) + 'ms',
    }
  }
}

// 使用
const callbacks = monitorService.getCallbacks()
await aiTasksService.addSimpleChatTask(data, 'normal', callbacks)
```

---

## 🎯 总结

### 回调的价值

1. **实时监控** - 了解任务执行状态
2. **错误处理** - 及时处理失败情况
3. **业务集成** - 与其他系统集成
4. **用户体验** - 及时通知用户
5. **数据持久化** - 保存AI生成的内容
6. **性能分析** - 统计和优化

### 当前实现

✅ 豆包测试接口已实现完整回调
✅ 通用AI队列接口已实现完整回调
✅ 自动日志记录（开始、成功、失败、完成）
✅ 支持自定义回调逻辑

### 使用建议

- 🎯 **简单测试** - 使用默认日志回调
- 🎯 **生产环境** - 添加数据保存、通知等业务逻辑
- 🎯 **监控** - 实现统计和告警回调
- 🎯 **Webhook** - 实现回调通知机制

**回调机制已完全实现，开始使用吧！** 🚀

