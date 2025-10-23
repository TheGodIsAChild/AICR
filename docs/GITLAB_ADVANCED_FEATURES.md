# GitLab 代码审查高级功能

## 概述

本文档介绍 GitLab 代码审查功能的高级特性，包括：
1. 处理大文件变更（diff 为 null）
2. 智能 AI 选择（根据编程语言）
3. 自定义语言到 AI 的映射
4. 自定义语言到提示词的映射

## 1. 处理 GitLab Diff 为 Null 的情况

### 问题背景

当 MR 中的文件变更过大时，GitLab API 可能不返回 diff 内容，而是返回 `null`。这会导致代码审查无法进行。

### 解决方案

系统实现了三层降级策略：

#### 策略 1: 获取完整文件内容（推荐）

当 diff 为 null 时，系统会自动调用 GitLab API 获取文件的完整内容进行审查。

```typescript
// 自动检测并处理
if (!diffContent) {
  // 获取文件完整内容
  const fileContent = await gitlabApiService.getRepositoryFile(...)
  // 使用完整内容进行审查
}
```

**优点**:
- 仍然可以进行详细审查
- 审查质量高

**限制**:
- 大文件（> 500 行）只审查前 500 行
- 评论为整体建议（lineNumber: 0）

#### 策略 2: 简化审查模式

如果获取文件内容失败，自动降级到简化审查模式。

```typescript
// 基于文件信息提供整体建议
const reviews = await reviewFileSimple(diff, aiProvider)
```

**特点**:
- 基于文件路径、变更类型和规模
- 提供整体性的审查建议
- 最多 3-5 条建议

#### 策略 3: 跳过审查

如果所有策略都失败，记录错误并跳过该文件。

### 日志示例

```
[WARN] 文件 src/large-file.ts 的 diff 为 null，将尝试获取完整文件内容
[INFO] 成功获取文件内容: src/large-file.ts (1200 行)
[INFO] 文件内容审查完成 (AI: deepseek): src/large-file.ts, 提供 5 条建议
```

或降级情况：

```
[WARN] 文件 src/large-file.ts 的 diff 为 null，将尝试获取完整文件内容
[ERROR] 获取文件内容失败: src/large-file.ts
[INFO] 降级到简化审查模式: src/large-file.ts
[INFO] 简化审查完成 (AI: deepseek): src/large-file.ts, 提供 3 条建议
```

## 2. 智能 AI 选择

### 功能说明

系统会根据文件的编程语言自动选择最适合的 AI 提供商，以获得最佳的审查质量。

### AI 能力评分

不同 AI 对不同编程语言的理解能力不同，系统内置了能力评分表：

```typescript
// DeepSeek: 对 TypeScript、Vue 等支持好
'.ts': 95,   // TypeScript
'.tsx': 95,  // TypeScript React
'.vue': 90,  // Vue
'.go': 90,   // Go
'.py': 90,   // Python

// OpenAI: 对 Python、Swift 等支持好
'.py': 95,   // Python
'.swift': 92,// Swift
'.ts': 93,   // TypeScript

// Claude: 对 Rust、代码推理能力强
'.rs': 92,   // Rust
'.ts': 95,   // TypeScript
'.py': 95,   // Python
```

### 自动选择逻辑

```typescript
// 1. 检测文件扩展名
const fileExtension = '.ts'

// 2. 比较各 AI 的评分
const scores = {
  deepseek: 95,
  openai: 93,
  claude: 95,
  gemini: 90
}

// 3. 选择评分最高的 AI
const bestAI = 'deepseek' // 或 claude（评分相同时使用默认）
```

### 日志示例

```
[INFO] 自动选择 AI: .ts -> deepseek (评分: 95)
[INFO] 文件审查完成 (AI: deepseek): src/service.ts, 发现 3 个问题
```

## 3. 自定义语言到 AI 的映射

### 配置方法

通过环境变量 `GITLAB_LANGUAGE_AI_MAPPING` 配置：

```bash
# 格式: .ext1=ai1,.ext2=ai2,.ext3=ai3
GITLAB_LANGUAGE_AI_MAPPING=.ts=deepseek,.py=openai,.go=claude,.rs=claude
```

