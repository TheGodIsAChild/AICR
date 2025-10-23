# GitLab 代码审查 - 快速参考

## 🚀 5 分钟快速开始

### 1. 安装依赖
```bash
pnpm install
```

### 2. 配置环境变量
```bash
# 复制示例配置
cp env.example .env

# 编辑 .env，填写以下必需项：
GITLAB_TOKEN=glpat-your-token-here
GITLAB_WEBHOOK_TOKEN=your-secret-token
DEEPSEEK_API_KEY=your-deepseek-key
```

### 3. 启动服务
```bash
pnpm dev
```

### 4. 配置 GitLab Webhook
- URL: `https://your-domain.com/gitlab/webhook`
- Secret Token: 与 `GITLAB_WEBHOOK_TOKEN` 一致
- 勾选: `Merge request events`

### 5. 创建 MR 测试
创建一个 Merge Request，AI 会自动审查并评论！

---

## 📝 环境变量速查

### 必需配置
```bash
GITLAB_TOKEN=glpat-xxx               # GitLab Token
GITLAB_WEBHOOK_TOKEN=secret-xxx      # Webhook 密钥
```

### AI 提供商（至少配置一个）
```bash
# DeepSeek (推荐，性价比高)
DEEPSEEK_API_KEY=sk-xxx
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_DEFAULT_MODEL=deepseek-chat

# OpenAI
OPENAI_API_KEY=sk-xxx
OPENAI_DEFAULT_MODEL=gpt-4o-mini

# Claude
CLAUDE_API_KEY=sk-ant-xxx
CLAUDE_DEFAULT_MODEL=claude-3-5-sonnet-20241022
```

### 可选配置
```bash
GITLAB_URL=https://gitlab.com        # 默认值
GITLAB_AUTO_REVIEW_ENABLED=true      # 默认值
GITLAB_AI_PROVIDER=deepseek          # 默认值

# 高级配置
GITLAB_LANGUAGE_AI_MAPPING=.ts=deepseek,.py=openai,.go=claude
GITLAB_LANGUAGE_PROMPT_MAPPING=.ts=TYPESCRIPT_REVIEW_PROMPT

# 缓存配置
GITLAB_REVIEW_CACHE_ENABLED=true    # 启用缓存
GITLAB_REVIEW_CACHE_SIZE=1000       # 最大缓存数
GITLAB_REVIEW_CACHE_TTL=86400000    # 过期时间（24小时）
```

---

## 🔌 API 端点

### Webhook 接收
```http
POST /gitlab/webhook
Headers:
  x-gitlab-event: Merge Request Hook
  x-gitlab-token: your-webhook-secret
Body: GitLab Webhook Payload
```

### 手动触发
```http
POST /gitlab/webhook/review
Headers:
  x-gitlab-token: your-webhook-secret
  Content-Type: application/json
Body:
{
  "projectId": 123,
  "mrIid": 1
}
```

---

## 🧪 快速测试

### 使用 cURL
```bash
curl -X POST http://localhost:3000/gitlab/webhook/review \
  -H "Content-Type: application/json" \
  -H "x-gitlab-token: your-webhook-secret" \
  -d '{"projectId": 123, "mrIid": 1}'
```

### 使用 ngrok（本地测试）
```bash
# 1. 启动 ngrok
ngrok http 3000

# 2. 复制 URL（如 https://abc123.ngrok.io）
# 3. 在 GitLab 配置 Webhook: https://abc123.ngrok.io/gitlab/webhook
```

---

## 📊 评论格式

### 错误 (ERROR)
```
🔴 **ERROR** [Category]
问题描述
**建议：** 改进方案
---
🤖 此评论由 AI 代码审查助手自动生成
```

### 警告 (WARNING)
```
🟡 **WARNING** [Category]
问题描述
**建议：** 改进方案
---
🤖 此评论由 AI 代码审查助手自动生成
```

### 信息 (INFO)
```
ℹ️ **INFO** [Category]
问题描述
**建议：** 改进方案
---
🤖 此评论由 AI 代码审查助手自动生成
```

---

## 🎯 审查范围

### ✅ 会审查
- `.ts` `.js` `.jsx` `.tsx` - JavaScript/TypeScript
- `.py` - Python
- `.java` - Java
- `.go` - Go
- `.rs` - Rust
- `.vue` - Vue
- 其他 30+ 种代码文件

### ❌ 不会审查
- 删除的文件
- 图片、视频等非代码文件
- 自动生成的文件
- 超过限制的文件（> 50 个文件或 > 1000 行/文件）

---

## ⚙️ 性能参数

| 参数 | 默认值 | 说明 |
|------|--------|------|
| 最大文件数 | 50 | 单次 MR 最多审查文件数 |
| 最大行数 | 1000 | 单个文件最大行数 |
| Diff 阈值 | 5000 | 超过使用简化模式（字符） |
| 评论间隔 | 500ms | 避免 API 限流 |

修改位置：`src/modules/gitlab/constants/gitlab.constants.ts`

---

## 🔒 安全检查清单

- [ ] 使用强随机 Webhook Token
- [ ] GitLab Token 仅授予必需权限（api, read_repository）
- [ ] 环境变量已配置，未提交到 Git
- [ ] 生产环境启用 HTTPS
- [ ] GitLab Webhook 启用 SSL 验证
- [ ] 定期轮换 Token

---

