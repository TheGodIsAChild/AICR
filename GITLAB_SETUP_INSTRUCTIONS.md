# GitLab 代码审查功能安装说明

## 前置要求

- Node.js >= 18.12
- pnpm >= 10.17.0

## 安装步骤

### 1. 安装依赖

由于添加了新的依赖包 `axios`，需要重新安装：

```bash
pnpm install
```

如果你的 Node.js 版本低于 18.12，请先升级 Node.js：

**Windows:**
```bash
# 使用 nvm-windows
nvm install 18.12
nvm use 18.12
```

**macOS/Linux:**
```bash
# 使用 nvm
nvm install 18.12
nvm use 18.12
```

### 2. 配置环境变量

编辑 `.env` 文件，添加以下配置：

```bash
# GitLab 集成配置
GITLAB_URL=https://gitlab.com
GITLAB_TOKEN=your-gitlab-personal-access-token
GITLAB_WEBHOOK_TOKEN=your-webhook-secret-token
GITLAB_AUTO_REVIEW_ENABLED=true
GITLAB_AI_PROVIDER=deepseek

# 确保已配置至少一个 AI 提供商
DEEPSEEK_API_KEY=your-deepseek-api-key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_DEFAULT_MODEL=deepseek-chat
```

### 3. 获取 GitLab Personal Access Token

1. 登录 GitLab
2. 进入 **Settings** > **Access Tokens**
3. 创建新的 Personal Access Token，需要以下权限：
   - ✅ `api` - 完整的 API 访问权限
   - ✅ `read_api` - 读取 API 权限
   - ✅ `read_repository` - 读取仓库权限
4. 复制生成的 Token 并设置到 `GITLAB_TOKEN` 环境变量

### 4. 启动服务

```bash
# 开发模式
pnpm dev

# 生产模式
pnpm build
pnpm start
```

### 5. 配置 GitLab Webhook

#### 选项 A: 使用公网域名（生产环境）

如果你的服务已部署到公网：

1. 进入 GitLab 项目
2. 进入 **Settings** > **Webhooks**
3. 添加新的 Webhook：
   - **URL**: `https://your-domain.com/gitlab/webhook`
   - **Secret Token**: 与 `GITLAB_WEBHOOK_TOKEN` 相同
   - **Trigger**: 勾选 `Merge request events`
   - **SSL verification**: 启用
4. 点击 **Add webhook**

#### 选项 B: 使用 ngrok（开发/测试环境）

如果在本地开发测试：

1. 安装 ngrok:
   ```bash
   npm install -g ngrok
   ```

2. 启动 ngrok:
   ```bash
   ngrok http 3000
   ```

3. 复制生成的 URL（例如：`https://abc123.ngrok.io`）

4. 在 GitLab 配置 Webhook：
   - **URL**: `https://abc123.ngrok.io/gitlab/webhook`
   - **Secret Token**: 与 `GITLAB_WEBHOOK_TOKEN` 相同
   - **Trigger**: 勾选 `Merge request events`
   - **SSL verification**: 可以禁用（测试环境）

### 6. 测试功能

#### 方法 1: 在 GitLab 中测试

1. 在 Webhook 列表中找到刚创建的 Webhook
2. 点击 **Test** > **Merge request events**
3. 检查服务器日志，确认收到了 Webhook 请求

#### 方法 2: 创建真实 MR

1. 在项目中创建新分支
2. 修改一些代码文件（建议修改 `.ts` 或 `.js` 文件）
3. 提交并推送
4. 创建 Merge Request
5. 观察系统日志和 GitLab MR 评论

#### 方法 3: 使用 cURL 手动测试

```bash
curl -X POST http://localhost:3000/gitlab/webhook/review \
  -H "Content-Type: application/json" \
  -H "x-gitlab-token: your-webhook-secret-token" \
  -d '{
    "projectId": 你的项目ID,
    "mrIid": MR的IID
  }'
```

### 7. 验证安装

检查日志输出：

```
[INFO] GitLab Webhook 控制器初始化: url=https://gitlab.com, autoReview=true, aiProvider=deepseek
```

