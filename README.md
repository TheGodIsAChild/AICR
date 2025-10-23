# KOA-AICR - 统一队列服务系统

> 🚀 基于 NestJS + Inversify.js + TypeScript 构建的高性能任务队列服务

## 📖 项目简介

KOA-AICR 是一个专门为开发者设计的统一队列服务系统。它提供了简单易用的任务队列能力，支持异步任务处理、批量操作、完整的生命周期管理和监控功能。

### 🎯 核心功能

- **📋 统一队列服务**: 黑盒化的任务队列，开发者只需关注业务逻辑
- **⚡ 高性能处理**: 支持并发控制、优先级队列、自动重试
- **🔄 完整生命周期**: 任务创建、处理、完成、失败的完整回调支持
- **📊 内置监控**: 实时状态监控、性能统计、健康检查
- **🤖 AI 代码审查**: GitLab Webhook 集成，自动审查 MR 并发送智能评论
- **🔐 JWT 认证**: 完整的用户认证和授权系统
- **🎮 开发者友好**: 简单的 API 接口，丰富的使用示例

## 🚀 快速开始

### 环境要求

- Node.js >= 16
- pnpm >= 8

### 安装依赖

```bash
# 克隆项目
git clone <your-repo-url>
cd KOA-AICR

# 安装依赖
pnpm install
```

### 启动项目

```bash
# 开发模式启动
pnpm run start:dev

# 生产模式启动
pnpm run start:prod
```

### 访问服务

- **API 服务**: http://localhost:3000/api/v1
- **API 文档**: http://localhost:3000/api/docs
- **队列状态**: http://localhost:3000/api/v1/queue/status

## 🏗️ 项目架构（整合后）

### 简化架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    KOA-AICR 统一架构                          │
├─────────────────────────────────────────────────────────────┤
│  Controller Layer (控制器层)                                 │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │  AppController  │  │ QueueController │                   │
│  │   应用主控制器   │  │   队列管理接口   │                   │
│  └─────────────────┘  └─────────────────┘                   │
├─────────────────────────────────────────────────────────────┤
│  Service Layer (服务层)                                      │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │ UnifiedQueueSvc │  │ExampleTasksSvc  │                   │
│  │   统一队列服务   │  │   示例任务服务   │                   │
│  └─────────────────┘  └─────────────────┘                   │
├─────────────────────────────────────────────────────────────┤
│  Infrastructure Layer (基础设施层)                           │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │   DI Container  │  │  ConfigService  │  │ LoggerService│ │
│  │   依赖注入容器   │  │   配置管理服务   │  │   日志服务    │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 整合后的目录结构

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
│   ├── services/                  # 共享服务
│   └── providers/                 # NestJS 提供者
├── core/                          # 🏗️ 核心基础设施
│   ├── di/                        # 依赖注入系统
│   └── server/                    # 服务器配置
└── main.ts                        # 🚪 应用入口
```

## 🎯 核心 API 使用

### 队列管理 API

```bash
# 获取队列状态
curl -X GET http://localhost:3000/api/v1/queue/status

# 发送邮件任务（异步）
curl -X POST http://localhost:3000/api/v1/queue/examples/email \
  -H "Content-Type: application/json" \
  -d '{
    "to": "user@example.com",
    "subject": "测试邮件",
    "content": "这是一封测试邮件",
    "priority": "normal"
  }'
```

**响应示例**:
```json
{
  "success": true,
  "message": "邮件任务已添加到队列",
  "taskId": "task_1760500729016_8dk4ec645",
  "estimatedTime": "1-3秒",
  "mode": "async"
}
```

### 支持的任务类型

- `send_email`: 邮件发送任务
- `process_file`: 文件处理任务
- `analyze_data`: 数据分析任务
- `generate_report`: 报告生成任务
- 自定义任务类型（通过注册处理器）

### 队列特性

- **并发控制**: 默认最大6个并发任务
- **优先级支持**: low, normal, high, urgent
- **自动重试**: 失败任务自动重试（默认3次）
- **生命周期回调**: 完整的任务状态回调

## ⚙️ 配置说明

### 环境变量

```bash
# 应用配置
NODE_ENV=development
PORT=3000

