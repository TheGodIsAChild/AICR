# 🎯 AI 队列回调功能测试指南

## ✅ 已实现的回调功能

豆包测试接口现在已经集成了完整的队列回调系统！

### 回调类型

1. **onStart** - 任务开始执行时触发
2. **onSuccess** - 任务成功完成时触发
3. **onError** - 任务失败时触发
4. **onComplete** - 任务最终完成时触发（无论成功或失败）

---

## 🧪 测试步骤

### 步骤 1：启动服务器

```bash
# 关闭占用端口的进程
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force

# 启动服务器
pnpm dev
```

等待看到：
```
[INFO] 🚀 服务器启动成功！
[INFO] 📖 API 文档: http://localhost:3000/api/docs
[INFO] 注册 AI 任务处理器
[INFO] AI 任务处理器注册完成
```

---

### 步骤 2：测试异步模式（观察回调）

#### 测试命令

```bash
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "你好，介绍一下你自己",
    "systemPrompt": "你是豆包AI助手",
    "waitForResult": false,
    "priority": "high"
  }'
```

#### 预期服务器日志输出

你会在服务器终端看到以下日志（按顺序）：

```
1️⃣ 任务添加
[INFO] 添加简单 AI 聊天任务到队列: doubao

2️⃣ 任务开始（onStart 回调）
[INFO] AI 任务开始: task_xxx [doubao] - "你好，介绍一下你自己..."
[INFO] 🚀 豆包任务开始: task_xxx

3️⃣ AI 处理中
[INFO] 处理简单 AI 聊天任务: doubao
[INFO] 调用 AI: provider=doubao, model=默认
[INFO] doubao Provider 已创建并初始化

4️⃣ AI 调用成功
[INFO] AI 调用成功: provider=doubao, tokens=XX, duration=XXXXms

5️⃣ 任务成功（onSuccess 回调）
[INFO] AI 任务成功: task_xxx [doubao] - 用时 XXXXms
[INFO] ✅ 豆包任务成功: task_xxx - 内容长度: XXX 字符

6️⃣ 任务完成（onComplete 回调）
[INFO] 🏁 豆包任务完成: task_xxx
```

---

### 步骤 3：测试同步模式

```bash
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "1+1等于几？",
    "waitForResult": true
  }'
```

#### 预期响应

```json
{
  "success": true,
  "message": "豆包任务处理完成",
  "mode": "sync",
  "data": {
    "taskId": "task_xxx",
    "result": {
      "provider": "doubao",
      "content": "1+1等于2",
      "timestamp": "..."
    }
  }
}
```

同时服务器日志会显示所有回调。

---

### 步骤 4：测试失败回调

#### 测试方法：使用错误的模型名称

```bash
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "测试",
    "model": "invalid-model-name",
    "waitForResult": false
  }'
```

#### 预期服务器日志

```
[INFO] AI 任务开始: task_xxx [doubao]
[INFO] 🚀 豆包任务开始: task_xxx

[ERROR] AI 任务失败: task_xxx [doubao] - 模型 invalid-model-name 不被 doubao 支持
[ERROR] ❌ 豆包任务失败: task_xxx

[INFO] 🏁 豆包任务完成: task_xxx
```

然后查询任务状态：
```bash
curl http://localhost:3000/api/v1/ai/tasks/task_xxx
```

会看到 `status: "failed"` 和错误信息。

---

## 📊 回调流程图

### 成功场景
```
用户请求
  ↓
添加到队列
  ↓
onStart 回调 🚀
  ↓
AI 处理中
  ↓
处理成功
  ↓
onSuccess 回调 ✅
  ↓
onComplete 回调 🏁
  ↓
任务结束
```

### 失败场景
```
用户请求
  ↓
添加到队列
  ↓
onStart 回调 🚀
  ↓
AI 处理中
  ↓
处理失败
  ↓
onError 回调 ❌
  ↓
onComplete 回调 🏁
  ↓
任务结束
```

---

## 🎨 在 Swagger 中测试

### 步骤 1：打开 Swagger

访问：`http://localhost:3000/api/docs`

### 步骤 2：找到接口

