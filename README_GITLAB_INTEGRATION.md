# GitLab 代码审查集成

🤖 使用 AI 自动审查 GitLab Merge Request 代码变更

## 概述

本项目集成了 GitLab Webhook，可以在 MR 创建或更新时自动触发 AI 代码审查，并在 GitLab 中发送行内评论，帮助团队提升代码质量。

## 核心功能

✅ **自动代码审查**: Webhook 自动触发，无需人工干预  
✅ **行内评论**: AI 评论精确定位到问题代码行  
✅ **智能分析**: 检测代码质量、性能、安全等多个维度  
✅ **自适应策略**: 根据代码变更大小选择审查模式  
✅ **多 AI 支持**: 支持 OpenAI、Claude、Gemini、DeepSeek 等  
✅ **安全认证**: Webhook Token 验证，保护 API 安全  
✅ **灵活配置**: 丰富的环境变量配置选项  

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

复制 `env.example` 到 `.env` 并填写配置：

```bash
# GitLab 配置
GITLAB_URL=https://gitlab.com
GITLAB_TOKEN=glpat-your-gitlab-token
GITLAB_WEBHOOK_TOKEN=your-webhook-secret
GITLAB_AUTO_REVIEW_ENABLED=true
GITLAB_AI_PROVIDER=deepseek

# AI 提供商配置（选择一个）
DEEPSEEK_API_KEY=your-deepseek-key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_DEFAULT_MODEL=deepseek-chat
```

### 3. 启动服务

```bash
pnpm dev
```

### 4. 配置 GitLab Webhook

1. 进入 GitLab 项目 **Settings** > **Webhooks**
2. 添加 Webhook：
   - URL: `https://your-domain.com/gitlab/webhook`
   - Secret Token: 与 `GITLAB_WEBHOOK_TOKEN` 一致
   - 勾选 `Merge request events`
3. 保存并测试

### 5. 创建测试 MR

创建一个 Merge Request，系统会自动审查并发送评论！

## 项目结构

```
src/modules/gitlab/
├── constants/
│   └── gitlab.constants.ts      # 常量和提示词模板
├── controllers/
│   └── gitlab-webhook.controller.ts  # Webhook 控制器
├── guards/
│   └── webhook-auth.guard.ts    # 认证守卫
├── interfaces/
│   └── gitlab.interface.ts      # TypeScript 接口定义
├── services/
│   ├── gitlab-api.service.ts    # GitLab API 封装
│   └── code-review.service.ts   # 代码审查服务
└── gitlab.module.ts             # 模块定义
```

## API 端点

### 1. Webhook 接收端点

```
POST /gitlab/webhook
Headers:
  x-gitlab-event: Merge Request Hook
  x-gitlab-token: your-webhook-secret
```

### 2. 手动触发审查

```
POST /gitlab/webhook/review
Headers:
  x-gitlab-token: your-webhook-secret
Body:
  {
    "projectId": 123,
    "mrIid": 1,
    "aiProvider": "deepseek"  // 可选
  }
```

## 审查流程

```
GitLab MR 事件
    ↓
Webhook 接收
    ↓
Token 验证
    ↓
获取 MR 信息
    ↓
获取代码 Diffs
    ↓
过滤文件（只审查代码文件）
    ↓
AI 分析每个文件
    ↓
生成审查评论
    ↓
发送到 GitLab
```

## 审查策略

### 完整审查模式
- **触发条件**: Diff < 5000 字符
- **审查内容**:
  - 代码质量和可维护性
  - Bug 和错误处理
  - 性能问题
  - 安全漏洞
  - 代码风格

### 简化审查模式
- **触发条件**: Diff ≥ 5000 字符或无法获取完整 Diff
- **审查内容**: 基于文件路径和变更规模的整体建议

## 支持的文件类型

```
.js, .ts, .jsx, .tsx, .vue, .py, .java, .go, .rs, .c, .cpp, 
.cs, .php, .rb, .swift, .kt, .scala, .sql, .sh, .yml, .yaml, 
.json, .xml
```

## 评论示例

### 行内评论

```
🟡 WARNING [Performance]

此处的循环嵌套可能导致性能问题，建议优化算法复杂度。

建议：
可以使用 Map 数据结构来优化查找效率，将时间复杂度从 O(n²) 降低到 O(n)。

---
🤖 此评论由 AI 代码审查助手自动生成
```

### 严重程度

- 🔴 **ERROR**: 必须修复的严重问题
- 🟡 **WARNING**: 建议修复的警告
- ℹ️ **INFO**: 可选的优化建议

## 配置项说明

