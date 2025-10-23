# GitLab Webhook 测试指南

本文档提供 GitLab 代码审查 Webhook 的测试方法和示例。

## 准备工作

### 1. 配置环境变量

确保 `.env` 文件包含以下配置：

```bash
# GitLab 集成配置
GITLAB_URL=https://gitlab.com
GITLAB_TOKEN=glpat-xxxxxxxxxxxxxxxxxxxx
GITLAB_WEBHOOK_TOKEN=my-secret-webhook-token-2024
GITLAB_AUTO_REVIEW_ENABLED=true
GITLAB_AI_PROVIDER=deepseek

# DeepSeek AI 配置（示例）
DEEPSEEK_API_KEY=your-deepseek-api-key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_DEFAULT_MODEL=deepseek-chat
```

### 2. 启动服务

```bash
pnpm install
pnpm dev
```

服务默认运行在 `http://localhost:3000`

## 测试方法

### 方法 1: 使用 cURL 手动测试

#### 测试 1: 模拟 MR Open 事件

```bash
curl -X POST http://localhost:3000/gitlab/webhook \
  -H "Content-Type: application/json" \
  -H "x-gitlab-event: Merge Request Hook" \
  -H "x-gitlab-token: my-secret-webhook-token-2024" \
  -d '{
    "object_kind": "merge_request",
    "event_type": "merge_request",
    "user": {
      "id": 1,
      "username": "testuser",
      "name": "Test User",
      "avatar_url": "https://example.com/avatar.png"
    },
    "project": {
      "id": 123,
      "name": "test-project",
      "path": "test-project",
      "path_with_namespace": "group/test-project",
      "web_url": "https://gitlab.com/group/test-project",
      "default_branch": "main"
    },
    "object_attributes": {
      "id": 1000,
      "iid": 1,
      "target_branch": "main",
      "source_branch": "feature/new-feature",
      "source_project_id": 123,
      "author_id": 1,
      "title": "Add new feature",
      "created_at": "2024-01-01T12:00:00Z",
      "updated_at": "2024-01-01T12:00:00Z",
      "state": "opened",
      "merge_status": "can_be_merged",
      "target_project_id": 123,
      "description": "This is a test MR",
      "action": "open",
      "last_commit": {
        "id": "abc123",
        "message": "Add new feature",
        "timestamp": "2024-01-01T12:00:00Z",
        "author": {
          "name": "Test User",
          "email": "test@example.com"
        }
      }
    }
  }'
```

#### 测试 2: 手动触发代码审查

```bash
curl -X POST http://localhost:3000/gitlab/webhook/review \
  -H "Content-Type: application/json" \
  -H "x-gitlab-token: my-secret-webhook-token-2024" \
  -d '{
    "projectId": 123,
    "mrIid": 1
  }'
```

#### 测试 3: 使用自定义配置

```bash
curl -X POST http://localhost:3000/gitlab/webhook/review \
  -H "Content-Type: application/json" \
  -H "x-gitlab-token: my-secret-webhook-token-2024" \
  -d '{
    "projectId": 123,
    "mrIid": 1,
    "gitlabUrl": "https://gitlab.example.com",
    "gitlabToken": "glpat-custom-token",
    "aiProvider": "openai"
  }'
```

### 方法 2: 使用 Postman

#### 步骤 1: 创建新请求

1. 打开 Postman
2. 创建新的 POST 请求
3. URL: `http://localhost:3000/gitlab/webhook`

#### 步骤 2: 设置 Headers

```
Content-Type: application/json
x-gitlab-event: Merge Request Hook
x-gitlab-token: my-secret-webhook-token-2024
```

#### 步骤 3: 设置 Body

选择 `raw` 和 `JSON` 格式，粘贴以下内容：

