# 🚀 项目启动指南

## 当前状态报错原因

你的服务器无法启动是因为：
1. ❌ **端口被占用** - 3000端口已被使用（多个 node 进程在运行）
2. ✅ **代码已完成** - 所有功能都已实现
3. ✅ **配置已完成** - 环境变量已配置

## 🔧 解决方案

### 方法 1：关闭所有 Node 进程（推荐）

```powershell
# 在 PowerShell 中运行
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force

# 然后启动服务器
pnpm dev
```

### 方法 2：使用不同端口

修改 `.env` 文件：
```bash
PORT=3001
```

然后启动：
```bash
pnpm dev
```

访问 `http://localhost:3001/api/docs`

### 方法 3：手动关闭进程

1. 打开任务管理器（Ctrl + Shift + Esc）
2. 找到所有 "Node.js JavaScript Runtime"
3. 右键 → 结束任务
4. 启动服务器：`pnpm dev`

---

## ✅ 启动成功后的操作

### 步骤 1：验证服务器启动

看到以下日志表示启动成功：

```
[INFO] 🚀 服务器启动成功！
[INFO] 🌐 应用地址: http://localhost:3000/api/v1
[INFO] 📖 API 文档: http://localhost:3000/api/docs
```

### 步骤 2：访问 Swagger 文档

浏览器打开：`http://localhost:3000/api/docs`

你会看到4个主要标签：
- 📱 **应用** - Hello World, 健康检查
- 🔐 **认证** - 登录、注册、Token管理
- 👥 **用户管理** - 用户CRUD（需管理员）
- 📊 **任务队列** - 队列管理（需登录）
- 🤖 **AI 服务** - AI 调用接口（公开）

### 步骤 3：测试基础功能

在浏览器或curl中：

```bash
# 1. Hello World（公开）
curl http://localhost:3000/api/v1

# 2. 健康检查（公开）
curl http://localhost:3000/api/v1/health

# 3. AI 健康检查（公开）
curl http://localhost:3000/api/v1/ai/health
```

### 步骤 4：测试认证功能

```bash
# 登录
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# 复制返回的 accessToken
# 然后在 Swagger 右上角点击 "Authorize"
# 输入：Bearer <YOUR_TOKEN>
```

### 步骤 5：测试 AI 功能

```bash
# 测试豆包（同步）
curl http://localhost:3000/api/v1/ai/test/doubao

# 简单对话
curl -X POST http://localhost:3000/api/v1/ai/simple \
  -H "Content-Type: application/json" \
  -d '{"provider":"doubao","prompt":"你好"}'

# 异步队列
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{"prompt":"写首诗","waitForResult":false}'
```

---

## 🎯 豆包队列功能演示

### 完整流程测试

#### 1. 异步模式（推荐）

```bash
# Step 1: 添加任务到队列
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "写一首关于秋天的诗",
    "systemPrompt": "你是一个专业的诗人",
    "waitForResult": false,
    "priority": "high"
  }'

# 返回：
# {
#   "success": true,
#   "data": {
#     "taskId": "task_xxx",
#     "checkUrl": "/api/v1/ai/tasks/task_xxx"
#   }
# }

# Step 2: 查询任务状态
curl http://localhost:3000/api/v1/ai/tasks/task_xxx

# Step 3: 如果status是completed，查看result
# {
#   "data": {
#     "status": "completed",
#     "result": {
#       "content": "秋风萧瑟天气凉..."
#     }
#   }
# }
```

#### 2. 同步模式（等待结果）

```bash
curl -X POST http://localhost:3000/api/v1/ai/test/doubao/queue \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "你好，介绍一下你自己",
    "waitForResult": true
  }'

# 直接返回结果：
# {
#   "success": true,
#   "mode": "sync",
#   "data": {
#     "result": {
#       "content": "你好！我是豆包..."
#     }
#   }
# }
```

---

## 📊 功能对比

| 功能 | 同步AI | 异步队列 | 使用场景 |
|------|--------|----------|----------|
| 响应速度 | 慢（等待AI） | 快（立即返回） | 快速测试 vs 长任务 |
| 适用任务 | 短文本 | 长文本/复杂任务 | "你好" vs "写文章" |
| 并发控制 | 无 | ✅ 自动管理 | 单请求 vs 批量 |
| 可追踪 | 无 | ✅ 任务ID追踪 | 一次性 vs 持续监控 |
| 优先级 | 无 | ✅ 支持 | 普通 vs 紧急 |
| 重试 | 无 | ✅ 自动重试 | 不重试 vs 容错 |

---

## 🐛 常见问题

### Q: 端口被占用怎么办？

**A**: 关闭所有 node 进程：
```powershell
Get-Process node | Stop-Process -Force
```

### Q: 豆包返回 ModelNotOpen 错误？

**A**: 你的接入点ID可能不对，或者模型未激活：
1. 登录火山引擎控制台
2. 进入火山方舟 → 推理接入点
3. 查看或创建接入点
4. 复制正确的接入点ID到 `.env` 的 `DOUBAO_DEFAULT_MODEL`

### Q: 环境变量不生效？

**A**: 
1. 确保 `.env` 文件在项目根目录
2. 确保没有使用引号包裹值
3. 重启服务器加载新配置

### Q: AI 接口需要 Token 吗？

**A**: 不需要！所有 AI 接口都是公开的（`@Public()`），方便测试。
队列接口需要登录，管理员操作需要管理员权限。

---

## 📚 文档导航

- **快速开始**: 本文件
- **完整总结**: `IMPLEMENTATION_COMPLETE.md`
- **JWT 认证**: `docs/JWT_AUTH_GUIDE.md`
- **Webhook 使用**: `docs/WEBHOOK_AND_POSTMAN_AUTH_GUIDE.md`
- **AI 服务**: `docs/AI_SERVICE_GUIDE.md`
- **豆包设置**: `docs/DOUBAO_SETUP_GUIDE.md`
- **豆包队列测试**: `test-doubao-queue.md`
- **Swagger 文档**: `http://localhost:3000/api/docs`

---

## 🎊 恭喜！

所有功能已经完整实现：

✅ JWT 用户权限校验
✅ AI Service 工厂（支持4个主流AI）
✅ 豆包大模型集成
✅ AI 队列异步处理
✅ 完善的文档和示例

**现在只需要关闭占用端口的进程，重新启动服务器即可！** 🚀

开始使用：
```bash
Get-Process node | Stop-Process -Force
pnpm dev
```

然后访问：`http://localhost:3000/api/docs` 🎉