## 🐛 常见问题

### Webhook 认证失败？
```bash
# 检查环境变量
echo $GITLAB_WEBHOOK_TOKEN

# 确保 GitLab Webhook 的 Secret Token 一致
```

### 代码审查失败？
```bash
# 检查 GitLab Token
curl --header "PRIVATE-TOKEN: $GITLAB_TOKEN" \
  "https://gitlab.com/api/v4/user"

# 查看详细日志
LOG_LEVEL=debug pnpm dev
```

### 评论没发送？
1. 确认 MR 状态为 `opened`
2. 确认有代码文件被审查
3. 检查 GitLab Token 权限
4. 查看日志中的错误信息

### AI 调用失败？
```bash
# 检查 AI 配置
echo $DEEPSEEK_API_KEY

# 测试 AI 服务
curl -X POST http://localhost:3000/ai/chat \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "deepseek",
    "messages": [{"role": "user", "content": "Hello"}]
  }'
```

---

## 📚 完整文档

| 文档 | 内容 |
|------|------|
| [GITLAB_CODE_REVIEW_GUIDE.md](./docs/GITLAB_CODE_REVIEW_GUIDE.md) | 完整集成指南 |
| [GITLAB_ADVANCED_FEATURES.md](./docs/GITLAB_ADVANCED_FEATURES.md) | 高级功能 |
| [GITLAB_CACHE_GUIDE.md](./docs/GITLAB_CACHE_GUIDE.md) | 缓存功能（新） |
| [README_GITLAB_INTEGRATION.md](./README_GITLAB_INTEGRATION.md) | 功能概述 |
| [GITLAB_SETUP_INSTRUCTIONS.md](./GITLAB_SETUP_INSTRUCTIONS.md) | 安装说明 |
| [test-gitlab-webhook.md](./test-gitlab-webhook.md) | 测试指南 |
| [GITLAB_FEATURE_SUMMARY.md](./GITLAB_FEATURE_SUMMARY.md) | 功能总结 |

---

## 💡 实用技巧

### 禁用自动审查
```bash
GITLAB_AUTO_REVIEW_ENABLED=false
```
然后使用手动触发 API 按需审查。

### 切换 AI 提供商
```bash
GITLAB_AI_PROVIDER=openai  # 或 claude, gemini, deepseek
```

### 自定义审查规则
编辑 `src/modules/gitlab/constants/gitlab.constants.ts` 中的：
```typescript
export const CODE_REVIEW_PROMPT_TEMPLATE = `...`
```

### 批量审查多个 MR
```bash
for mr in 1 2 3; do
  curl -X POST http://localhost:3000/gitlab/webhook/review \
    -H "x-gitlab-token: $GITLAB_WEBHOOK_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"projectId\": 123, \"mrIid\": $mr}"
done
```

### 配置智能 AI 选择
```bash
# 根据语言选择最佳 AI
GITLAB_LANGUAGE_AI_MAPPING=.ts=deepseek,.py=openai,.go=claude,.rs=claude
```

### 配置自定义提示词
```bash
# 定义 TypeScript 专用提示词
TYPESCRIPT_REVIEW_PROMPT="你是 TypeScript 专家，请重点审查类型安全..."

# 配置映射
GITLAB_LANGUAGE_PROMPT_MAPPING=.ts=TYPESCRIPT_REVIEW_PROMPT
```

---

## 📈 监控建议

### 日志位置
```bash
# 查看实时日志
tail -f logs/app.log

# 搜索错误
grep ERROR logs/app.log

# 搜索特定 MR 的审查
grep "project=123, mr=1" logs/app.log
```

### 关键指标
- Webhook 接收成功率
- AI 调用成功率
- 评论发送成功率
- 平均审查时间
- 错误率

---

## 🔗 快速链接

- **GitLab Webhook 设置**: `Settings` > `Webhooks`
- **GitLab Token 管理**: `Settings` > `Access Tokens`
- **ngrok 下载**: https://ngrok.com/download
- **DeepSeek API**: https://platform.deepseek.com/

---

## 💰 成本参考

### DeepSeek (推荐)
- 价格: ¥0.001/1K tokens (输入), ¥0.002/1K tokens (输出)
- 小型 MR: ¥0.01-0.05
- 中型 MR: ¥0.05-0.15
- 大型 MR: ¥0.15-0.50

### OpenAI GPT-4o-mini
- 价格: $0.15/1M tokens (输入), $0.60/1M tokens (输出)
- 小型 MR: $0.05-0.15
- 中型 MR: $0.15-0.50
- 大型 MR: $0.50-2.00

---

## ⚡ 性能优化

### 提升审查速度
1. 使用 DeepSeek（最快）
2. 减少 `MAX_FILES_TO_REVIEW`
3. 降低 `MAX_DIFF_SIZE` 阈值

### 降低成本
1. 使用 DeepSeek（最便宜）
2. 限制审查文件数
3. 只对主分支 MR 启用
4. 使用简化模式

---

## 🎓 学习路径

1. ✅ 完成快速开始（5 分钟）
2. ✅ 阅读完整集成指南（30 分钟）
3. ✅ 测试基本功能（10 分钟）
4. ✅ 自定义审查规则（30 分钟）
5. ✅ 集成到工作流（1 小时）

---

**需要帮助？** 查看完整文档或提交 Issue！

**祝你审查愉快！** 🎉