```json
{
  "object_kind": "merge_request",
  "event_type": "merge_request",
  "user": {
    "id": 1,
    "username": "testuser",
    "name": "Test User",
    "avatar_url": "https://example.com/avatar.png"
  },
  "project": {
    "id": 123,
    "name": "test-project",
    "path": "test-project",
    "path_with_namespace": "group/test-project",
    "web_url": "https://gitlab.com/group/test-project",
    "default_branch": "main"
  },
  "object_attributes": {
    "id": 1000,
    "iid": 1,
    "target_branch": "main",
    "source_branch": "feature/new-feature",
    "source_project_id": 123,
    "author_id": 1,
    "title": "Add new feature",
    "created_at": "2024-01-01T12:00:00Z",
    "updated_at": "2024-01-01T12:00:00Z",
    "state": "opened",
    "merge_status": "can_be_merged",
    "target_project_id": 123,
    "description": "This is a test MR",
    "action": "open",
    "last_commit": {
      "id": "abc123",
      "message": "Add new feature",
      "timestamp": "2024-01-01T12:00:00Z",
      "author": {
        "name": "Test User",
        "email": "test@example.com"
      }
    }
  }
}
```

#### 步骤 4: 发送请求

点击 `Send` 按钮，查看响应。

### 方法 3: 配置真实的 GitLab Webhook

#### 步骤 1: 暴露本地服务（用于测试）

使用 ngrok 或其他工具将本地服务暴露到公网：

```bash
ngrok http 3000
```

记录生成的公网 URL，例如：`https://abc123.ngrok.io`

#### 步骤 2: 在 GitLab 配置 Webhook

1. 登录 GitLab
2. 进入你的项目
3. 导航到 **Settings** > **Webhooks**
4. 添加新 Webhook：
   - **URL**: `https://abc123.ngrok.io/gitlab/webhook`
   - **Secret Token**: `my-secret-webhook-token-2024`
   - **Trigger**: 勾选 `Merge request events`
   - **Enable SSL verification**: 取消勾选（仅测试环境）
5. 点击 **Add webhook**

#### 步骤 3: 创建测试 MR

1. 在项目中创建新分支
2. 修改一些代码文件
3. 提交并推送
4. 创建 Merge Request
5. 观察系统日志和 GitLab MR 评论

#### 步骤 4: 查看结果

- 检查服务器控制台日志
- 在 GitLab MR 页面查看 AI 生成的评论
- 在 GitLab Webhook 设置页面查看 Recent Deliveries

## 预期响应

### 成功响应

```json
{
  "message": "代码审查完成",
  "data": {
    "success": true,
    "projectId": 123,
    "mrIid": 1,
    "reviewsCount": 5,
    "commentsPosted": 5,
    "duration": 12500
  }
}
```

### 忽略的事件

```json
{
  "message": "MR 动作 merge 不需要审查"
}
```

```json
{
  "message": "MR 状态 closed 不需要审查"
}
```

### 错误响应

#### 认证失败

```json
{
  "statusCode": 401,
  "message": "GitLab Webhook Token 无效",
  "error": "Unauthorized"
}
```

#### 配置错误

```json
{
  "statusCode": 400,
  "message": "未配置 GITLAB_TOKEN，无法执行代码审查",
  "error": "Bad Request"
}
```

#### 审查失败

```json
{
  "message": "代码审查失败",
  "data": {
    "error": "获取 MR 信息失败: 404 Not Found"
  }
}
```

## 日志示例

### 成功的审查流程

```
[INFO] 收到 GitLab Webhook 事件: Merge Request Hook
[INFO] Webhook Token 验证成功
[INFO] 处理 MR 事件: project=123, mr=1, action=open, state=opened
[INFO] 开始代码审查: project=123, mr=1
[INFO] 获取 MR 信息成功: 123
[INFO] 获取 MR Diffs 成功: project=123, mr=1, files=3
[INFO] 需要审查的文件数: 3
[INFO] 审查文件: src/services/user.service.ts
[INFO] 调用 AI: provider=deepseek, model=deepseek-chat
[INFO] AI 调用成功: provider=deepseek, tokens=1234, duration=2500ms
[INFO] 文件审查完成: src/services/user.service.ts, 发现 2 个问题
[INFO] 发送行内评论成功: project=123, mr=1, file=src/services/user.service.ts, line=45
[INFO] 批量发送评论完成: success=5, failed=0
[INFO] 代码审查完成: project=123, mr=1, reviews=5, comments=5, duration=12500ms
```

### 认证失败

```
[WARN] Webhook Token 验证失败
```

### 审查失败

```
[ERROR] 获取 MR 信息失败: project=123, mr=999
Error: Request failed with status code 404
    at ...
[ERROR] 代码审查失败: project=123, mr=999
```

## 测试场景

### 场景 1: 小规模代码变更