如果看到此日志，说明模块已成功加载。

## 新增文件列表

本次添加的 GitLab 集成功能包含以下文件：

### 源代码文件

```
src/modules/gitlab/
├── constants/
│   └── gitlab.constants.ts          # 常量定义和提示词模板
├── controllers/
│   └── gitlab-webhook.controller.ts # Webhook 控制器
├── guards/
│   └── webhook-auth.guard.ts        # Webhook 认证守卫
├── interfaces/
│   └── gitlab.interface.ts          # TypeScript 接口定义
├── services/
│   ├── gitlab-api.service.ts        # GitLab API 服务
│   └── code-review.service.ts       # 代码审查服务
└── gitlab.module.ts                 # GitLab 模块定义
```

### 文档文件

```
docs/
└── GITLAB_CODE_REVIEW_GUIDE.md      # 完整集成指南

test-gitlab-webhook.md               # 测试指南
README_GITLAB_INTEGRATION.md         # 功能概述
GITLAB_SETUP_INSTRUCTIONS.md         # 本文件

examples/
└── gitlab-webhook-example.http      # API 测试示例
```

### 配置文件

```
env.example                          # 更新了 GitLab 相关配置
package.json                         # 添加了 axios 依赖
```

### 模块注册

```
src/modules/app/app.module.ts        # 已注册 GitLabModule
```

## 依赖说明

新增依赖：
- `axios@^1.7.9` - 用于 GitLab API 调用

现有依赖（已包含）：
- `@nestjs/common` - NestJS 核心
- `reflect-metadata` - 装饰器支持

## 配置检查清单

安装完成后，请确认以下配置项：

- [ ] Node.js 版本 >= 18.12
- [ ] 已运行 `pnpm install`
- [ ] `.env` 文件已配置 `GITLAB_TOKEN`
- [ ] `.env` 文件已配置 `GITLAB_WEBHOOK_TOKEN`
- [ ] `.env` 文件已配置至少一个 AI 提供商
- [ ] 服务可以正常启动
- [ ] GitLab Webhook 已配置
- [ ] Webhook 测试成功

## 常见问题

### Q: pnpm install 失败？

**A**: 检查 Node.js 版本：
```bash
node --version  # 应该 >= v18.12.0
```

如果版本不符，请先升级 Node.js。

### Q: 服务启动失败？

**A**: 检查环境变量是否正确配置，特别是：
- `GITLAB_TOKEN`
- `GITLAB_WEBHOOK_TOKEN`
- AI 提供商配置（如 `DEEPSEEK_API_KEY`）

### Q: Webhook 认证失败？

**A**: 确认以下几点：
1. `GITLAB_WEBHOOK_TOKEN` 环境变量已设置
2. GitLab Webhook 的 Secret Token 与环境变量一致
3. 请求 Header 包含 `x-gitlab-token`

### Q: 代码审查失败？

**A**: 可能的原因：
1. GitLab Token 权限不足
2. 项目 ID 或 MR IID 不正确
3. AI 服务配置错误
4. 网络连接问题

查看详细日志：
```bash
# 启用调试日志
LOG_LEVEL=debug pnpm dev
```

### Q: 评论没有发送到 GitLab？

**A**: 检查：
1. GitLab Token 是否有 `api` 权限
2. MR 是否处于 `opened` 状态
3. 代码文件是否被支持（参考支持的文件类型列表）
4. 查看日志中是否有错误信息

## 下一步

1. ✅ 阅读完整文档：[GitLab 代码审查集成指南](./docs/GITLAB_CODE_REVIEW_GUIDE.md)
2. ✅ 测试功能：参考 [测试指南](./test-gitlab-webhook.md)
3. ✅ 自定义审查规则
4. ✅ 配置通知和报告
5. ✅ 集成到 CI/CD 流程

## 技术支持

如有问题，请：
1. 查看日志文件
2. 参考文档中的故障排查章节
3. 提交 Issue 或联系开发团队

---

祝你使用愉快！🎉

