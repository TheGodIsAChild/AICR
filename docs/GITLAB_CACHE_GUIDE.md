# GitLab 代码审查缓存功能指南

## 概述

为了避免重复审查相同的代码变更，系统实现了基于 MD5 指纹的缓存机制。当相同的代码 diff 再次被审查时，系统会直接返回缓存的审查结果，大幅提升审查速度并节省 AI API 调用成本。

## 核心特性

✅ **MD5 指纹识别**: 基于文件路径、diff 内容和 AI 提供商生成唯一指纹  
✅ **智能缓存**: 自动缓存所有审查结果  
✅ **LRU 策略**: 缓存满时自动驱逐最旧的项  
✅ **过期清理**: 自动清理过期缓存（默认 24 小时）  
✅ **统计信息**: 提供详细的缓存命中率和使用情况  
✅ **完全可配置**: 支持启用/禁用、大小限制、过期时间配置  

## 工作原理

### 1. 指纹计算

系统为每个审查请求生成唯一的 MD5 指纹：

```typescript
// 指纹 = MD5(文件路径 + AI提供商 + diff内容)
fingerprint = MD5(filePath + aiProvider + diffContent)

// 示例
fingerprint = MD5("src/service.ts:deepseek:+const user = ...")
// 结果: "a1b2c3d4e5f6..."
```

**指纹组成**:
- `filePath`: 文件路径（如 `src/service.ts`）
- `aiProvider`: AI 提供商（如 `deepseek`）
- `diffContent`: 代码变更内容

**为什么包含 AI 提供商？**
- 不同 AI 的审查结果可能不同
- 保证使用相同 AI 时才复用缓存

### 2. 缓存流程

```
开始审查文件
    ↓
计算 MD5 指纹
    ↓
检查缓存是否存在
    ↓
  存在？
  ├─ 是 → 验证是否过期
  │       ├─ 未过期 → 返回缓存结果（缓存命中）
  │       └─ 已过期 → 删除缓存，执行 AI 审查
  └─ 否 → 执行 AI 审查
           ↓
      保存结果到缓存
           ↓
      返回审查结果
```

### 3. 缓存策略

#### 完整审查模式
```typescript
// 使用完整的 diff 内容计算指纹
fingerprint = MD5(filePath + aiProvider + fullDiffContent)
```

#### 简化审查模式
```typescript
// 使用变更统计计算指纹
fingerprint = MD5(filePath + aiProvider + "修改:+42:-15")
```

## 配置选项

### 环境变量

```bash
# 是否启用缓存（默认: true）
GITLAB_REVIEW_CACHE_ENABLED=true

# 最大缓存数量（默认: 1000）
GITLAB_REVIEW_CACHE_SIZE=1000

# 缓存过期时间，单位毫秒（默认: 86400000 = 24小时）
GITLAB_REVIEW_CACHE_TTL=86400000
```

### 配置示例

#### 示例 1: 小型团队（默认配置）
```bash
GITLAB_REVIEW_CACHE_ENABLED=true
GITLAB_REVIEW_CACHE_SIZE=1000
GITLAB_REVIEW_CACHE_TTL=86400000  # 24 小时
```

#### 示例 2: 大型团队（增加缓存）
```bash
GITLAB_REVIEW_CACHE_ENABLED=true
GITLAB_REVIEW_CACHE_SIZE=5000      # 5000 个文件
GITLAB_REVIEW_CACHE_TTL=259200000  # 72 小时
```

#### 示例 3: 禁用缓存
```bash
GITLAB_REVIEW_CACHE_ENABLED=false
```

#### 示例 4: 短期缓存（快速迭代）
```bash
GITLAB_REVIEW_CACHE_ENABLED=true
GITLAB_REVIEW_CACHE_SIZE=500
GITLAB_REVIEW_CACHE_TTL=3600000    # 1 小时
```

## API 接口

### 1. 获取缓存统计

**请求**:
```http
GET /gitlab/webhook/cache/stats
Headers:
  x-gitlab-token: your-webhook-secret
```

**响应**:
```json
{
  "enabled": true,
  "size": 245,
  "maxSize": 1000,
  "ttl": 86400000,
  "entries": [
    {
      "filePath": "src/services/user.service.ts",
      "aiProvider": "deepseek",
      "hitCount": 3,
      "age": 3600000
    },
    {
      "filePath": "src/controllers/auth.controller.ts",
      "aiProvider": "openai",
      "hitCount": 1,
      "age": 7200000
    }
  ]
}
```

**字段说明**:
- `enabled`: 缓存是否启用
- `size`: 当前缓存项数量
- `maxSize`: 最大缓存数量
- `ttl`: 缓存过期时间（毫秒）
- `entries`: 缓存项列表
  - `filePath`: 文件路径
  - `aiProvider`: 使用的 AI
  - `hitCount`: 缓存命中次数
  - `age`: 缓存年龄（毫秒）

