# GitLab 代码审查集成指南

本指南介绍如何使用 GitLab Webhook 自动触发 AI 代码审查功能。

## 功能概述

当 GitLab 中的 Merge Request (MR) 被创建或更新时，系统会自动：

1. 接收 GitLab Webhook 通知
2. 获取 MR 的代码变更（diffs）
3. 使用 AI 分析代码质量、安全性、性能等方面
4. 在 GitLab MR 中自动发送行内评论

## 配置步骤

### 1. 环境变量配置

在 `.env` 文件中添加以下配置：

```bash
# GitLab 集成配置
GITLAB_URL=https://gitlab.com                          # GitLab 实例地址
GITLAB_TOKEN=glpat-xxxxxxxxxxxxxxxxxxxx               # GitLab Personal Access Token
GITLAB_WEBHOOK_TOKEN=your-webhook-secret-token        # Webhook 认证 Token
GITLAB_AUTO_REVIEW_ENABLED=true                        # 是否启用自动审查
GITLAB_AI_PROVIDER=deepseek                            # 使用的 AI 提供商
```

### 2. 获取 GitLab Personal Access Token

1. 登录 GitLab
2. 进入 **Settings** > **Access Tokens**
3. 创建新的 Personal Access Token，需要以下权限：
   - `api` - 完整的 API 访问权限
   - `read_api` - 读取 API 权限
   - `read_repository` - 读取仓库权限
4. 复制生成的 Token 并设置到 `GITLAB_TOKEN` 环境变量

### 3. 配置 GitLab Webhook

1. 进入 GitLab 项目
2. 进入 **Settings** > **Webhooks**
3. 添加新的 Webhook：
   - **URL**: `https://your-domain.com/gitlab/webhook`
   - **Secret Token**: 设置与 `GITLAB_WEBHOOK_TOKEN` 相同的值
   - **Trigger**: 勾选 `Merge request events`
   - **SSL verification**: 建议启用
4. 点击 **Add webhook**

### 4. 测试 Webhook

1. 在 Webhook 列表中找到刚创建的 Webhook
2. 点击 **Test** > **Merge request events**
3. 检查系统日志，确认收到了 Webhook 请求

## API 端点

### 1. Webhook 接收端点

```
POST /gitlab/webhook
```

**Headers:**
- `x-gitlab-event`: GitLab 事件类型（如 `Merge Request Hook`）
- `x-gitlab-token`: Webhook 认证 Token

**Body:** GitLab Webhook Payload

**响应:**
```json
{
  "message": "代码审查完成",
  "data": {
    "success": true,
    "projectId": 123,
    "mrIid": 456,
    "reviewsCount": 5,
    "commentsPosted": 5,
    "duration": 15000
  }
}
```

### 2. 手动触发审查端点

```
POST /gitlab/webhook/review
```

**Headers:**
- `x-gitlab-token`: Webhook 认证 Token

**Body:**
```json
{
  "projectId": 123,
  "mrIid": 456,
  "gitlabUrl": "https://gitlab.com",
  "gitlabToken": "glpat-xxxxxxxxxxxxxxxxxxxx",
  "aiProvider": "deepseek"
}
```

**响应:**
```json
{
  "success": true,
  "projectId": 123,
  "mrIid": 456,
  "reviewsCount": 5,
  "commentsPosted": 5,
  "duration": 15000
}
```

## 工作流程

### 自动审查流程

```mermaid
sequenceDiagram
    participant GitLab
    participant Webhook
    participant CodeReview
    participant AI
    participant GitLabAPI

    GitLab->>Webhook: MR Event (open/update)
    Webhook->>Webhook: 验证 Token
    Webhook->>CodeReview: 触发审查
    CodeReview->>GitLabAPI: 获取 MR 信息
    CodeReview->>GitLabAPI: 获取 Diffs
    CodeReview->>CodeReview: 过滤文件
    loop 每个文件
        CodeReview->>AI: 分析代码
        AI->>CodeReview: 返回审查结果
    end
    CodeReview->>GitLabAPI: 发送行内评论
    GitLabAPI->>GitLab: 创建 Discussion
    CodeReview->>Webhook: 返回结果
    Webhook->>GitLab: 响应 200 OK
```