### 配置示例

#### 示例 1: 根据团队技术栈

```bash
# 团队主要使用 TypeScript 和 Python
GITLAB_LANGUAGE_AI_MAPPING=.ts=deepseek,.tsx=deepseek,.py=openai
```

#### 示例 2: 根据 AI 成本

```bash
# 使用成本较低的 DeepSeek 处理大部分语言
GITLAB_LANGUAGE_AI_MAPPING=.ts=deepseek,.js=deepseek,.py=deepseek,.go=deepseek
```

#### 示例 3: 根据 AI 特长

```bash
# Rust 用 Claude（推理能力强）
# Python 用 OpenAI（Python 支持好）
# TypeScript 用 DeepSeek（性价比高）
GITLAB_LANGUAGE_AI_MAPPING=.rs=claude,.py=openai,.ts=deepseek,.go=deepseek
```

### 优先级

1. **最高优先级**: 配置的映射 (`GITLAB_LANGUAGE_AI_MAPPING`)
2. **次要优先级**: 自动评分选择
3. **默认**: 使用 `GITLAB_AI_PROVIDER` 配置

```typescript
// 优先级示例
if (languageAIMapping['.ts']) {
  // 使用配置的映射
  return languageAIMapping['.ts'] // 'deepseek'
} else {
  // 使用自动评分选择
  return selectBestByScore('.ts') // 'deepseek' or 'claude'
}
```

### 日志示例

启动时加载配置：

```
[INFO] 语言 AI 映射: .ts -> deepseek
[INFO] 语言 AI 映射: .py -> openai
[INFO] 语言 AI 映射: .go -> claude
```

审查时使用映射：

```
[INFO] 使用配置的 AI: .ts -> deepseek
[INFO] 文件审查完成 (AI: deepseek): src/service.ts, 发现 3 个问题
```

## 4. 自定义语言到提示词的映射

### 功能说明

不同编程语言需要关注的审查重点不同，可以为每种语言定制专门的提示词。

### 配置方法

#### 步骤 1: 定义提示词

在 `.env` 文件中定义自定义提示词：

```bash
# TypeScript 专用提示词
TYPESCRIPT_REVIEW_PROMPT="你是一个 TypeScript 专家。请审查以下 TypeScript 代码，特别关注：
1. 类型安全和类型推断
2. 接口和类型定义的规范性
3. 泛型的正确使用
4. 异步代码的错误处理
5. 装饰器的使用

文件路径: {filePath}
变更类型: {changeType}

代码变更:
\`\`\`typescript
{diffContent}
\`\`\`

请以JSON数组格式返回审查结果..."

# Python 专用提示词
PYTHON_REVIEW_PROMPT="你是一个 Python 专家。请审查以下 Python 代码，特别关注：
1. PEP 8 代码风格
2. 类型提示（Type Hints）
3. 异常处理
4. 列表推导式和生成器的使用
5. Python 特有的最佳实践

文件路径: {filePath}
变更类型: {changeType}

代码变更:
\`\`\`python
{diffContent}
\`\`\`

请以JSON数组格式返回审查结果..."
```

#### 步骤 2: 配置映射

```bash
# 格式: .ext1=PROMPT_KEY1,.ext2=PROMPT_KEY2
GITLAB_LANGUAGE_PROMPT_MAPPING=.ts=TYPESCRIPT_REVIEW_PROMPT,.tsx=TYPESCRIPT_REVIEW_PROMPT,.py=PYTHON_REVIEW_PROMPT
```

### 完整配置示例