# 队列配置
QUEUE_MAX_CONCURRENCY=6        # 最大并发数
QUEUE_MAX_SIZE=1000           # 队列最大大小
QUEUE_DEFAULT_TIMEOUT=30000   # 默认任务超时时间（毫秒）
QUEUE_DEFAULT_MAX_RETRIES=3   # 默认最大重试次数
QUEUE_ENABLE_PRIORITY=true    # 是否启用优先级处理
QUEUE_CLEANUP_INTERVAL=60000  # 清理间隔（毫秒）

# 日志配置
LOG_LEVEL=info
```

## 🎮 开发者使用指南

### 1. 注册任务处理器

```typescript
import { injectable, inject } from 'inversify'
import { TYPES } from '@/core/di'
import { IQueueService } from '@/services/queue.service'

@injectable()
export class MyService {
  constructor(
    @inject(TYPES.QueueService) private queueService: IQueueService
  ) {
    // 注册任务处理器
    this.queueService.registerProcessor('my_task', async (data) => {
      // 你的业务逻辑
      await this.processData(data)
      return `处理完成: ${data.name}`
    })
  }
}
```

### 2. 添加任务

```typescript
// 异步添加任务
const task = await this.queueService.addTask('my_task', {
  name: 'test',
  data: { key: 'value' }
}, {
  priority: 'high',
  callbacks: {
    onComplete: (task, result) => {
      console.log('任务完成:', result)
    },
    onError: (task, error) => {
      console.error('任务失败:', error.message)
    }
  }
})

console.log('任务ID:', task.id)
```

### 3. 等待任务完成

```typescript
// 同步等待任务结果
try {
  const result = await this.queueService.waitForTask<string>(taskId)
  console.log('任务结果:', result)
} catch (error) {
  console.error('任务失败:', error.message)
}
```

### 4. 批量处理

```typescript
// 批量添加任务
const tasks = await this.queueService.addBatchTasks([
  { type: 'send_email', data: { to: 'user1@example.com' } },
  { type: 'send_email', data: { to: 'user2@example.com' } },
  { type: 'send_email', data: { to: 'user3@example.com' } },
])

// 等待所有任务完成
const results = await this.queueService.waitForBatch<string>(
  tasks.map(task => task.id)
)
```

## 📊 监控和统计

### 队列状态监控

```bash
# 获取队列状态
curl http://localhost:3000/api/v1/queue/status

# 获取性能统计
curl http://localhost:3000/api/v1/queue/stats

# 健康检查
curl http://localhost:3000/api/v1/queue/health
```

### 任务管理

```bash
# 获取所有任务
curl http://localhost:3000/api/v1/queue/tasks

# 获取特定状态的任务
curl http://localhost:3000/api/v1/queue/tasks?status=processing

# 获取任务详情
curl http://localhost:3000/api/v1/queue/tasks/{taskId}

# 取消任务
curl -X DELETE http://localhost:3000/api/v1/queue/tasks/{taskId}
```

## 🎯 整合优势

### 简化前 vs 简化后

| 方面 | 简化前 | 简化后 |
|------|--------|--------|
| **核心文件** | 15+ 个队列相关文件 | 3 个核心文件 |
| **学习成本** | 需要理解多层架构 | 只需要学会使用 API |
| **使用复杂度** | 需要了解内部实现 | 黑盒化，简单易用 |
| **维护成本** | 多个文件需要同步维护 | 单一文件，集中维护 |
| **功能完整性** | 功能分散在多个文件 | 功能集中，接口统一 |

### 开发者体验

1. **🎯 专注业务**: 不需要关心队列内部实现
2. **📝 简单 API**: 只需要学会几个核心方法
3. **🔄 自动处理**: 任务状态自动管理
4. **📊 内置监控**: 自动收集性能数据
5. **🛡️ 错误处理**: 自动重试和错误恢复

## 🔧 扩展开发

### 添加新的任务类型

```typescript
// 1. 注册处理器
queueService.registerProcessor('new_task_type', async (data) => {
  // 实现你的处理逻辑
  return result
})

// 2. 使用任务
const task = await queueService.addTask('new_task_type', taskData)
```

### 自定义回调处理

```typescript
await queueService.addTask('my_task', data, {
  callbacks: {
    onStart: (task) => {
      console.log(`任务开始: ${task.id}`)
      // 发送开始通知
    },
    onComplete: (task, result) => {
      console.log(`任务完成: ${result}`)
      // 发送完成通知
    },
    onError: (task, error) => {
      console.error(`任务失败: ${error.message}`)
      // 发送错误告警
    }
  }
})
```

## 🧪 测试

### 运行测试

```bash
# 单元测试
pnpm run test