### 代码审查策略

系统会根据代码变更大小采用不同的审查策略：

#### 1. 完整审查模式
- **适用场景**: Diff 大小 < 5000 字符
- **审查内容**:
  - 代码质量和可维护性
  - 潜在的 Bug 和错误处理
  - 性能问题
  - 安全漏洞
  - 代码风格和最佳实践
  - 可读性和文档

#### 2. 简化审查模式
- **适用场景**: 
  - Diff 大小 ≥ 5000 字符
  - 无法获取完整 Diff
- **审查内容**:
  - 基于文件路径、变更类型和规模提供整体建议
  - 最多 3 条高层次建议

### 文件过滤规则

系统会自动过滤以下文件：

1. **删除的文件**: 不需要审查
2. **生成的文件**: 自动生成的代码
3. **不支持的文件类型**: 仅审查代码文件

支持的文件扩展名：
```
.js, .ts, .jsx, .tsx, .vue, .py, .java, .go, .rs, .c, .cpp, .cs, 
.php, .rb, .swift, .kt, .scala, .sql, .sh, .yml, .yaml, .json, .xml
```

限制：
- 最多审查 50 个文件
- 单个文件最大 1000 行

## 评论格式

### 行内评论示例

```
🟡 **WARNING** [Performance]

此处的循环嵌套可能导致性能问题，建议优化算法复杂度。

**建议：**
可以使用 Map 数据结构来优化查找效率，将时间复杂度从 O(n²) 降低到 O(n)。

---
🤖 此评论由 AI 代码审查助手自动生成
```

### 严重程度标识

- 🔴 **ERROR**: 严重问题，必须修复
- 🟡 **WARNING**: 警告，建议修复
- ℹ️ **INFO**: 信息提示，可选优化

## 安全考虑

### 1. Token 安全

- ✅ 使用环境变量存储敏感信息
- ✅ 不要将 Token 提交到代码仓库
- ✅ 定期轮换 GitLab Token
- ✅ 使用强随机字符串作为 Webhook Token

### 2. Webhook 认证

系统使用 `WebhookAuthGuard` 验证所有 Webhook 请求：

```typescript
// 验证 x-gitlab-token Header
if (token !== process.env.GITLAB_WEBHOOK_TOKEN) {
  throw new UnauthorizedException('GitLab Webhook Token 无效')
}
```

### 3. 网络安全

- 建议使用 HTTPS 部署服务
- 在 GitLab Webhook 配置中启用 SSL 验证
- 使用防火墙限制访问源

## 故障排查

### 1. Webhook 未触发

**检查项**:
- GitLab Webhook 配置是否正确
- URL 是否可访问
- Secret Token 是否匹配
- 触发条件是否满足（MR 打开或更新）

**解决方案**:
1. 在 GitLab Webhook 页面查看 Recent Deliveries
2. 检查服务器日志 `LOG_LEVEL=debug`
3. 使用 GitLab 的 Test 功能手动触发

### 2. 认证失败

**错误信息**: `401 Unauthorized` 或 `GitLab Webhook Token 无效`

**解决方案**:
1. 确认 `GITLAB_WEBHOOK_TOKEN` 环境变量已设置
2. 确认 GitLab Webhook Secret Token 与环境变量一致
3. 检查 Header 名称是否为 `x-gitlab-token`

### 3. 代码审查失败

**错误信息**: `未配置 GITLAB_TOKEN` 或 `获取 MR 信息失败`

**解决方案**:
1. 确认 `GITLAB_TOKEN` 环境变量已设置
2. 确认 Token 具有足够的权限（api, read_api, read_repository）
3. 确认 GitLab URL 配置正确
4. 检查网络连接

### 4. AI 审查失败

**错误信息**: `AI 审查失败` 或 `AI 调用异常`

