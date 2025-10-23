# 豆包队列功能测试指南

## 🎯 新增功能

现在豆包AI调用已经集成到队列系统！可以选择：
- **同步调用** - 立即等待结果（适合快速测试）
- **异步调用** - 添加到队列后台处理（适合长时间任务）

## 📡 可用接口

### 1. 同步测试（原有）

**GET** `/api/v1/ai/test/doubao`

直接返回结果，适合快速测试。

```bash
curl http://localhost:3000/api/v1/ai/test/doubao
```

---

### 2. 异步队列（新增）🆕

**POST** `/api/v1/ai/test/doubao/queue`

将任务添加到队列，后台处理。

#### 模式 A：异步模式（推荐用于长任务）

```bash
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "写一首关于秋天的长诗",
    "systemPrompt": "你是一个专业的诗人",
    "waitForResult": false,
    "priority": "high"
  }'
```

**响应：**
```json
{
  "success": true,
  "message": "豆包任务已添加到队列",
  "mode": "async",
  "data": {
    "taskId": "task_xxx",
    "status": "pending",
    "estimatedTime": "10-30秒",
    "checkUrl": "/api/v1/ai/tasks/task_xxx"
  }
}
```

然后查询任务状态：
```bash
curl http://localhost:3000/api/v1/ai/tasks/task_xxx
```

#### 模式 B：同步模式（等待结果）

```bash
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "你好",
    "waitForResult": true
  }'
```

**响应：**
```json
{
  "success": true,
  "message": "豆包任务处理完成",
  "mode": "sync",
  "data": {
    "taskId": "task_xxx",
    "result": {
      "provider": "doubao",
      "content": "你好！我是豆包...",
      "timestamp": "2025-10-15T..."
    }
  }
}
```

---

### 3. 通用 AI 队列接口 🆕

**POST** `/api/v1/ai/queue`

支持所有 AI Provider 的队列调用。

```bash
curl -X POST http://localhost:3000/api/v1/ai/queue \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "doubao",
    "prompt": "介绍一下TypeScript",
    "priority": "normal",
    "waitForResult": false
  }'
```

支持的 Provider：
- `openai`
- `claude`
- `gemini`
- `doubao`

---

### 4. 查询任务状态

**GET** `/api/v1/ai/tasks/:taskId`

```bash
curl http://localhost:3000/api/v1/ai/tasks/task_xxx
```

**响应：**
```json
{
  "success": true,
  "data": {
    "id": "task_xxx",
    "type": "ai_simple_chat",
    "status": "completed",
    "createdAt": "2025-10-15T...",
    "completedAt": "2025-10-15T...",
    "result": {
      "content": "AI 的回复内容..."
    }
  }
}
```

任务状态：
- `pending` - 等待处理
- `processing` - 处理中
- `completed` - 已完成
- `failed` - 失败
- `cancelled` - 已取消

---

### 5. 等待任务完成

**GET** `/api/v1/ai/tasks/:taskId/wait?timeout=120000`

等待任务完成并返回结果（最多等待120秒）。

```bash
curl http://localhost:3000/api/v1/ai/tasks/task_xxx/wait?timeout=60000
```

---

## 🧪 完整测试流程

### 测试 1：异步队列模式

```bash
# 步骤 1：添加任务到队列
RESPONSE=$(curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "写一首关于秋天的诗",
    "systemPrompt": "你是一个专业的诗人",
    "waitForResult": false,
    "priority": "high"
  }')

echo $RESPONSE

# 步骤 2：提取任务ID（手动复制）
# 假设返回的 taskId 是 "task_123456"

# 步骤 3：查询任务状态
curl http://localhost:3000/api/v1/ai/tasks/task_123456

# 步骤 4：如果status是pending/processing，等待几秒后再查询
# 如果status是completed，查看result字段获取AI回复
```

---

### 测试 2：同步队列模式

```bash
# 一次请求，等待结果
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "你好，介绍一下你自己",
    "waitForResult": true
  }'
```

---

### 测试 3：使用 Postman

#### 异步模式：

