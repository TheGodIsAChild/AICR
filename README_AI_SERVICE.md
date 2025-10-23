# 🤖 AI Service 快速开始

## ✅ 已完成的功能

### 核心架构
- ✅ **工厂模式** - AI Provider 工厂，统一管理所有 AI 实例
- ✅ **策略模式** - 每个 AI Provider 实现统一接口
- ✅ **枚举驱动** - 通过枚举值选择 Provider 和模型
- ✅ **类型安全** - 完整的 TypeScript 类型定义

### 支持的 AI
- ✅ **OpenAI** (GPT-4o, GPT-4o-mini, GPT-4, GPT-3.5)
- ✅ **Claude** (Claude-3.5-Sonnet, Claude-3-Opus, Claude-3-Sonnet, Claude-3-Haiku)
- ✅ **Gemini** (Gemini-Pro, Gemini-Pro-Vision)

### API 接口
- ✅ 标准聊天接口 (`/api/v1/ai/chat`)
- ✅ 流式聊天接口 (`/api/v1/ai/chat/stream`)
- ✅ 简单对话接口 (`/api/v1/ai/simple`)
- ✅ Provider 列表 (`/api/v1/ai/providers`)
- ✅ 健康检查 (`/api/v1/ai/health`)
- ✅ 快速测试接口 (`/api/v1/ai/test/{provider}`)

### 特性
- ✅ **无需认证** - 所有测试接口都是公开的
- ✅ **多模态支持** - 文本、图片输入
- ✅ **流式响应** - SSE (Server-Sent Events)
- ✅ **错误处理** - 完善的错误处理和日志
- ✅ **Token 统计** - 自动记录 Token 使用量
- ✅ **性能监控** - 记录响应时间

---

## 🚀 快速使用

### 1. 配置 API Key

编辑 `.env` 文件：

```bash
# 至少配置一个 AI Provider
OPENAI_API_KEY=sk-your-openai-key-here
```

### 2. 启动服务

```bash
pnpm dev
```

### 3. 测试 AI 服务

```bash
# 快速测试 OpenAI
curl http://localhost:3000/api/v1/ai/test/openai

# 简单对话
curl -X POST http://localhost:3000/api/v1/ai/simple \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "openai",
    "prompt": "Hello!"
  }'
```

### 4. Swagger 文档

访问：`http://localhost:3000/api/docs`

在 "AI 服务" 标签下查看所有接口。

---

## 📚 使用示例

### 示例 1：简单对话

```typescript
// 使用枚举选择 Provider
import { AIProvider } from '@/modules/ai/interfaces/ai.interface'

const response = await aiService.simpleChat(
  AIProvider.OPENAI,
  '介绍一下TypeScript',
  '你是一个编程助手'
)

console.log(response) // AI 的回复内容
```

### 示例 2：标准聊天

```typescript
import { AIProvider, MessageRole } from '@/modules/ai/interfaces/ai.interface'

const response = await aiService.chat({
  provider: AIProvider.CLAUDE,
  model: 'claude-3-5-sonnet-20241022',
  messages: [
    {
      role: MessageRole.SYSTEM,
      content: '你是一个代码专家'
    },
    {
      role: MessageRole.USER,
      content: '如何优化这段代码？'
    }
  ],
  temperature: 0.7,
  maxTokens: 2000
})

console.log(response.content)
console.log(`用了 ${response.usage.totalTokens} tokens`)
```

### 示例 3：流式响应

```typescript
for await (const chunk of aiService.chatStream(request)) {
  process.stdout.write(chunk.delta)
  
  if (chunk.done) {
    console.log('\n完成！')
  }
}
```

---

## 🎯 API 快速参考

### POST `/api/v1/ai/simple` - 简单对话

```json
{
  "provider": "openai",
  "prompt": "你好",
  "systemPrompt": "你是助手",
  "model": "gpt-4o-mini"
}
```

### POST `/api/v1/ai/chat` - 标准聊天

```json
{
  "provider": "claude",
  "model": "claude-3-5-sonnet-20241022",
  "messages": [
    {"role": "user", "content": "Hello"}
  ],
  "temperature": 0.7,
  "maxTokens": 1000
}
```

### GET `/api/v1/ai/health` - 健康检查

返回所有 Provider 的状态。

### GET `/api/v1/ai/test/openai` - 快速测试

一键测试 OpenAI 配置是否正确。

---

## ⚙️ 环境变量配置

```bash
# OpenAI（必填其中一个）
OPENAI_API_KEY=sk-xxxx
OPENAI_DEFAULT_MODEL=gpt-4o-mini

# Claude
CLAUDE_API_KEY=sk-ant-xxxx
CLAUDE_DEFAULT_MODEL=claude-3-5-sonnet-20241022

# Gemini
GEMINI_API_KEY=xxxx
GEMINI_DEFAULT_MODEL=gemini-pro
```

---

## 📖 详细文档

完整文档请查看：
- **详细指南**：`docs/AI_SERVICE_GUIDE.md`
- **API 文档**：`http://localhost:3000/api/docs`
- **接口定义**：`src/modules/ai/interfaces/ai.interface.ts`

---

## 🎉 特点

1. **开箱即用** - 配置API Key即可使用
2. **枚举驱动** - 通过枚举选择Provider，类型安全
3. **工厂模式** - 自动管理Provider实例
4. **无需认证** - 测试接口公开访问
5. **易于扩展** - 添加新Provider只需实现接口
6. **完善日志** - 自动记录所有调用

---

## ✨ 下一步

- 访问 Swagger 文档试用接口
- 查看详细指南了解更多功能
- 配置多个 AI Provider 进行对比测试
- 在你的业务代码中集成 AI 服务

祝你使用愉快！🚀