**解决方案**:
1. 检查 AI 提供商配置（如 `DEEPSEEK_API_KEY`）
2. 确认 AI 服务可用性
3. 查看详细日志了解具体错误
4. 考虑切换到其他 AI 提供商

### 5. 评论发送失败

**错误信息**: `发送行内评论失败`

**解决方案**:
1. 确认 GitLab Token 具有 `api` 权限
2. 检查 MR 状态是否为 `opened`
3. 确认代码行号是否有效
4. 查看 GitLab API 返回的错误信息

## 日志示例

### 成功审查日志

```
[INFO] GitLab Webhook 控制器初始化: url=https://gitlab.com, autoReview=true, aiProvider=deepseek
[INFO] 收到 GitLab Webhook 事件: Merge Request Hook
[INFO] 处理 MR 事件: project=123, mr=456, action=open, state=opened
[INFO] 开始代码审查: project=123, mr=456
[INFO] 获取 MR 信息成功: 123
[INFO] 获取 MR Diffs 成功: project=123, mr=456, files=5
[INFO] 需要审查的文件数: 5
[INFO] 审查文件: src/services/user.service.ts
[INFO] 文件审查完成: src/services/user.service.ts, 发现 2 个问题
[INFO] 发送行内评论成功: project=123, mr=456, file=src/services/user.service.ts, line=45
[INFO] 批量发送评论完成: success=5, failed=0
[INFO] 代码审查完成: project=123, mr=456, reviews=5, comments=5, duration=12500ms
```

## 最佳实践

### 1. 审查规则定制

可以通过修改提示词模板来定制审查规则：

```typescript
// src/modules/gitlab/constants/gitlab.constants.ts
export const CODE_REVIEW_PROMPT_TEMPLATE = `
你是一个专业的代码审查专家。请审查以下代码变更...

请特别关注：
1. 你的自定义规则
2. 团队编码规范
3. 特定的安全要求
...
`
```

### 2. 性能优化

- 调整 `MAX_FILES_TO_REVIEW` 限制审查文件数
- 调整 `MAX_DIFF_SIZE` 控制完整审查阈值
- 使用更快的 AI 模型（如 `deepseek-chat`）

### 3. 成本控制

- 使用成本较低的 AI 提供商（如 DeepSeek）
- 限制审查的文件数量和大小
- 仅对重要分支启用自动审查

### 4. 团队协作

- 设置清晰的审查严重程度标准
- 定期审查 AI 评论质量
- 收集团队反馈优化审查规则
- 结合人工审查使用

## 扩展功能

### 1. 自定义 AI 提供商

系统支持多个 AI 提供商，可通过 `GITLAB_AI_PROVIDER` 环境变量切换：

- `openai` - OpenAI GPT
- `claude` - Anthropic Claude
- `gemini` - Google Gemini
- `deepseek` - DeepSeek (推荐，性价比高)
- `doubao` - 字节豆包

### 2. 批量审查

使用手动触发接口批量审查多个 MR：

```bash
curl -X POST https://your-domain.com/gitlab/webhook/review \
  -H "x-gitlab-token: your-webhook-secret-token" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": 123,
    "mrIid": 456
  }'
```

### 3. 审查报告

可以扩展系统生成审查报告：

```typescript
// 在 MR 中发送总结评论
const summary = `
## 📊 AI 代码审查报告

- 审查文件: ${filesReviewed}
- 发现问题: ${issuesFound}
- 严重问题: ${errorCount} 🔴
- 警告: ${warningCount} 🟡
- 建议: ${infoCount} ℹ️

详细评论已在相应代码行标注。
`
```

## 相关文档

- [AI 服务指南](./AI_SERVICE_GUIDE.md)
- [JWT 认证指南](./JWT_AUTH_GUIDE.md)
- [Webhook 和 Postman 认证指南](./WEBHOOK_AND_POSTMAN_AUTH_GUIDE.md)

## 技术支持

如有问题，请：
1. 查看系统日志
2. 参考故障排查章节
3. 提交 Issue 或联系开发团队