# 端到端测试
pnpm run test:e2e

# 测试覆盖率
pnpm run test:cov
```

### 测试示例

```typescript
describe('QueueService', () => {
  it('should process tasks correctly', async () => {
    // 注册测试处理器
    queueService.registerProcessor('test_task', async (data) => {
      return `processed: ${data.value}`
    })

    // 添加任务
    const task = await queueService.addTask('test_task', { value: 'test' })
    
    // 等待完成
    const result = await queueService.waitForTask<string>(task.id)
    
    expect(result).toBe('processed: test')
  })
})
```

## 📚 文档导航

- 📖 **[统一队列服务指南](docs/UNIFIED_QUEUE_GUIDE.md)** - 详细的使用指南
- 👨‍💻 **[开发者指南](docs/DEVELOPER_GUIDE.md)** - 完整的开发指南
- 🏗️ **[架构总览](docs/ARCHITECTURE_OVERVIEW.md)** - 系统架构说明

## 🎯 项目特色

### ✨ 为什么选择 KOA-AICR？

1. **🎯 专业专注**: 专门为任务队列场景设计，不是通用框架
2. **🏗️ 架构简洁**: 整合设计，核心功能集中在少数文件中
3. **⚡ 高性能**: 内置并发控制和优化策略
4. **🔧 易集成**: 提供完整的 REST API 和简单的使用接口
5. **📊 生产就绪**: 完整的监控、日志、错误处理

### 🎨 核心优势

| 特性 | 传统队列方案 | KOA-AICR |
|------|-------------|----------|
| **复杂度** | 需要学习复杂的队列概念 | 黑盒化，简单易用 |
| **文件数量** | 分散在多个文件中 | 整合在3个核心文件 |
| **使用方式** | 需要了解内部实现 | 只需要注册处理器和添加任务 |
| **监控能力** | 需要自己实现 | 内置完整监控和统计 |
| **错误处理** | 需要手动处理 | 自动重试和错误恢复 |

## 🔍 常见使用场景

### 1. 邮件发送服务

```typescript
// 注册邮件处理器
queueService.registerProcessor('send_email', async (emailData) => {
  await emailService.send(emailData)
  return `邮件已发送到 ${emailData.to}`
})

// 发送邮件
const taskId = await queueService.addTask('send_email', {
  to: 'user@example.com',
  subject: '欢迎注册',
  content: '感谢您的注册...'
})
```

### 2. 文件处理服务

```typescript
// 注册文件处理器
queueService.registerProcessor('process_file', async (fileData) => {
  const result = await fileProcessor.process(fileData)
  return result
})

// 处理文件
const task = await queueService.addTask('process_file', {
  filePath: '/uploads/document.pdf',
  operation: 'compress'
}, {
  priority: 'high',
  timeout: 60000
})
```

### 3. 数据分析服务

```typescript
// 批量数据分析
const analysisTask = await queueService.addBatchTasks(
  datasets.map(dataset => ({
    type: 'analyze_data',
    data: { dataset, analysisType: 'summary' },
    options: { priority: 'normal' }
  }))
)

const results = await queueService.waitForBatch(
  analysisTask.map(task => task.id)
)
```

## 🛠️ 开发指南

### 创建自定义任务服务

```typescript
@injectable()
export class MyCustomService {
  constructor(
    @inject(TYPES.Logger) private logger: ILogger,
    @inject(TYPES.QueueService) private queueService: IQueueService
  ) {
    this.initializeHandlers()
  }

  private initializeHandlers(): void {
    // 注册自定义任务处理器
    this.queueService.registerProcessor('custom_task', async (data, task) => {
      this.logger.info(`处理自定义任务: ${task.id}`, 'MyCustomService')
      
      // 你的业务逻辑
      const result = await this.processCustomLogic(data)
      
      return result
    })
  }

  // 提供给外部使用的方法
  async processCustomTask(data: any): Promise<string> {
    const task = await this.queueService.addTask('custom_task', data, {
      priority: 'normal',
      callbacks: {
        onComplete: (task, result) => {
          this.logger.info(`自定义任务完成: ${result}`, 'MyCustomService')
        }
      }
    })
    
    return task.id
  }

  private async processCustomLogic(data: any): Promise<string> {
    // 实现你的具体业务逻辑
    return 'Custom processing completed'
  }
}
```

## 🚀 部署

### Docker 部署

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "run", "start:prod"]
```

### 环境配置