| 环境变量 | 必需 | 默认值 | 说明 |
|---------|------|--------|------|
| `GITLAB_URL` | 否 | `https://gitlab.com` | GitLab 实例地址 |
| `GITLAB_TOKEN` | 是 | - | GitLab Personal Access Token |
| `GITLAB_WEBHOOK_TOKEN` | 是 | - | Webhook 认证 Token |
| `GITLAB_AUTO_REVIEW_ENABLED` | 否 | `true` | 是否启用自动审查 |
| `GITLAB_AI_PROVIDER` | 否 | `deepseek` | AI 提供商 |

## 安全最佳实践

✅ 使用环境变量存储敏感信息  
✅ 设置强随机 Webhook Token  
✅ 定期轮换 GitLab Token  
✅ 使用 HTTPS 部署服务  
✅ 启用 GitLab Webhook SSL 验证  
✅ 限制 GitLab Token 权限（仅需 `api`, `read_repository`）  

## 性能优化

- 最多审查 50 个文件（可配置）
- 单文件最大 1000 行（可配置）
- 评论发送间隔 500ms，避免 API 限流
- 大文件使用简化审查模式

## 成本控制

- 使用 DeepSeek（推荐，性价比高）
- 限制审查文件数量
- 只对重要分支启用自动审查
- 使用简化模式处理大改动

## 故障排查

### Webhook 未触发

1. 检查 GitLab Webhook 配置
2. 查看 Recent Deliveries
3. 确认服务可访问
4. 检查 Secret Token 是否匹配

### 认证失败

1. 确认 `GITLAB_WEBHOOK_TOKEN` 已设置
2. 检查 Header `x-gitlab-token` 值
3. 查看服务器日志

### 审查失败

1. 确认 `GITLAB_TOKEN` 已设置且有效
2. 检查 Token 权限
3. 确认 AI 服务配置正确
4. 查看详细错误日志

## 测试

### 使用 cURL

```bash
curl -X POST http://localhost:3000/gitlab/webhook/review \
  -H "Content-Type: application/json" \
  -H "x-gitlab-token: your-webhook-secret" \
  -d '{
    "projectId": 123,
    "mrIid": 1
  }'
```

### 使用 REST Client

参考 `examples/gitlab-webhook-example.http`

### 详细测试指南

参考 `test-gitlab-webhook.md`

## 文档

- 📖 [完整集成指南](./docs/GITLAB_CODE_REVIEW_GUIDE.md)
- 🧪 [测试指南](./test-gitlab-webhook.md)
- 📝 [API 示例](./examples/gitlab-webhook-example.http)

## 技术栈

- **框架**: Koa + NestJS-like DI
- **语言**: TypeScript
- **AI 服务**: 多提供商支持（OpenAI、Claude、Gemini、DeepSeek）
- **GitLab API**: v4
- **认证**: Webhook Token

## 工作原理

### GitLab API 使用

系统使用以下 GitLab API：

1. `GET /projects/:id` - 获取项目信息
2. `GET /projects/:id/merge_requests/:mr_iid` - 获取 MR 信息
3. `GET /projects/:id/merge_requests/:mr_iid/versions` - 获取 MR 版本
4. `GET /projects/:id/merge_requests/:mr_iid/diffs` - 获取代码变更
5. `GET /projects/:id/repository/files/:file_path` - 获取文件内容（备用）
6. `POST /projects/:id/merge_requests/:mr_iid/notes` - 发送普通评论
7. `POST /projects/:id/merge_requests/:mr_iid/discussions` - 发送行内评论

### AI 分析流程

1. 提取代码 diff
2. 构建提示词（包含审查规则和代码）
3. 调用 AI API
4. 解析 JSON 格式的审查结果
5. 格式化为评论

### 评论定位

使用 GitLab Position API 精确定位评论到代码行：

```typescript
{
  base_sha: string,      // MR 基准 SHA
  start_sha: string,     // MR 起始 SHA
  head_sha: string,      // MR 当前 SHA
  old_path: string,      // 旧文件路径
  new_path: string,      // 新文件路径
  new_line: number,      // 新文件行号
  position_type: 'text'
}
```

## 自定义审查规则

编辑 `src/modules/gitlab/constants/gitlab.constants.ts`：

```typescript
export const CODE_REVIEW_PROMPT_TEMPLATE = `
你是一个专业的代码审查专家。

请特别关注：
1. 你的自定义规则
2. 团队编码规范
3. 特定的安全要求
...
`
```

## 扩展功能

### 1. 添加新的审查维度

在提示词中添加新的检查项。

### 2. 集成其他 AI 提供商

在 AI 模块中添加新的 Provider。

### 3. 自定义评论格式

修改 `CodeReviewService.formatReviewComment()` 方法。

### 4. 添加审查报告

在 MR 中生成总结评论。

### 5. 集成到 CI/CD

使用手动触发 API 在 CI 流程中调用。

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

MIT

## 联系方式

- 项目仓库: [GitHub](https://github.com/your-repo)
- 问题反馈: [Issues](https://github.com/your-repo/issues)

---

⚡ 让 AI 成为你的代码审查助手，提升代码质量！