### 2. 清除缓存

**请求**:
```http
DELETE /gitlab/webhook/cache
Headers:
  x-gitlab-token: your-webhook-secret
```

**响应**:
```json
{
  "message": "缓存已清空"
}
```

## 使用场景

### 场景 1: 相同代码多次提交

**情况**: 开发者多次提交相同的代码变更

```bash
# 第一次提交
git commit -m "Fix typo"
# AI 审查: 2.5 秒

# 第二次提交（代码相同，只改了 commit message）
git commit --amend -m "Fix typo in user service"
# 缓存命中: 0.05 秒 ⚡
```

**效果**:
- 第一次: 调用 AI，耗时 2.5 秒
- 第二次: 使用缓存，耗时 0.05 秒
- **性能提升**: 50 倍

### 场景 2: 跨分支相同变更

**情况**: 不同分支包含相同的代码变更

```bash
# feature/user-auth 分支
MR #1: 修改 src/auth.ts (+const token = ...)
# AI 审查: 2.3 秒

# feature/user-profile 分支
MR #2: 相同修改 src/auth.ts (+const token = ...)
# 缓存命中: 0.05 秒 ⚡
```

### 场景 3: Rebase 或 Cherry-pick

**情况**: Rebase 或 cherry-pick 产生相同的 diff

```bash
# 原始 MR
MR #1: 包含 10 个文件修改
# AI 审查: 25 秒

# Rebase 后重新创建 MR
MR #2: 相同的 10 个文件修改
# 缓存命中: 0.5 秒 ⚡（10 个文件都命中）
```

**效果**:
- 第一次: 10 个文件 × 2.5 秒 = 25 秒
- 第二次: 10 个文件缓存命中 = 0.5 秒
- **性能提升**: 50 倍

### 场景 4: 团队共享审查结果

**情况**: 团队成员提交相似的代码模式

```bash
# 开发者 A 提交
MR #1: 实现用户登录（标准模式）
# AI 审查: 发现 3 个问题

# 开发者 B 提交（使用相同模式）
MR #2: 实现管理员登录（相同模式）
# 缓存命中: 快速反馈相同的问题
```

## 性能优化

### 缓存命中率

**公式**:
```
命中率 = (缓存命中次数 / 总审查次数) × 100%
```

**典型场景**:
- 活跃开发期: 30-50% 命中率
- 稳定维护期: 60-80% 命中率
- Rebase 密集期: 80-95% 命中率

### 成本节省

**示例计算**（DeepSeek）:

```
假设:
- 平均每次审查: 2000 tokens
- DeepSeek 成本: ¥0.001/1K tokens
- 每天审查: 100 个文件
- 缓存命中率: 50%

不使用缓存:
100 × 2 × ¥0.001 = ¥0.2/天 = ¥6/月

使用缓存:
50 × 2 × ¥0.001 = ¥0.1/天 = ¥3/月

节省: ¥3/月 = 50%
```

**年度节省**（100 人团队）:
```
每人每月节省: ¥3
团队年度节省: ¥3 × 100 × 12 = ¥3600
```

### 响应时间对比

| 场景 | 无缓存 | 有缓存（命中） | 提升 |
|------|--------|---------------|------|
| 单文件审查 | 2.5s | 0.05s | 50x |
| 10 文件 MR | 25s | 0.5s | 50x |
| 50 文件 MR | 125s | 2.5s | 50x |

## 日志示例

### 缓存未命中（首次审查）

```
[INFO] 审查文件: src/services/user.service.ts
[INFO] 自动选择 AI: .ts -> deepseek (评分: 95)
[INFO] 调用 AI: provider=deepseek, model=deepseek-chat
[INFO] AI 调用成功: tokens=1234, duration=2500ms
[INFO] 文件审查完成 (AI: deepseek): src/services/user.service.ts, 发现 2 个问题
[INFO] 缓存已保存: src/services/user.service.ts (缓存大小: 246/1000)
```

### 缓存命中

```
[INFO] 审查文件: src/services/user.service.ts
[INFO] 自动选择 AI: .ts -> deepseek (评分: 95)
[INFO] 使用缓存的审查结果: src/services/user.service.ts (指纹: a1b2c3d4...)
[INFO] 缓存命中: src/services/user.service.ts (命中 3 次)
```

### 缓存清理

```
[INFO] 清理过期缓存: 删除 25 条记录，剩余 220 条
[INFO] 缓存已满，驱逐最旧项: src/old-file.ts
```

## 最佳实践

### 1. 合理设置缓存大小

**建议公式**:
```
缓存大小 = 团队人数 × 平均每人每天修改文件数 × 保留天数

示例（10人团队）:
10 人 × 10 文件/天 × 7 天 = 700
建议设置: 1000 (留20%余量)
```

### 2. 选择合适的过期时间