```bash
# .env 文件

# 1. 定义自定义提示词
TYPESCRIPT_REVIEW_PROMPT="你是 TypeScript 专家。请重点审查类型安全、接口定义、泛型使用等..."

PYTHON_REVIEW_PROMPT="你是 Python 专家。请重点审查 PEP 8、类型提示、异常处理等..."

GOLANG_REVIEW_PROMPT="你是 Go 专家。请重点审查并发安全、错误处理、接口设计等..."

RUST_REVIEW_PROMPT="你是 Rust 专家。请重点审查所有权、生命周期、借用检查等..."

# 2. 配置语言到提示词的映射
GITLAB_LANGUAGE_PROMPT_MAPPING=.ts=TYPESCRIPT_REVIEW_PROMPT,.tsx=TYPESCRIPT_REVIEW_PROMPT,.py=PYTHON_REVIEW_PROMPT,.go=GOLANG_REVIEW_PROMPT,.rs=RUST_REVIEW_PROMPT

# 3. 配置语言到 AI 的映射（可选）
GITLAB_LANGUAGE_AI_MAPPING=.ts=deepseek,.py=openai,.go=deepseek,.rs=claude
```

### 提示词模板变量

系统会自动替换以下变量：

| 变量 | 说明 | 示例 |
|------|------|------|
| `{filePath}` | 文件路径 | `src/services/user.service.ts` |
| `{changeType}` | 变更类型 | `新文件` 或 `修改` |
| `{fileExtension}` | 文件扩展名 | `.ts` |
| `{diffContent}` | 代码变更内容 | `+ const user = ...` |
| `{addedLines}` | 新增行数（简化模式） | `42` |
| `{deletedLines}` | 删除行数（简化模式） | `15` |
| `{fileSize}` | 文件大小（完整文件模式） | `500` |
| `{fileContent}` | 文件完整内容（完整文件模式） | `...` |

### 日志示例

启动时加载配置：

```
[INFO] 语言提示词映射: .ts -> TYPESCRIPT_REVIEW_PROMPT
[INFO] 语言提示词映射: .py -> PYTHON_REVIEW_PROMPT
[INFO] 语言提示词映射: .go -> GOLANG_REVIEW_PROMPT
```

审查时使用自定义提示词：

```
[INFO] 审查文件: src/service.ts
[INFO] 使用配置的 AI: .ts -> deepseek
[INFO] 使用自定义提示词: .ts
[INFO] 文件审查完成 (AI: deepseek): src/service.ts, 发现 4 个问题
```

## 5. 综合使用示例

### 场景 1: 多语言项目

```bash
# .env 配置

# AI 选择策略
GITLAB_LANGUAGE_AI_MAPPING=.ts=deepseek,.py=openai,.go=claude,.rs=claude

# 默认 AI
GITLAB_AI_PROVIDER=deepseek

# 自定义提示词（针对关键语言）
TYPESCRIPT_REVIEW_PROMPT="TypeScript 专家审查..."
PYTHON_REVIEW_PROMPT="Python 专家审查..."

GITLAB_LANGUAGE_PROMPT_MAPPING=.ts=TYPESCRIPT_REVIEW_PROMPT,.tsx=TYPESCRIPT_REVIEW_PROMPT,.py=PYTHON_REVIEW_PROMPT
```

**效果**:
- TypeScript 文件 → DeepSeek + TypeScript 专用提示词
- Python 文件 → OpenAI + Python 专用提示词
- Go 文件 → Claude + 默认提示词
- Rust 文件 → Claude + 默认提示词
- 其他文件 → DeepSeek + 默认提示词

### 场景 2: 成本优化

```bash
# 全部使用 DeepSeek（最便宜）
GITLAB_AI_PROVIDER=deepseek

# 特殊语言使用更强的 AI
GITLAB_LANGUAGE_AI_MAPPING=.rs=claude

# 不配置自定义提示词，使用默认模板
```

**效果**:
- 大部分文件使用 DeepSeek（成本低）
- Rust 文件使用 Claude（质量高）
- 总体成本控制在合理范围

### 场景 3: 质量优先

```bash
# 使用最好的 AI
GITLAB_AI_PROVIDER=claude

# 针对每种语言选择最佳 AI
GITLAB_LANGUAGE_AI_MAPPING=.ts=claude,.py=openai,.go=claude,.rs=claude,.swift=openai

# 为每种语言定制详细的审查规则
TYPESCRIPT_REVIEW_PROMPT="详细的 TypeScript 审查规则..."
PYTHON_REVIEW_PROMPT="详细的 Python 审查规则..."
# ... 更多语言

GITLAB_LANGUAGE_PROMPT_MAPPING=.ts=TYPESCRIPT_REVIEW_PROMPT,.py=PYTHON_REVIEW_PROMPT
```