```bash
# .env
NODE_ENV=production
PORT=3000
QUEUE_MAX_CONCURRENCY=8
QUEUE_MAX_SIZE=2000
LOG_LEVEL=info
```

## 🆘 常见问题

### Q: 如何处理长时间运行的任务？
A: 设置更长的超时时间，并使用进度回调来跟踪处理进度。

### Q: 如何确保任务不丢失？
A: 系统内置了自动重试机制，失败的任务会自动重试指定次数。

### Q: 如何监控队列性能？
A: 使用内置的统计 API (`/queue/stats`) 和健康检查 API (`/queue/health`)。

### Q: 如何处理任务优先级？
A: 在添加任务时设置 `priority` 参数，支持 low、normal、high、urgent 四个级别。

## 🤖 GitLab 代码审查

### 功能概述

自动化 AI 代码审查功能，通过 GitLab Webhook 集成，在 MR 创建或更新时自动触发 AI 分析，并在 GitLab 中发送精确的行内评论。

### 快速配置

```bash
# 1. 配置环境变量
GITLAB_TOKEN=glpat-your-gitlab-token
GITLAB_WEBHOOK_TOKEN=your-webhook-secret
GITLAB_AUTO_REVIEW_ENABLED=true
GITLAB_AI_PROVIDER=deepseek

# 2. 配置 AI 服务（选择一个）
DEEPSEEK_API_KEY=your-deepseek-key
# 或使用其他 AI 提供商（OpenAI, Claude, Gemini）

# 3. 在 GitLab 配置 Webhook
# URL: https://your-domain.com/gitlab/webhook
# Secret Token: 与 GITLAB_WEBHOOK_TOKEN 一致
# Trigger: 勾选 Merge request events
```

### 核心特性

✅ **自动触发**: MR 创建/更新时自动审查  
✅ **智能分析**: AI 检测代码质量、性能、安全问题  
✅ **精确评论**: 行内评论定位到具体代码行  
✅ **多模式审查**: 根据变更大小智能切换审查策略  
✅ **智能 AI 选择**: 根据编程语言自动选择最佳 AI  
✅ **大文件支持**: 自动处理 diff 为 null 的情况  
✅ **多 AI 支持**: OpenAI、Claude、Gemini、DeepSeek 等  
✅ **自定义配置**: 支持语言级别的 AI 和提示词定制  
✅ **安全认证**: Webhook Token 验证  

### 详细文档

- 📖 [完整集成指南](./docs/GITLAB_CODE_REVIEW_GUIDE.md)
- ⚡ [高级功能](./docs/GITLAB_ADVANCED_FEATURES.md) - 智能 AI 选择、自定义配置
- 🚀 [快速参考](./GITLAB_QUICK_REFERENCE.md)
- 📝 [功能总结](./GITLAB_FEATURE_SUMMARY.md)
- 🧪 [测试指南](./test-gitlab-webhook.md)

### API 端点

```bash
# Webhook 接收
POST /gitlab/webhook

# 手动触发审查
POST /gitlab/webhook/review
Body: { "projectId": 123, "mrIid": 1 }
```

## 📚 完整文档索引

### 队列服务
- [统一队列指南](./docs/UNIFIED_QUEUE_GUIDE.md)
- [队列回调指南](./docs/AI_QUEUE_CALLBACKS_GUIDE.md)

### AI 服务
- [AI 服务指南](./docs/AI_SERVICE_GUIDE.md)
- [豆包配置指南](./docs/DOUBAO_SETUP_GUIDE.md)

### GitLab 集成
- [GitLab 代码审查指南](./docs/GITLAB_CODE_REVIEW_GUIDE.md)
- [高级功能](./docs/GITLAB_ADVANCED_FEATURES.md) - ⭐ 新增
- [快速参考](./GITLAB_QUICK_REFERENCE.md)
- [功能总结](./GITLAB_FEATURE_SUMMARY.md)
- [安装说明](./GITLAB_SETUP_INSTRUCTIONS.md)

### 认证
- [JWT 认证指南](./docs/JWT_AUTH_GUIDE.md)
- [Webhook 认证指南](./docs/WEBHOOK_AND_POSTMAN_AUTH_GUIDE.md)

### 示例
- [添加新服务示例](./examples/add-new-service-example.md)
- [GitLab Webhook 测试](./examples/gitlab-webhook-example.http)

---

🎉 **欢迎使用 KOA-AICR！现在你有了一个集成队列、AI 服务和代码审查的完整解决方案！**