1. **POST** `http://localhost:3000/api/v1/ai/test/doubao/queue`
2. Body (JSON):
   ```json
   {
     "prompt": "写一个故事",
     "waitForResult": false
   }
   ```
3. 复制响应中的 `taskId`
4. **GET** `http://localhost:3000/api/v1/ai/tasks/{taskId}`
5. 查看任务结果

#### 同步模式：

1. **POST** `http://localhost:3000/api/v1/ai/test/doubao/queue`
2. Body (JSON):
   ```json
   {
     "prompt": "你好",
     "waitForResult": true
   }
   ```
3. 直接获得结果

---

## 🎨 使用场景

### 场景 1：快速测试（同步）

用于测试配置是否正确：

```bash
curl http://localhost:3000/api/v1/ai/test/doubao
```

### 场景 2：长文本生成（异步队列）

用于生成长篇内容，不阻塞请求：

```bash
curl -X POST http://localhost:3000/api/v1/ai/queue \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "doubao",
    "prompt": "写一篇3000字的科技文章",
    "waitForResult": false,
    "priority": "normal"
  }'
```

### 场景 3：批量处理（队列）

在代码中批量添加任务：

```typescript
// 批量添加多个AI任务
const tasks = []

for (const prompt of prompts) {
  const task = await aiTasksService.addSimpleChatTask({
    provider: AIProvider.DOUBAO,
    prompt,
  }, 'normal')
  
  tasks.push(task)
}

// 后台异步处理，不阻塞主流程
console.log(`已添加 ${tasks.length} 个AI任务到队列`)
```

---

## ⚡ 优势

### 为什么使用队列？

1. **非阻塞** - 不需要等待AI响应，立即返回
2. **高并发** - 队列自动管理并发数
3. **可追踪** - 可以查询任务状态和进度
4. **容错性** - 自动重试失败的任务
5. **优先级** - 紧急任务优先处理
6. **监控** - 完整的日志和统计

### 队列 vs 直接调用

| 特性 | 队列模式 | 直接调用 |
|------|----------|----------|
| 响应速度 | 立即返回taskId | 等待AI响应 |
| 适用场景 | 长时间任务 | 快速测试 |
| 并发控制 | ✅ 自动管理 | ❌ 需手动处理 |
| 可追踪 | ✅ 任务状态查询 | ❌ 无法追踪 |
| 容错性 | ✅ 自动重试 | ❌ 失败即结束 |
| 优先级 | ✅ 支持 | ❌ 不支持 |

---

## 📊 监控队列

查看队列状态：

```bash
# 队列状态
curl http://localhost:3000/api/v1/queue/status

# 队列统计
curl http://localhost:3000/api/v1/queue/stats

# 队列中的任务
curl http://localhost:3000/api/v1/queue/tasks
```

---

## 🎯 完整示例

### Postman 测试步骤

1. **打开 Swagger**：`http://localhost:3000/api/docs`

2. **找到接口**：`AI 服务` → `POST /ai/test/doubao/queue`

3. **点击 Try it out**

4. **输入参数**：
   ```json
   {
     "prompt": "写一首关于春天的诗",
     "systemPrompt": "你是一个专业的诗人",
     "waitForResult": false,
     "priority": "high"
   }
   ```

5. **点击 Execute**

6. **复制返回的 taskId**

7. **查询任务**：`GET /ai/tasks/{taskId}`

8. **查看结果**

---

## ✅ 测试清单

- [ ] 同步测试接口正常（`GET /ai/test/doubao`）
- [ ] 异步队列添加成功（`POST /ai/test/doubao/queue`）
- [ ] 任务状态查询正常（`GET /ai/tasks/:id`）
- [ ] 同步等待模式正常（`waitForResult: true`）
- [ ] 优先级功能正常
- [ ] 队列统计正常
- [ ] 错误处理正常

---

## 🎉 总结

✅ **豆包队列功能已完成！**

现在可以：
1. 同步调用豆包（快速测试）
2. 异步队列调用（长时间任务）
3. 查询任务状态
4. 设置任务优先级
5. 监控队列状态

**开始测试吧！** 🚀

