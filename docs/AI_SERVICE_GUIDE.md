# AI Service 使用指南

本文档介绍如何使用项目中的 AI 服务模块。

## 📋 目录

- [功能特性](#功能特性)
- [架构设计](#架构设计)
- [快速开始](#快速开始)
- [API 接口](#api-接口)
- [支持的 AI 提供商](#支持的-ai-提供商)
- [配置说明](#配置说明)
- [使用示例](#使用示例)

---

## 🎯 功能特性

### ✅ 核心功能

- **工厂模式设计** - 统一的 AI Provider 工厂，易于扩展
- **多 AI 提供商支持** - OpenAI、Claude、Gemini 等主流 AI
- **枚举驱动** - 通过枚举值选择 AI Provider 和模型
- **流式响应** - 支持 SSE 流式输出
- **配置灵活** - 通过环境变量配置 API Key
- **无需认证** - 测试接口无需 JWT 认证
- **错误处理** - 完善的错误处理和日志记录

### ✅ 支持的功能

- 文本对话（Chat Completion）
- 流式文本生成（Streaming）
- 多模态输入（文本、图片）
- 自定义系统提示词
- 温度、Token 等参数控制
- 健康检查和状态监控

---

## 🏗️ 架构设计

### 模块结构

```
src/modules/ai/
├── interfaces/
│   └── ai.interface.ts           # AI 相关接口和枚举定义
├── providers/
│   ├── base.provider.ts          # Provider 基类
│   ├── openai.provider.ts        # OpenAI 实现
│   ├── claude.provider.ts        # Claude 实现
│   └── gemini.provider.ts        # Gemini 实现
├── factories/
│   └── ai.factory.ts             # AI Provider 工厂
├── services/
│   └── ai.service.ts             # AI 主服务
├── controllers/
│   └── ai.controller.ts          # HTTP API 接口
└── ai.module.ts                  # AI 模块
```

### 设计模式

1. **工厂模式** - `AIFactory` 负责创建和管理 Provider 实例
2. **策略模式** - 不同的 Provider 实现统一的 `IAIProvider` 接口
3. **单例模式** - Provider 实例在工厂中缓存，避免重复创建

---

## 🚀 快速开始

### 1. 配置环境变量

编辑 `.env` 文件，配置你需要使用的 AI Provider 的 API Key：

```bash
# OpenAI 配置
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxx
OPENAI_DEFAULT_MODEL=gpt-4o-mini

# Claude 配置
CLAUDE_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxx
CLAUDE_DEFAULT_MODEL=claude-3-5-sonnet-20241022

# Gemini 配置
GEMINI_API_KEY=xxxxxxxxxxxxxxxxxxxx
GEMINI_DEFAULT_MODEL=gemini-pro
```

### 2. 启动服务器

```bash
pnpm dev
```

### 3. 访问 Swagger 文档

打开浏览器：`http://localhost:3000/api/docs`

在 "AI 服务" 标签下查看所有可用的接口。

### 4. 测试 AI 服务

```bash
# 快速测试 OpenAI
curl http://localhost:3000/api/v1/ai/test/openai

# 快速测试 Claude
curl http://localhost:3000/api/v1/ai/test/claude

# 快速测试 Gemini
curl http://localhost:3000/api/v1/ai/test/gemini
```

---

## 📡 API 接口

### 1. 简单对话（推荐用于测试）

**POST** `/api/v1/ai/simple`

```json
{
  "provider": "openai",
  "prompt": "写一首关于春天的诗",
  "systemPrompt": "你是一个专业的诗人",
  "model": "gpt-4o-mini"
}
```

**响应：**

```json
{
  "success": true,
  "data": {
    "provider": "openai",
    "model": "gpt-4o-mini",
    "content": "春风拂面绿意浓，\n百花争艳竞相开..."
  }
}
```

---

### 2. 标准聊天接口

**POST** `/api/v1/ai/chat`

```json
{
  "provider": "openai",
  "model": "gpt-4o-mini",
  "messages": [
    {
      "role": "system",
      "content": "你是一个专业的编程助手"
    },
    {
      "role": "user",
      "content": "如何用 Python 读取文件？"
    }
  ],
  "temperature": 0.7,
  "maxTokens": 2000
}
```

**响应：**

```json
{
  "success": true,
  "data": {
    "success": true,
    "provider": "openai",
    "model": "gpt-4o-mini",
    "content": "在 Python 中读取文件有多种方法...",
    "usage": {
      "promptTokens": 25,
      "completionTokens": 150,
      "totalTokens": 175
    },
    "timestamp": "2025-10-15T08:00:00.000Z",
    "duration": 1234
  }
}
```

---

### 3. 流式聊天

**POST** `/api/v1/ai/chat/stream`

请求体与标准聊天接口相同。

响应格式为 Server-Sent Events (SSE)：

```
data: {"delta":"在","done":false}

data: {"delta":" Python","done":false}

data: {"delta":" 中","done":false}

data: {"delta":"","done":true}
```

---

### 4. 获取可用的 Provider

**GET** `/api/v1/ai/providers`

```json
{
  "success": true,
  "data": {
    "providers": ["openai", "claude", "gemini"],
    "count": 3
  }
}
```

---

### 5. 检查 Provider 状态

**GET** `/api/v1/ai/providers/check?provider=openai`

```json
{
  "success": true,
  "data": {
    "provider": "openai",
    "available": true
  }
}
```

---

### 6. 健康检查

**GET** `/api/v1/ai/health`

```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "availableProviders": ["openai", "claude"],
    "providerStatus": {
      "openai": true,
      "claude": true,
      "gemini": false,
      "qianwen": false,
      "deepseek": false
    }
  }
}
```

---

### 7. 快速测试接口

- **GET** `/api/v1/ai/test/openai` - 测试 OpenAI
- **GET** `/api/v1/ai/test/claude` - 测试 Claude
- **GET** `/api/v1/ai/test/gemini` - 测试 Gemini

---

## 🤖 支持的 AI 提供商

### 已实现

| Provider | 枚举值 | 默认模型 | 状态 |
|----------|--------|----------|------|
| OpenAI | `openai` | gpt-4o-mini | ✅ 已实现 |
| Claude | `claude` | claude-3-5-sonnet | ✅ 已实现 |
| Gemini | `gemini` | gemini-pro | ✅ 已实现 |

### 待实现

| Provider | 枚举值 | 状态 |
|----------|--------|------|
| 阿里千问 | `qianwen` | 🔜 待实现 |
| DeepSeek | `deepseek` | 🔜 待实现 |
| 字节豆包 | `doubao` | 🔜 待实现 |
| 百度文心 | `ernie` | 🔜 待实现 |
| 智谱 ChatGLM | `chatglm` | 🔜 待实现 |
| 讯飞星火 | `spark` | 🔜 待实现 |

---

## ⚙️ 配置说明

### 环境变量

每个 Provider 支持以下配置项：

```bash
# {PROVIDER}_API_KEY - API密钥（必填）
OPENAI_API_KEY=sk-xxxx

# {PROVIDER}_BASE_URL - API基础URL（可选）
OPENAI_BASE_URL=https://api.openai.com/v1

# {PROVIDER}_DEFAULT_MODEL - 默认模型（可选）
OPENAI_DEFAULT_MODEL=gpt-4o-mini

# {PROVIDER}_TIMEOUT - 超时时间（毫秒，可选）
OPENAI_TIMEOUT=60000

# {PROVIDER}_MAX_RETRIES - 最大重试次数（可选）
OPENAI_MAX_RETRIES=3
```

### 支持的模型枚举

```typescript
// OpenAI 模型
AIModel.GPT_4O = 'gpt-4o'
AIModel.GPT_4O_MINI = 'gpt-4o-mini'
AIModel.GPT_4_TURBO = 'gpt-4-turbo'
AIModel.GPT_4 = 'gpt-4'
AIModel.GPT_35_TURBO = 'gpt-3.5-turbo'

// Claude 模型
AIModel.CLAUDE_35_SONNET = 'claude-3-5-sonnet-20241022'
AIModel.CLAUDE_3_OPUS = 'claude-3-opus-20240229'
AIModel.CLAUDE_3_SONNET = 'claude-3-sonnet-20240229'
AIModel.CLAUDE_3_HAIKU = 'claude-3-haiku-20240307'

// Gemini 模型
AIModel.GEMINI_PRO = 'gemini-pro'
AIModel.GEMINI_PRO_VISION = 'gemini-pro-vision'
```

---

## 💻 使用示例

### 示例 1：在代码中调用 AI 服务

```typescript
import { Injectable, Inject } from '@nestjs/common'
import { AIService } from '@/modules/ai/services/ai.service'
import { AIProvider, MessageRole } from '@/modules/ai/interfaces/ai.interface'

@Injectable()
export class MyService {
  constructor(private readonly aiService: AIService) {}

  async translateText(text: string): Promise<string> {
    const response = await this.aiService.chat({
      provider: AIProvider.OPENAI,
      model: 'gpt-4o-mini',
      messages: [
        {
          role: MessageRole.USER,
          content: `请将以下文本翻译成英文：${text}`
        }
      ],
      systemPrompt: '你是一个专业的翻译助手',
      temperature: 0.3,
    })

    if (!response.success) {
      throw new Error(response.error)
    }

    return response.content
  }
}
```

---

### 示例 2：使用简单对话方法

```typescript
async analyzeCode(code: string): Promise<string> {
  return await this.aiService.simpleChat(
    AIProvider.CLAUDE,
    `请分析以下代码的问题：\n\`\`\`\n${code}\n\`\`\``,
    '你是一个代码审查专家',
    'claude-3-5-sonnet-20241022'
  )
}
```

---

### 示例 3：使用流式响应

```typescript
async *generateStory(topic: string): AsyncGenerator<string> {
  const request = {
    provider: AIProvider.OPENAI,
    messages: [
      {
        role: MessageRole.USER,
        content: `请写一个关于${topic}的短篇故事`
      }
    ],
    systemPrompt: '你是一个创意作家',
  }

  for await (const chunk of this.aiService.chatStream(request)) {
    if (!chunk.done) {
      yield chunk.delta
    }
  }
}
```

---

### 示例 4：curl 测试

```bash
# 1. 简单对话
curl -X POST http://localhost:3000/api/v1/ai/simple \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "openai",
    "prompt": "Hello, who are you?"
  }'

# 2. 标准聊天
curl -X POST http://localhost:3000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "claude",
    "model": "claude-3-5-sonnet-20241022",
    "messages": [
      {"role": "user", "content": "解释一下量子计算"}
    ],
    "temperature": 0.7,
    "maxTokens": 1000
  }'

# 3. 流式聊天
curl -N -X POST http://localhost:3000/api/v1/ai/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "openai",
    "messages": [
      {"role": "user", "content": "写一首诗"}
    ]
  }'

# 4. 健康检查
curl http://localhost:3000/api/v1/ai/health
```

---

### 示例 5：Postman 测试

1. **创建请求**
   - Method: `POST`
   - URL: `http://localhost:3000/api/v1/ai/simple`

2. **设置 Body** (raw JSON)
   ```json
   {
     "provider": "openai",
     "prompt": "介绍一下TypeScript",
     "model": "gpt-4o-mini"
   }
   ```

3. **发送请求**，查看响应

---

## 🔧 故障排查

### 问题 1：Provider 未配置

**错误信息**：`openai API Key 未配置`

**解决方案**：在 `.env` 文件中添加对应的 API Key

```bash
OPENAI_API_KEY=your-api-key-here
```

---

### 问题 2：模型不支持

**错误信息**：`模型 gpt-5 不被 openai 支持`

**解决方案**：使用支持的模型，参考上面的"支持的模型枚举"部分

---

### 问题 3：API 调用失败

**错误信息**：`AI 调用失败: Connection timeout`

**解决方案**：
1. 检查网络连接
2. 检查 API Key 是否正确
3. 增加超时时间：`OPENAI_TIMEOUT=120000`
4. 配置代理（如果需要）

---

## 📊 最佳实践

### 1. 选择合适的模型

- **快速测试** → `gpt-4o-mini`
- **复杂任务** → `gpt-4o` 或 `claude-3-5-sonnet`
- **代码生成** → `claude-3-5-sonnet` 或 `deepseek-coder`

### 2. 优化 Token 使用

```typescript
{
  temperature: 0.3,  // 降低温度提高准确性
  maxTokens: 1000,   // 限制输出长度
  topP: 0.9          // 控制生成多样性
}
```

### 3. 错误处理

```typescript
try {
  const response = await this.aiService.chat(request)
  
  if (!response.success) {
    // 处理 AI 返回的错误
    this.logger.error(`AI 错误: ${response.error}`)
    return fallbackResponse
  }
  
  return response.content
} catch (error) {
  // 处理网络或其他异常
  this.logger.error('AI 调用异常', error)
  throw new InternalServerErrorException('AI 服务暂时不可用')
}
```

### 4. 日志记录

所有 AI 调用都会自动记录日志，包括：
- 请求参数
- 响应时间
- Token 使用量
- 错误信息

---

## 🎯 总结

✅ **AI Service 已完全实现！**

- ✅ 支持 OpenAI、Claude、Gemini
- ✅ 工厂模式，易于扩展
- ✅ 枚举驱动，类型安全
- ✅ 测试接口，无需认证
- ✅ 完善的错误处理
- ✅ 详细的 API 文档

开始使用：
1. 配置 API Key
2. 启动服务器
3. 访问 Swagger 文档
4. 开始测试！

祝你使用愉快！🚀