展开 "AI 服务" → `POST /api/v1/ai/test/doubao/queue`

### 步骤 3：测试异步模式

1. 点击 "Try it out"
2. 输入：
   ```json
   {
     "prompt": "写一首关于秋天的诗",
     "systemPrompt": "你是一个专业的诗人",
     "waitForResult": false,
     "priority": "high"
   }
   ```
3. 点击 "Execute"
4. **切换到服务器终端**，观察日志输出
5. 你会看到所有回调触发的日志（用 emoji 标记）

### 步骤 4：查询任务结果

1. 复制返回的 `taskId`
2. 使用 `GET /api/v1/ai/tasks/{taskId}` 接口查询
3. 如果 `status: "completed"`，查看 `result` 字段

---

## 💡 实际应用示例

### 示例 1：保存AI生成的内容

```typescript
const callbacks = {
  onSuccess: async (taskId: string, result: any) => {
    // 保存到数据库
    await database.aiContent.create({
      taskId,
      content: result.content,
      provider: result.provider,
      createdAt: new Date(),
    })
    
    console.log(`内容已保存: ${taskId}`)
  }
}

await aiTasksService.addSimpleChatTask(data, 'normal', callbacks)
```

### 示例 2：发送用户通知

```typescript
const callbacks = {
  onSuccess: async (taskId: string, result: any) => {
    // 通知用户任务完成
    await notificationService.send(userId, {
      title: 'AI 内容生成完成',
      message: '您请求的内容已生成',
      link: `/view/${taskId}`
    })
  },
  
  onError: async (taskId: string, error: Error) => {
    // 通知用户任务失败
    await notificationService.send(userId, {
      title: 'AI 内容生成失败',
      message: error.message,
    })
  }
}
```

### 示例 3：Webhook 回调

```typescript
const callbacks = {
  onSuccess: async (taskId: string, result: any) => {
    // 回调到用户指定的 Webhook URL
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskId,
        status: 'success',
        content: result.content,
        timestamp: new Date(),
      })
    })
  }
}
```

---

## 📈 日志说明

### Emoji 图标含义

- 🚀 **任务开始** - onStart 回调
- ✅ **任务成功** - onSuccess 回调
- ❌ **任务失败** - onError 回调
- 🏁 **任务完成** - onComplete 回调

### 日志级别

- `[INFO]` - 正常信息（开始、成功、完成）
- `[ERROR]` - 错误信息（失败）
- `[WARN]` - 警告信息（取消）

---

## ✅ 回调功能检查清单

测试以下场景确认回调正常工作：

- [ ] 异步模式：任务添加后，看到 onStart 日志
- [ ] 成功场景：任务成功时，看到 onSuccess 和 onComplete 日志
- [ ] 失败场景：任务失败时，看到 onError 和 onComplete 日志
- [ ] 同步模式：waitForResult=true 时，看到完整的回调流程
- [ ] 日志内容：包含 taskId、provider、内容长度等信息
- [ ] 错误堆栈：失败时记录完整的错误堆栈

---

## 🎯 总结

✅ **回调功能已完全实现！**

### 当前实现

1. ✅ **onStart 回调** - 记录任务开始，包含 taskId 和 provider
2. ✅ **onSuccess 回调** - 记录成功，包含内容长度和处理时间
3. ✅ **onError 回调** - 记录失败，包含错误信息和堆栈
4. ✅ **onComplete 回调** - 最终清理，记录任务完成

### 回调应用

- ✅ 自动日志记录（已实现）
- ✅ 支持自定义业务逻辑
- ✅ Webhook 集成
- ✅ 数据库保存
- ✅ 用户通知
- ✅ 实时监控

### 测试方法

1. 启动服务器
2. 调用豆包队列接口
3. 观察服务器终端日志
4. 看到所有回调按顺序触发

**开始测试吧！** 🚀

---

## 📝 快速测试命令

```bash
# 测试成功场景
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{"prompt":"你好","waitForResult":false}'

# 观察日志，应该看到：
# 🚀 豆包任务开始
# ✅ 豆包任务成功
# 🏁 豆包任务完成
```

日志会清晰地显示每个回调的触发！🎉