**效果**:
- 每种语言使用最适合的 AI
- 每种语言使用专门定制的审查规则
- 审查质量最高

## 6. 最佳实践

### 1. 选择合适的 AI

| AI | 优势 | 适用场景 |
|---|---|---|
| DeepSeek | 性价比高，TypeScript/Vue 好 | 成本敏感，中国开发者 |
| OpenAI | 全面，Python/Swift 好 | 均衡需求 |
| Claude | 推理能力强，Rust 好 | 质量要求高 |
| Gemini | 均衡 | Google 生态 |

### 2. 自定义提示词建议

**好的提示词**:
```
你是 {语言} 专家。请审查以下代码，特别关注：
1. 具体的审查点 1
2. 具体的审查点 2
3. ...

文件路径: {filePath}
代码变更: ...

返回 JSON 数组格式...
```

**避免**:
- 过于笼统的描述
- 缺少具体的审查维度
- 忘记要求 JSON 格式输出

### 3. 配置分层策略

```bash
# 第 1 层: 默认策略（所有文件）
GITLAB_AI_PROVIDER=deepseek

# 第 2 层: 语言级别覆盖（特定语言）
GITLAB_LANGUAGE_AI_MAPPING=.rs=claude,.swift=openai

# 第 3 层: 提示词定制（关键语言）
GITLAB_LANGUAGE_PROMPT_MAPPING=.ts=TYPESCRIPT_REVIEW_PROMPT,.rs=RUST_REVIEW_PROMPT
```

### 4. 性能和成本平衡

| 策略 | 成本 | 质量 | 速度 |
|------|------|------|------|
| 全部 DeepSeek | ⭐ 最低 | ⭐⭐⭐ 良好 | ⭐⭐⭐⭐ 快 |
| 智能选择 | ⭐⭐ 中等 | ⭐⭐⭐⭐ 优秀 | ⭐⭐⭐ 中 |
| 全部 Claude | ⭐⭐⭐⭐ 高 | ⭐⭐⭐⭐⭐ 最佳 | ⭐⭐ 慢 |

## 7. 故障排查

### 问题 1: diff 为 null 但没有降级

**检查**:
```bash
# 查看日志
tail -f logs/app.log | grep "diff 为 null"
```

**可能原因**:
- GitLab Token 权限不足
- 网络问题导致 API 调用失败

### 问题 2: AI 选择不符合预期

**检查配置**:
```bash
# 查看启动日志
[INFO] 语言 AI 映射: .ts -> deepseek
```

**验证逻辑**:
```bash
# 查看审查日志
[INFO] 使用配置的 AI: .ts -> deepseek
[INFO] 自动选择 AI: .py -> openai (评分: 95)
```

### 问题 3: 自定义提示词未生效

**检查步骤**:
1. 确认环境变量已设置
2. 确认映射配置正确
3. 查看启动日志确认加载

```bash
# 应该看到
[INFO] 语言提示词映射: .ts -> TYPESCRIPT_REVIEW_PROMPT
```

## 8. 总结

### 核心改进

1. ✅ **解决 diff 为 null 问题**: 三层降级策略
2. ✅ **智能 AI 选择**: 根据语言能力自动选择
3. ✅ **灵活配置**: 支持语言级别的 AI 和提示词定制
4. ✅ **成本优化**: 可根据需求平衡成本和质量

### 功能对比

| 功能 | 基础版 | 高级版 |
|------|--------|--------|
| diff 为 null | ❌ 跳过 | ✅ 降级处理 |
| AI 选择 | 单一 AI | ✅ 智能选择 |
| 提示词 | 通用模板 | ✅ 语言定制 |
| 配置灵活性 | ⭐ | ⭐⭐⭐⭐⭐ |

---

**相关文档**:
- [GitLab 代码审查集成指南](./GITLAB_CODE_REVIEW_GUIDE.md)
- [快速参考](../GITLAB_QUICK_REFERENCE.md)

