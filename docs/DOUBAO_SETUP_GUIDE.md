# 豆包大模型接入指南

## 📋 概述

豆包是字节跳动推出的大语言模型，通过火山引擎的 Ark API 提供服务。本项目已完整集成豆包支持。

## ✅ 已实现功能

- ✅ 标准聊天接口
- ✅ 流式聊天（SSE）
- ✅ 多种模型支持
- ✅ 健康检查
- ✅ 快速测试接口

## 🔑 获取 API Key

### 步骤 1：注册火山引擎账号

1. 访问 [火山引擎控制台](https://console.volcengine.com/)
2. 注册并登录账号
3. 完成实名认证

### 步骤 2：开通豆包服务

1. 在控制台搜索 "豆包" 或 "Ark"
2. 进入 **火山方舟（Ark）** 服务
3. 开通服务（可能需要申请）

### 步骤 3：创建 API Key

1. 在火山方舟控制台，进入 **API 管理**
2. 点击 **创建 API Key**
3. 复制生成的 API Key（格式类似：`xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`）

### 步骤 4：获取接入点 ID（Endpoint ID）

豆包使用接入点（Endpoint）来指定模型：

1. 在控制台进入 **推理接入点** 或 **模型推理**
2. 创建或查看已有的接入点
3. 记录接入点 ID（这就是你的 "模型名称"）

## ⚙️ 配置

### 1. 编辑 `.env` 文件

```bash
# 字节豆包配置
DOUBAO_API_KEY=your-api-key-here
DOUBAO_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
DOUBAO_DEFAULT_MODEL=your-endpoint-id-here
DOUBAO_TIMEOUT=60000
DOUBAO_MAX_RETRIES=3
```

### 2. 配置说明

| 配置项 | 说明 | 示例 |
|--------|------|------|
| `DOUBAO_API_KEY` | API 密钥（必填） | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |
| `DOUBAO_BASE_URL` | API 基础URL | `https://ark.cn-beijing.volces.com/api/v3` |
| `DOUBAO_DEFAULT_MODEL` | 默认模型（接入点ID） | `ep-20241015-xxxxx` |
| `DOUBAO_TIMEOUT` | 超时时间（毫秒） | `60000` |
| `DOUBAO_MAX_RETRIES` | 最大重试次数 | `3` |

### 3. 支持的模型

豆包提供多个模型系列：

| 模型系列 | 上下文长度 | 说明 |
|----------|-----------|------|
| `doubao-pro-4k` | 4K | 专业版，4K上下文 |
| `doubao-pro-32k` | 32K | 专业版，32K上下文 |
| `doubao-pro-128k` | 128K | 专业版，128K上下文 |
| `doubao-lite-4k` | 4K | 轻量版，4K上下文 |
| `doubao-lite-32k` | 32K | 轻量版，32K上下文 |
| `doubao-lite-128k` | 128K | 轻量版，128K上下文 |

**注意**：实际使用时，需要使用你创建的接入点 ID，而不是模型名称。

## 🚀 快速测试

### 方法 1：浏览器访问

```
http://localhost:3000/api/v1/ai/test/doubao
```

### 方法 2：curl 命令

```bash
curl http://localhost:3000/api/v1/ai/test/doubao
```

### 方法 3：简单对话

```bash
curl -X POST http://localhost:3000/api/v1/ai/simple \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "doubao",
    "prompt": "你好，请介绍一下你自己",
    "model": "your-endpoint-id"
  }'
```

### 方法 4：标准聊天

```bash
curl -X POST http://localhost:3000/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "doubao",
    "model": "your-endpoint-id",
    "messages": [
      {
        "role": "system",
        "content": "你是一个专业的AI助手"
      },
      {
        "role": "user",
        "content": "介绍一下TypeScript的优势"
      }
    ],
    "temperature": 0.7,
    "maxTokens": 2000
  }'
```

### 方法 5：流式聊天

```bash
curl -N -X POST http://localhost:3000/api/v1/ai/chat/stream \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "doubao",
    "model": "your-endpoint-id",
    "messages": [
      {"role": "user", "content": "写一首关于秋天的诗"}
    ]
  }'
```

## 💻 代码示例

### 示例 1：在代码中使用豆包

```typescript
import { Injectable } from '@nestjs/common'
import { AIService } from '@/modules/ai/services/ai.service'
import { AIProvider, MessageRole } from '@/modules/ai/interfaces/ai.interface'

@Injectable()
export class MyService {
  constructor(private readonly aiService: AIService) {}

  async askDoubao(question: string): Promise<string> {
    // 简单调用
    return await this.aiService.simpleChat(
      AIProvider.DOUBAO,
      question,
      '你是一个专业的AI助手'
    )
  }

  async chatWithDoubao(messages: any[]): Promise<string> {
    // 标准调用
    const response = await this.aiService.chat({
      provider: AIProvider.DOUBAO,
      model: 'your-endpoint-id', // 可选，使用默认模型
      messages,
      temperature: 0.7,
      maxTokens: 2000,
    })

    if (!response.success) {
      throw new Error(response.error)
    }

    return response.content
  }
}
```

### 示例 2：流式响应

```typescript
async *streamDoubao(prompt: string): AsyncGenerator<string> {
  const request = {
    provider: AIProvider.DOUBAO,
    messages: [
      { role: MessageRole.USER, content: prompt }
    ],
  }

  for await (const chunk of this.aiService.chatStream(request)) {
    if (!chunk.done) {
      yield chunk.delta
    }
  }
}
```

### 示例 3：在 Controller 中使用

```typescript
@Controller('chat')
export class ChatController {
  constructor(private readonly aiService: AIService) {}

  @Post('doubao')
  async chatWithDoubao(@Body() body: { message: string }) {
    try {
      const response = await this.aiService.simpleChat(
        AIProvider.DOUBAO,
        body.message
      )

      return {
        success: true,
        data: { response }
      }
    } catch (error) {
      return {
        success: false,
        error: error.message
      }
    }
  }
}
```

## 🔧 常见问题

### Q1: 如何获取接入点 ID？

**A**: 在火山引擎控制台 → 火山方舟 → 推理接入点，查看或创建接入点，接入点 ID 格式通常为 `ep-xxxxxxxx`。

### Q2: 可以使用模型名称吗？

**A**: 豆包使用接入点 ID 而不是模型名称。每个接入点对应一个具体的模型配置。

### Q3: 如何切换不同的模型？

**A**: 创建不同的接入点，然后在请求中指定对应的接入点 ID：

```typescript
const response = await aiService.chat({
  provider: AIProvider.DOUBAO,
  model: 'ep-20241015-xxxxx', // 指定接入点ID
  messages: [...]
})
```

### Q4: 支持哪些区域？

**A**: 豆包支持多个区域，常用的有：
- 华北（北京）：`https://ark.cn-beijing.volces.com/api/v3`
- 其他区域请查看火山引擎文档

### Q5: API Key 格式错误？

**A**: 确保：
1. API Key 格式正确（UUID 格式）
2. API Key 已启用
3. 账户余额充足
4. 接入点 ID 正确

### Q6: 如何查看 Token 使用量？

**A**: 响应中包含 Token 统计：

```typescript
const response = await aiService.chat(request)

console.log(`Prompt Tokens: ${response.usage.promptTokens}`)
console.log(`Completion Tokens: ${response.usage.completionTokens}`)
console.log(`Total Tokens: ${response.usage.totalTokens}`)
```

### Q7: 支持图片输入吗？

**A**: 当前实现支持文本输入。如需图片功能，需要使用支持多模态的接入点。

## 📊 性能建议

### 1. 选择合适的模型

- **快速响应** → `doubao-lite-4k`
- **复杂任务** → `doubao-pro-32k`
- **长文本** → `doubao-pro-128k`

### 2. 优化参数

```typescript
{
  temperature: 0.7,  // 0.0-1.0，越低越确定
  maxTokens: 2000,   // 限制输出长度
  topP: 0.9          // 控制多样性
}
```

### 3. 使用流式响应

对于长文本生成，使用流式响应提升用户体验：

```typescript
for await (const chunk of aiService.chatStream(request)) {
  process.stdout.write(chunk.delta)
}
```

## 🔐 安全建议

1. **保护 API Key**
   - 不要将 API Key 提交到代码仓库
   - 使用环境变量管理
   - 定期轮换 API Key

2. **限制访问**
   - 在火山引擎控制台设置 IP 白名单
   - 设置每日调用限额
   - 监控异常调用

3. **成本控制**
   - 设置 `maxTokens` 限制输出
   - 使用轻量版模型降低成本
   - 监控 Token 使用量

## 📚 相关资源

- [火山引擎控制台](https://console.volcengine.com/)
- [豆包官方文档](https://www.volcengine.com/docs/82379)
- [API 文档](https://www.volcengine.com/docs/82379/1099475)
- [定价说明](https://www.volcengine.com/docs/82379/1099522)

## ✅ 验证清单

- [ ] 已注册火山引擎账号
- [ ] 已开通豆包服务
- [ ] 已创建 API Key
- [ ] 已创建接入点
- [ ] 已配置 `.env` 文件
- [ ] 测试接口返回成功
- [ ] 可以正常对话

## 🎉 完成！

豆包大模型已成功接入！现在你可以：

1. 访问 `http://localhost:3000/api/v1/ai/test/doubao` 测试
2. 在 Swagger 文档中试用：`http://localhost:3000/api/docs`
3. 在代码中使用 `AIProvider.DOUBAO` 调用豆包

祝你使用愉快！🚀