- **文件数**: 1-5 个
- **变更行数**: < 100 行/文件
- **预期**: 使用完整审查模式，提供详细的行内评论

### 场景 2: 大规模代码变更

- **文件数**: > 10 个
- **变更行数**: > 500 行/文件
- **预期**: 使用简化审查模式，提供整体建议

### 场景 3: 混合文件类型

- **包含**: .ts, .js, .json, .md, .png
- **预期**: 只审查代码文件，跳过图片和 Markdown

### 场景 4: 新文件 vs 修改文件

- **新文件**: 全新的 service.ts
- **修改文件**: 现有文件的部分修改
- **预期**: 两者都会审查，新文件会有特殊标注

### 场景 5: 删除文件

- **操作**: 删除某个文件
- **预期**: 跳过审查，不发送评论

## 调试技巧

### 1. 启用详细日志

```bash
# .env
LOG_LEVEL=debug
```

### 2. 查看 GitLab Webhook 日志

在 GitLab 项目的 **Settings** > **Webhooks** 页面：
- 点击 Webhook 右侧的 **Edit**
- 滚动到底部查看 **Recent Deliveries**
- 点击每次交付查看详细的请求和响应

### 3. 使用 ngrok 检查器

访问 `http://127.0.0.1:4040` 查看通过 ngrok 的所有 HTTP 请求。

### 4. 检查 GitLab Token 权限

```bash
# 测试 Token 是否有效
curl --header "PRIVATE-TOKEN: glpat-xxxxxxxxxxxxxxxxxxxx" \
  "https://gitlab.com/api/v4/user"
```

### 5. 测试单个 API 调用

```bash
# 获取项目信息
curl --header "PRIVATE-TOKEN: glpat-xxxxxxxxxxxxxxxxxxxx" \
  "https://gitlab.com/api/v4/projects/123"

# 获取 MR 信息
curl --header "PRIVATE-TOKEN: glpat-xxxxxxxxxxxxxxxxxxxx" \
  "https://gitlab.com/api/v4/projects/123/merge_requests/1"

# 获取 MR Diffs
curl --header "PRIVATE-TOKEN: glpat-xxxxxxxxxxxxxxxxxxxx" \
  "https://gitlab.com/api/v4/projects/123/merge_requests/1/diffs"
```

## 常见问题

### Q: Webhook 触发了，但没有发送评论？

**A**: 检查以下几点：
1. 确认 MR 状态为 `opened`
2. 确认 MR 动作为 `open` 或 `update`
3. 查看日志确认审查是否成功
4. 检查是否有代码文件被审查（不是所有文件都会审查）
5. 确认 AI 服务配置正确

### Q: 评论发送失败？

**A**: 可能的原因：
1. GitLab Token 权限不足（需要 `api` 权限）
2. MR 已关闭或合并
3. 代码行号无效（文件已改变）
4. GitLab API 限流

### Q: 如何自定义审查规则？

**A**: 修改以下文件：
```typescript
// src/modules/gitlab/constants/gitlab.constants.ts
export const CODE_REVIEW_PROMPT_TEMPLATE = `
你的自定义审查规则...
`
```

### Q: 如何禁用自动审查？

**A**: 设置环境变量：
```bash
GITLAB_AUTO_REVIEW_ENABLED=false
```

然后使用手动触发接口按需审查。

### Q: 审查太慢怎么办？

**A**: 优化建议：
1. 使用更快的 AI 模型（如 `deepseek-chat`）
2. 减少 `MAX_FILES_TO_REVIEW` 限制
3. 降低 `MAX_DIFF_SIZE` 阈值，更多使用简化模式
4. 考虑异步处理（将审查任务加入队列）

## 下一步

1. 阅读完整文档：[GitLab 代码审查集成指南](./docs/GITLAB_CODE_REVIEW_GUIDE.md)
2. 自定义审查规则
3. 集成到 CI/CD 流程
4. 配置通知和报告

## 注意事项

⚠️ **安全警告**：
- 不要在公共仓库中暴露 GitLab Token
- 使用强随机字符串作为 Webhook Token
- 在生产环境中启用 HTTPS 和 SSL 验证
- 定期轮换 Token

⚠️ **成本控制**：
- AI API 调用会产生费用
- 建议对大型 MR 使用简化模式
- 可以设置审查文件数和大小限制
- 考虑只对特定分支启用自动审查