| 团队类型 | 建议TTL | 原因 |
|---------|---------|------|
| 快速迭代 | 12 小时 | 代码变化快 |
| 稳定开发 | 24 小时 | 平衡性能和新鲜度 |
| 维护模式 | 72 小时 | 代码变化少 |

### 3. 监控缓存效率

**定期检查**:
```bash
# 每周检查一次缓存统计
curl -X GET http://localhost:3000/gitlab/webhook/cache/stats \
  -H "x-gitlab-token: your-token"
```

**关注指标**:
- 缓存使用率（size / maxSize）
- 平均命中次数
- 缓存年龄分布

### 4. 何时清除缓存

**应该清除缓存**:
- 更改审查规则或提示词后
- 切换 AI 提供商后
- 发现缓存结果不准确时
- 系统升级后

**清除方法**:
```bash
curl -X DELETE http://localhost:3000/gitlab/webhook/cache \
  -H "x-gitlab-token: your-token"
```

### 5. 缓存预热（可选）

如果有常见的代码模式，可以提前缓存：

```typescript
// 预热示例（通过 API 或脚本）
const commonPatterns = [
  { filePath: 'common-pattern-1.ts', diff: '...', ai: 'deepseek' },
  { filePath: 'common-pattern-2.ts', diff: '...', ai: 'deepseek' },
]

// 依次审查，自动缓存
for (const pattern of commonPatterns) {
  await reviewFile(pattern)
}
```

## 高级功能

### 缓存统计分析

使用缓存统计 API 分析使用情况：

```javascript
// 获取统计数据
const stats = await getCacheStats()

// 计算命中率
const totalHits = stats.entries.reduce((sum, e) => sum + e.hitCount, 0)
const avgHits = totalHits / stats.size
const hitRate = (avgHits / (avgHits + 1)) * 100

console.log(`缓存命中率: ${hitRate.toFixed(2)}%`)
console.log(`平均命中次数: ${avgHits.toFixed(2)}`)

// 找出最热门的文件
const hotFiles = stats.entries
  .sort((a, b) => b.hitCount - a.hitCount)
  .slice(0, 10)

console.log('最热门文件:', hotFiles)
```

### 自定义缓存策略

如果需要更复杂的缓存策略，可以扩展 `ReviewCacheService`:

```typescript
// 示例：基于项目的缓存
class ProjectScopedCache extends ReviewCacheService {
  calculateFingerprint(projectId: number, filePath: string, diff: string) {
    return MD5(`${projectId}:${filePath}:${diff}`)
  }
}
```

## 故障排查

### 问题 1: 缓存未生效

**症状**: 相同代码多次审查，速度没有提升

**检查**:
```bash
# 1. 确认缓存已启用
echo $GITLAB_REVIEW_CACHE_ENABLED  # 应该是 true

# 2. 查看日志
tail -f logs/app.log | grep "缓存"

# 3. 检查统计
curl /gitlab/webhook/cache/stats
```

**可能原因**:
- 缓存被禁用
- diff 内容略有不同（空格、换行）
- 使用了不同的 AI 提供商

### 问题 2: 内存占用过高

**症状**: 服务器内存使用率高

**解决方案**:
```bash
# 减小缓存大小
GITLAB_REVIEW_CACHE_SIZE=500

# 或清除缓存
curl -X DELETE /gitlab/webhook/cache
```

### 问题 3: 缓存结果过时

**症状**: 使用了旧的审查结果

**解决方案**:
```bash
# 1. 清除缓存
curl -X DELETE /gitlab/webhook/cache

# 2. 或减小 TTL
GITLAB_REVIEW_CACHE_TTL=3600000  # 1 小时
```

## 总结

### 核心优势

1. **性能提升**: 50 倍速度提升（缓存命中时）
2. **成本节省**: 50% API 调用成本
3. **用户体验**: 更快的审查反馈
4. **资源节约**: 减少 AI API 负载

### 推荐配置

```bash
# 中小型团队（< 50 人）
GITLAB_REVIEW_CACHE_ENABLED=true
GITLAB_REVIEW_CACHE_SIZE=1000
GITLAB_REVIEW_CACHE_TTL=86400000  # 24 小时

# 大型团队（> 50 人）
GITLAB_REVIEW_CACHE_ENABLED=true
GITLAB_REVIEW_CACHE_SIZE=5000
GITLAB_REVIEW_CACHE_TTL=259200000  # 72 小时
```

### 下一步

1. ✅ 配置缓存参数
2. ✅ 监控缓存效率
3. ✅ 根据使用情况调整
4. ✅ 定期清理过期缓存

---

**相关文档**:
- [GitLab 代码审查指南](./GITLAB_CODE_REVIEW_GUIDE.md)
- [高级功能指南](./GITLAB_ADVANCED_FEATURES.md)
- [快速参考](../GITLAB_QUICK_REFERENCE.md)

