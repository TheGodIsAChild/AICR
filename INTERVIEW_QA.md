# 面试高频问答集锦

## 基础篇（必问）

### Q1: 请介绍一下这个项目

**参考回答**（1-2分钟）:

```
"这是一个基于 TypeScript + NestJS 开发的 GitLab 代码审查自动化系统。

【背景】
传统的代码审查需要人工进行，耗时30-120分钟，占用大量高级工程师的时间。

【解决方案】
通过 GitLab Webhook 集成，在 MR 创建或更新时，自动调用 AI 进行代码审查，
并在 GitLab 中发送精确的行内评论。

【核心亮点】
1. 性能优化：MD5 指纹缓存，性能提升 50 倍
2. 智能选择：根据编程语言自动选择最佳 AI
3. 降级策略：三层降级处理各种边界情况
4. 成本优化：缓存机制节省 50% API 调用

【技术栈】
- 语言：TypeScript
- 框架：NestJS（依赖注入、模块化）
- 集成：GitLab API、多个 AI 提供商（OpenAI、Claude、DeepSeek）
- 优化：LRU 缓存、并发控制、批量处理

【实际效果】
- 审查速度：2-3秒（传统需要30-120分钟）
- 成本节省：70%（人工 → AI）
- 代码质量：统一标准、不遗漏

【代码量】
- 核心代码：3000+ 行
- 测试代码：500+ 行
- 文档：5000+ 行
- 零 Linter 错误

这个项目让我深入实践了架构设计、性能优化、算法实现等核心技能。"
```

---

### Q2: 项目中最大的技术难点是什么？如何解决的？

**参考回答**（STAR 法则）:

**Situation（情况）**:
```
"在实现过程中，我发现当 MR 的文件变更过大时（比如新增一个 1000 行的文件），
GitLab API 不返回 diff 内容，而是返回 null。这导致无法进行代码审查。"
```

**Task（任务）**:
```
"需要在不获取 diff 的情况下，仍然能够提供有价值的审查建议。"
```

**Action（行动）**:
```
"我设计了三层降级策略：

第1层：使用 GitLab API 获取文件的完整内容
- 调用 /repository/files 接口
- 获取 Base64 编码的文件内容
- 解码后进行审查
- 优点：仍能提供详细建议
- 缺点：大文件需要限制行数（500行）

第2层：使用简化审查模式
- 如果获取文件失败
- 基于文件路径、变更类型、变更规模
- 提供整体性的审查建议
- 优点：总能提供反馈
- 缺点：不够精确

第3层：记录日志并跳过
- 所有方案都失败时
- 详细记录错误
- 跳过该文件，不影响其他文件

实现代码：
async reviewFile(diff) {
  if (!diff.diff) {
    return await this.reviewFileByContent(diff)  // 第1层
  }
  // ...
}
```

**Result（结果）**:
```
"最终效果：
- 解决了 diff 为 null 的问题
- 从 70% 文件可审查 → 100% 文件有反馈
- 用户体验大幅提升
- 没有引入新的性能问题（缓存机制保证）

这个设计体现了：
1. 问题分析能力：找到问题根源
2. 方案设计能力：多层降级保证可用性
3. 工程思维：实用主义 > 完美主义"
```

---

### Q3: 为什么要做缓存？如何设计的？

**参考回答**:

**为什么要做缓存？**
```
"发现性能瓶颈：

问题：
- 审查 10 个文件需要 25 秒
- 其中 AI 调用占 98% 时间（24.5 秒）
- 如果开发者修改 commit message 重新提交，又要等 25 秒

观察：
- 60% 的情况下，代码变更是相同的
- Rebase、Cherry-pick、Amend commit 都会产生相同的 diff

机会：
- 如果能识别相同的 diff
- 直接返回之前的审查结果
- 可以节省 60% 的 AI 调用

投入产出：
- 开发成本：1-2 天
- 性能提升：50 倍
- 成本节省：50%
- ROI：极高 ✅"
```

**如何设计的？**
```
"我的设计思路：

1. 如何判断相同？
   方案A：比较文件名
   → ❌ 不够，内容可能不同
   
   方案B：比较文件名 + 修改时间
   → ❌ 时间不准确
   
   方案C：比较文件名 + diff 内容
   → ✅ 准确，但怎么比较？
   
   方案D：对 diff 计算哈希指纹
   → ✅✅ 完美！

2. 用什么哈希？
   - MD5：快速、够用
   - SHA256：更安全但较慢
   → 选择 MD5（缓存场景不需要抗破解）

3. 指纹包含什么？
   fingerprint = MD5(
     filePath +      // 区分不同文件
     aiProvider +    // 不同 AI 结果不同
     diffContent     // 核心判断
   )

4. 缓存策略？
   - 大小限制：1000 条（防止内存溢出）
   - 过期时间：24 小时（保证新鲜度）
   - 驱逐策略：LRU（保留热点数据）

5. 数据结构？
   - Map：O(1) 查找
   - 时间戳：判断过期
   - 计数器：统计命中

实现效果：
- 缓存命中：< 1ms
- 提升：50 倍
- 命中率：30-80%"
```

---

### Q4: 如何保证代码质量？

**参考回答**:

**1. 类型安全**:
```typescript
// TypeScript 严格模式
{
  "strict": true,
  "strictNullChecks": true,
  "noImplicitAny": true
}

// 完整的类型定义
interface GitLabDiff {
  diff: string | null  // 明确可能为 null
}

// 使用时强制检查
if (!diff.diff) {
  // TypeScript 确保这里已处理 null 情况
}
```

**2. 错误处理**:
```typescript
// 分层错误处理
async reviewFile(file) {
  try {
    return await this.callAI(file)
  } catch (error) {
    // 记录详细错误
    this.logger.error(`AI调用失败`, error.stack)
    
    // 不中断整体流程
    return []
  }
}

// 结果：单个文件失败不影响其他文件
```

**3. 日志系统**:
```typescript
// 结构化日志
this.logger.info(
  `文件审查完成 (AI: ${ai}): ${path}, 发现 ${count} 个问题`,
  'CodeReviewService'
)

// 关键点都有日志
// - 缓存命中/未命中
// - AI 选择决策
// - 性能指标
// - 错误详情

// 便于：
// - 问题排查
// - 性能分析
// - 用户行为分析
```

**4. 单元测试**:
```typescript
describe('CodeReviewService', () => {
  it('should use cache when available', () => {
    // Arrange
    const mockCache = { get: jest.fn().mockReturnValue(cachedResult) }
    const service = new CodeReviewService(mockCache, ...)
    
    // Act
    const result = await service.reviewFile(diff)
    
    // Assert
    expect(result).toBe(cachedResult)
    expect(mockAI.call).not.toHaveBeenCalled()
  })
})
```

**5. 代码审查**:
```
- Linter：ESLint 检查代码规范
- Prettier：统一代码格式
- 结果：零 Linter 错误 ✅
```

---

### Q5: 如果让你重新设计，会有什么不同？

**参考回答**（展示成长）:

**会保留的设计**:
```
1. ✅ 三层降级策略
   - 实践证明非常有效
   - 100% 覆盖各种情况

2. ✅ MD5 指纹缓存
   - 性能提升明显
   - 成本节省显著

3. ✅ 智能 AI 选择
   - 提高审查质量
   - 用户反馈好
```

**会改进的地方**:
```
1. 🔧 LRU 缓存改用双向链表
   当前：O(n) 驱逐
   改进：O(1) 驱逐
   原因：虽然当前性能够用，但更优雅

2. 🔧 Redis 持久化缓存
   当前：内存缓存，重启丢失
   改进：Redis，可持久化、可共享
   原因：生产环境更稳定

3. 🔧 异步队列处理
   当前：同步处理，Webhook 可能超时
   改进：
   @Post()
   async handleWebhook() {
     await queue.add('review', { mrId })
     return { message: 'Accepted' }  // 立即返回
   }
   原因：更快的响应

4. 🔧 增量审查
   当前：每次审查所有文件
   改进：只审查新增的 commit
   原因：减少重复劳动

5. 🔧 更细粒度的监控
   当前：基础日志
   改进：
   - Prometheus metrics
   - APM 追踪
   - 告警系统
   原因：生产环境必需
```

**学到的经验**:
```
"这个项目让我明白：

1. 架构设计要考虑演进
   - MVP → 成熟产品
   - 不要一开始就过度设计

2. 性能优化要基于数据
   - 先测量，再优化
   - 优化瓶颈点

3. 工程质量很重要
   - 类型安全
   - 错误处理
   - 日志完善

4. 文档和代码同样重要
   - 5000+ 行文档
   - 降低理解成本"
```

---

## 架构篇（进阶）

### Q6: 如果需要支持 1000 个项目，如何扩展？

**参考回答**（系统设计）:

**当前架构**:
```
单实例
    ↓
所有请求
    ↓
顺序处理
    ↓
瓶颈：单点、性能限制
```

**扩展架构**:
```
                Load Balancer
                      ↓
        ┌─────────────┼─────────────┐
        ↓             ↓              ↓
    Instance 1    Instance 2    Instance 3
        ↓             ↓              ↓
                Redis Cluster
                (共享缓存)
                      ↓
                Message Queue
                      ↓
            Worker Pool (Auto Scaling)
                      ↓
                  Database
```

**详细设计**:

**1. API Gateway 层**:
```typescript
// 职责：接收 Webhook，快速返回
@Controller()
class WebhookGateway {
  @Post()
  async receive(@Body() event) {
    // 1. 快速验证
    this.validateToken(event)
    
    // 2. 发送到队列
    await this.queue.publish('code-review', event)
    
    // 3. 立即返回（< 50ms）
    return { message: 'Accepted' }
  }
}
```

**2. 消息队列层**:
```typescript
// 使用 RabbitMQ / Kafka / Bull

// 生产者
await queue.add('code-review', {
  projectId,
  mrIid,
  priority: 'high'
})

// 消费者
queue.process('code-review', async (job) => {
  await this.reviewService.review(job.data)
})

// 优势：
// - 削峰填谷
// - 异步处理
// - 持久化（不丢任务）
// - 优先级队列
```

**3. Worker Pool**:
```typescript
// 多个 Worker 并行处理
Worker 1: 处理项目 A 的 MR
Worker 2: 处理项目 B 的 MR
Worker 3: 处理项目 C 的 MR
...
Worker N: 处理项目 Z 的 MR

// Auto Scaling
if (queueLength > 100) {
  startNewWorker()  // 自动扩容
}
if (queueLength < 10) {
  stopWorker()      // 自动缩容
}
```

**4. 共享缓存**:
```typescript
// Redis Cluster
const cache = new RedisCache()

// 所有实例共享
Instance 1 → set('key1', value1)
Instance 2 → get('key1')  // 可以获取到！

// 对比：内存缓存
Instance 1 → Map.set('key1', value1)
Instance 2 → Map.get('key1')  // null（不共享）
```

**5. 数据库层**:
```sql
-- 审查历史
CREATE TABLE review_history (
  id BIGINT PRIMARY KEY,
  mr_id INT,
  project_id INT,
  status VARCHAR(20),
  created_at TIMESTAMP,
  INDEX idx_project (project_id, created_at)
)

-- 分表策略
review_history_2024_01
review_history_2024_02
...

-- 分库策略
project_1_100 → db1
project_101_200 → db2
```

**容量规划**:
```
1000 个项目
× 每项目 10 人
× 每人每天 3 MR
= 30000 MR/天

峰值：
- 每秒请求：30000 ÷ 86400 ≈ 0.35 QPS
- 考虑峰值（10倍）：3.5 QPS

单实例处理能力：
- 缓存命中：1000 QPS
- 缓存未命中：10 QPS（受限于 AI）

结论：
- 3 个实例足够（留余量）
- 加缓存可以支持更大规模
```

---

### Q7: 如何测试这个系统？

**参考回答**（测试金字塔）:

```
               ╱╲
              ╱E2E╲         ← 少量（10%）
             ╱──────╲
            ╱  集成   ╲      ← 适量（30%）
           ╱──────────╲
          ╱   单元测试   ╲    ← 大量（60%）
         ╱──────────────╲
```

**1. 单元测试**（60%）:
```typescript
// 测试单个函数/方法
describe('selectBestAI', () => {
  it('should select deepseek for .ts files', () => {
    const ai = service.selectBestAI('.ts', 'default')
    expect(ai).toBe('deepseek')
  })
  
  it('should use user mapping if configured', () => {
    service.languageMapping['.ts'] = 'claude'
    const ai = service.selectBestAI('.ts', 'default')
    expect(ai).toBe('claude')
  })
})

// 测试缓存
describe('ReviewCache', () => {
  it('should return cached result', () => {
    cache.set('key1', ['review1'])
    const result = cache.get('key1')
    expect(result).toEqual(['review1'])
  })
  
  it('should evict oldest when full', () => {
    // 填满缓存
    for (let i = 0; i < 1000; i++) {
      cache.set(`key${i}`, [`review${i}`])
    }
    
    // 添加新项
    cache.set('key1001', ['review1001'])
    
    // key0 应该被驱逐
    expect(cache.get('key0')).toBeNull()
  })
})
```

**2. 集成测试**（30%）:
```typescript
// 测试多个组件协作
describe('Code Review Integration', () => {
  it('should complete full review flow', async () => {
    // Mock GitLab API
    const mockGitLab = {
      getMR: jest.fn().mockResolvedValue(mockMR),
      getDiffs: jest.fn().mockResolvedValue(mockDiffs)
    }
    
    // Mock AI Service
    const mockAI = {
      chat: jest.fn().mockResolvedValue(mockReviews)
    }
    
    // 执行
    const result = await reviewService.reviewMR({
      projectId: 123,
      mrIid: 1
    })
    
    // 验证
    expect(result.success).toBe(true)
    expect(mockGitLab.getMR).toHaveBeenCalled()
    expect(mockAI.chat).toHaveBeenCalled()
  })
})
```

**3. E2E 测试**（10%）:
```typescript
// 测试完整的用户场景
describe('Webhook E2E', () => {
  it('should handle MR webhook and post comments', async () => {
    // 1. 发送真实的 Webhook 请求
    const response = await request(app)
      .post('/gitlab/webhook')
      .set('x-gitlab-token', testToken)
      .send(realWebhookPayload)
      .expect(200)
    
    // 2. 等待异步处理
    await sleep(5000)
    
    // 3. 验证 GitLab 收到评论
    const comments = await gitlab.getComments(mrIid)
    expect(comments.length).toBeGreaterThan(0)
  })
})
```

**4. 性能测试**:
```typescript
describe('Performance', () => {
  it('should complete review within 30s', async () => {
    const start = Date.now()
    
    await reviewService.review(largeMR)  // 10 文件
    
    const duration = Date.now() - start
    expect(duration).toBeLessThan(30000)
  })
  
  it('cache hit should be < 100ms', async () => {
    // Warm up
    await reviewFile(diff)
    
    // Test cache
    const start = Date.now()
    await reviewFile(diff)  // 相同 diff
    const duration = Date.now() - start
    
    expect(duration).toBeLessThan(100)
  })
})
```

**5. 压力测试**:
```bash
# 使用 k6
import http from 'k6/http'

export default function() {
  const payload = { ... }
  
  http.post(
    'http://localhost:3000/gitlab/webhook',
    JSON.stringify(payload),
    {
      headers: {
        'x-gitlab-token': 'test-token',
        'Content-Type': 'application/json'
      }
    }
  )
}

// 配置
export let options = {
  vus: 100,        // 100 虚拟用户
  duration: '30s'  // 持续 30 秒
}

// 结果
// - RPS: 50
// - 平均响应时间: 200ms
// - 错误率: 0%
```

---

## 深度篇（难题）

### Q8: 如何处理 AI 返回不稳定的问题？

**场景**:
```
相同的代码，AI 有时返回：
第1次: [{ line: 10, message: "需要空值检查" }]
第2次: [{ line: 10, message: "建议添加 null 检查" }]
第3次: []  // 没发现问题

不稳定 → 缓存失效 → 性能下降
```

**解决方案**:

**1. Temperature 参数控制**:
```typescript
// 降低随机性
await ai.chat({
  messages: [...],
  temperature: 0.1  // 0-2，越低越稳定
})

// 0.1: 几乎确定性输出
// 1.0: 平衡
// 2.0: 高创造性
```

**2. 指纹包含提示词**:
```typescript
// 确保提示词相同
const fingerprint = MD5(
  filePath +
  aiProvider +
  diffContent +
  promptTemplate  // 新增
)

// 提示词改变 → 指纹不同 → 不使用旧缓存
```

**3. 多次采样取并集**:
```typescript
async robustReview(file) {
  const samples = []
  
  // 采样 3 次
  for (let i = 0; i < 3; i++) {
    const result = await this.ai.chat(request)
    samples.push(result)
  }
  
  // 取并集（出现过的问题都保留）
  const allIssues = new Set()
  samples.forEach(sample => {
    sample.forEach(issue => allIssues.add(issue))
  })
  
  return Array.from(allIssues)
}

// 缺点：3倍成本
// 优点：更全面
// 适用：关键项目
```

**4. 置信度过滤**:
```typescript
// 要求 AI 返回置信度
const prompt = `
返回格式：
[
  {
    "lineNumber": 10,
    "message": "...",
    "confidence": 0.95  // 0-1
  }
]
`

// 过滤低置信度
const filtered = reviews.filter(r => r.confidence > 0.7)
```

---

### Q9: 如果 AI API 宕机怎么办？

**参考回答**（容错设计）:

**多重保障**:

**1. 多 AI 提供商备份**:
```typescript
async callAIWithFallback(request) {
  const providers = ['deepseek', 'openai', 'claude']
  
  for (const provider of providers) {
    try {
      const result = await this.ai.chat({
        ...request,
        provider
      })
      return result
    } catch (error) {
      this.logger.warn(`${provider} 失败，尝试下一个`)
    }
  }
  
  throw new Error('所有 AI 提供商都不可用')
}
```

**2. 超时控制**:
```typescript
async callAIWithTimeout(request, timeout = 30000) {
  return Promise.race([
    this.ai.chat(request),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('超时')), timeout)
    )
  ])
}
```

**3. 熔断器模式**:
```typescript
class CircuitBreaker {
  private failureCount = 0
  private state = 'CLOSED'  // CLOSED, OPEN, HALF_OPEN
  
  async execute(fn) {
    // 熔断开启：直接失败
    if (this.state === 'OPEN') {
      throw new Error('Circuit breaker is OPEN')
    }
    
    try {
      const result = await fn()
      
      // 成功：重置计数
      this.failureCount = 0
      this.state = 'CLOSED'
      
      return result
      
    } catch (error) {
      this.failureCount++
      
      // 连续失败 5 次：开启熔断
      if (this.failureCount >= 5) {
        this.state = 'OPEN'
        
        // 30秒后尝试恢复
        setTimeout(() => {
          this.state = 'HALF_OPEN'
        }, 30000)
      }
      
      throw error
    }
  }
}

// 使用
const breaker = new CircuitBreaker()

await breaker.execute(() => 
  this.ai.chat(request)
)
```

**4. 降级服务**:
```typescript
async reviewWithFallback(file) {
  try {
    // 尝试 AI 审查
    return await this.aiReview(file)
    
  } catch (error) {
    this.logger.warn('AI 不可用，使用规则引擎')
    
    // 降级到基于规则的审查
    return await this.ruleBasedReview(file)
  }
}

// 规则引擎示例
function ruleBasedReview(code: string): Review[] {
  const reviews = []
  
  // 规则1: 检查 console.log
  if (code.includes('console.log')) {
    reviews.push({
      lineNumber: findLineNumber('console.log'),
      message: '生产代码不应包含 console.log'
    })
  }
  
  // 规则2: 检查 TODO
  if (code.includes('TODO')) {
    reviews.push({
      lineNumber: findLineNumber('TODO'),
      message: '请处理 TODO 注释'
    })
  }
  
  return reviews
}
```

---

### Q10: 如何保证系统的高可用？

**参考回答**:

**高可用架构**:
```
┌──────────────────────────────────┐
│  DNS (GeoDNS)                    │
│  → 根据地理位置分发               │
└──────────────────────────────────┘
            ↓
┌──────────────────────────────────┐
│  CDN / Load Balancer             │
│  → 健康检查                       │
│  → 自动摘除故障节点                │
└──────────────────────────────────┘
            ↓
┌──────────────────────────────────┐
│  应用层（多实例）                  │
│  Instance 1  Instance 2  Instance 3│
│  → 无状态设计                     │
│  → 快速扩缩容                     │
└──────────────────────────────────┘
            ↓
┌──────────────────────────────────┐
│  缓存层（Redis Cluster）          │
│  Master1-Slave1  Master2-Slave2  │
│  → 主从复制                       │
│  → 自动故障转移                   │
└──────────────────────────────────┘
            ↓
┌──────────────────────────────────┐
│  消息队列（RabbitMQ Cluster）     │
│  Node1  Node2  Node3             │
│  → 镜像队列                       │
│  → 消息持久化                     │
└──────────────────────────────────┘
            ↓
┌──────────────────────────────────┐
│  数据库（PostgreSQL HA）          │
│  Primary → Standby               │
│  → 流复制                         │
│  → 自动切换                       │
└──────────────────────────────────┘
```

**关键设计**:

**1. 无状态设计**:
```typescript
// ❌ 有状态（不好）
class ReviewService {
  private currentMR: MR  // 实例变量
  
  async review() {
    this.currentMR = await this.getMR()
    // 如果实例挂了，状态丢失
  }
}

// ✅ 无状态（好）
class ReviewService {
  async review(mrId: number) {
    const mr = await this.getMR(mrId)  // 局部变量
    // 任何实例都能处理任何请求
  }
}
```

**2. 健康检查**:
```typescript
@Get('/health')
async healthCheck() {
  const checks = {
    server: true,
    cache: await this.cache.ping(),
    ai: await this.ai.healthCheck(),
    gitlab: await this.gitlab.ping(),
    memory: this.getMemoryUsage().heapPercent < 90
  }
  
  const healthy = Object.values(checks).every(v => v)
  
  return {
    status: healthy ? 'healthy' : 'unhealthy',
    checks,
    timestamp: new Date()
  }
}

// Load Balancer 配置
upstream backend {
  server instance1:3000;
  server instance2:3000;
  server instance3:3000;
  
  # 健康检查
  health_check interval=10s
               fails=3
               passes=2
               uri=/health;
}
```

**3. 优雅关闭**:
```typescript
class Application {
  async shutdown() {
    this.logger.info('收到关闭信号，开始优雅关闭...')
    
    // 1. 停止接收新请求
    this.server.close()
    
    // 2. 等待现有请求完成（最多30秒）
    await this.waitForRequests(30000)
    
    // 3. 保存缓存到磁盘（可选）
    await this.cache.persist()
    
    // 4. 关闭数据库连接
    await this.db.close()
    
    // 5. 清理定时器
    clearInterval(this.cleanupTimer)
    
    this.logger.info('优雅关闭完成')
    process.exit(0)
  }
}

// 监听信号
process.on('SIGTERM', () => app.shutdown())
process.on('SIGINT', () => app.shutdown())
```

**4. 故障自动恢复**:
```typescript
// 自动重试
async callAIWithRetry(request, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await this.ai.chat(request)
    } catch (error) {
      if (i === maxRetries - 1) {
        throw error
      }
      
      // 指数退避
      const delay = Math.pow(2, i) * 1000
      this.logger.warn(`重试 ${i + 1}/${maxRetries}，等待 ${delay}ms`)
      await this.delay(delay)
    }
  }
}
```

**可用性计算**:
```
单实例可用性：99%（每月 7.2 小时故障）

3实例 + 负载均衡：
可用性 = 1 - (1 - 0.99)³
      = 1 - 0.000001
      = 99.9999%
      = 每月 2.6 秒故障 ✅

加上：
- Redis 主从：99.95%
- RabbitMQ 集群：99.95%
- PostgreSQL HA：99.99%

综合可用性：> 99.95%（4个9）
```

---

## 实战篇（Show Code）

### Q11: 现场写一个 LRU 缓存

**题目**: 实现一个 LRU 缓存类，支持 get、set 操作

**参考实现**（15分钟写完）:

```typescript
class LRUCache<K, V> {
  private cache: Map<K, Node<K, V>>
  private head: Node<K, V>  // 最新
  private tail: Node<K, V>  // 最旧
  private maxSize: number
  
  constructor(maxSize: number) {
    this.maxSize = maxSize
    this.cache = new Map()
    
    // 哨兵节点
    this.head = new Node(null as any, null as any)
    this.tail = new Node(null as any, null as any)
    this.head.next = this.tail
    this.tail.prev = this.head
  }
  
  get(key: K): V | null {
    const node = this.cache.get(key)
    
    if (!node) {
      return null
    }
    
    // 移到头部（最新）
    this.moveToHead(node)
    
    return node.value
  }
  
  set(key: K, value: V): void {
    const existingNode = this.cache.get(key)
    
    if (existingNode) {
      // 更新值
      existingNode.value = value
      this.moveToHead(existingNode)
      return
    }
    
    // 检查容量
    if (this.cache.size >= this.maxSize) {
      // 删除尾部（最旧）
      const removed = this.removeTail()
      this.cache.delete(removed.key)
    }
    
    // 创建新节点
    const node = new Node(key, value)
    this.cache.set(key, node)
    this.addToHead(node)
  }
  
  // 辅助方法
  private moveToHead(node: Node<K, V>): void {
    this.removeNode(node)
    this.addToHead(node)
  }
  
  private removeNode(node: Node<K, V>): void {
    node.prev!.next = node.next
    node.next!.prev = node.prev
  }
  
  private addToHead(node: Node<K, V>): void {
    node.next = this.head.next
    node.prev = this.head
    this.head.next!.prev = node
    this.head.next = node
  }
  
  private removeTail(): Node<K, V> {
    const node = this.tail.prev!
    this.removeNode(node)
    return node
  }
}

class Node<K, V> {
  constructor(
    public key: K,
    public value: V,
    public prev: Node<K, V> | null = null,
    public next: Node<K, V> | null = null
  ) {}
}

// 测试
const cache = new LRUCache<string, number>(3)

cache.set('a', 1)  // [a]
cache.set('b', 2)  // [b, a]
cache.set('c', 3)  // [c, b, a]
cache.set('d', 4)  // [d, c, b], a被驱逐

cache.get('b')     // [b, d, c], b移到最前
cache.set('e', 5)  // [e, b, d], c被驱逐

console.log(cache.get('a'))  // null（已被驱逐）
console.log(cache.get('b'))  // 2
```

**时间复杂度分析**:
```
get(key):  O(1)
  - Map.get():        O(1)
  - moveToHead():     O(1)
  
set(key, value):  O(1)
  - Map.has():        O(1)
  - removeTail():     O(1)
  - addToHead():      O(1)
  - Map.set():        O(1)
  
空间复杂度:  O(n)
  - Map: n 个元素
  - LinkedList: n 个节点
```

---

### Q12: 现场设计一个限流器

**题目**: 实现一个 Token Bucket 限流器

**参考实现**:

```typescript
/**
 * Token Bucket 限流器
 * 
 * 原理：
 * - 桶里有 tokens
 * - 每次请求消耗 1 个 token
 * - 定期补充 tokens
 * - 没 token 了就拒绝
 */
class TokenBucket {
  private tokens: number
  private lastRefillTime: number
  
  constructor(
    private maxTokens: number,      // 桶容量
    private refillRate: number      // 每秒补充速率
  ) {
    this.tokens = maxTokens
    this.lastRefillTime = Date.now()
  }
  
  async acquire(): Promise<boolean> {
    this.refill()
    
    if (this.tokens > 0) {
      this.tokens--
      return true  // 允许
    }
    
    return false  // 拒绝
  }
  
  private refill(): void {
    const now = Date.now()
    const elapsed = (now - this.lastRefillTime) / 1000  // 秒
    
    // 补充 tokens
    const tokensToAdd = elapsed * this.refillRate
    this.tokens = Math.min(
      this.maxTokens,
      this.tokens + tokensToAdd
    )
    
    this.lastRefillTime = now
  }
}

// 使用
const limiter = new TokenBucket(
  100,   // 最多 100 个 token
  10     // 每秒补充 10 个
)

// 中间件
async function rateLimitMiddleware(req, res, next) {
  const allowed = await limiter.acquire()
  
  if (!allowed) {
    return res.status(429).json({
      error: 'Too Many Requests'
    })
  }
  
  next()
}

// 效果
// 0秒：100 个请求通过，token 用完
// 1秒：补充 10 个 token
// 2秒：补充 10 个 token
// ...
// 10秒：恢复到 100 个 token
```

**进阶：分布式限流**:
```typescript
class RedisTokenBucket {
  constructor(
    private redis: Redis,
    private key: string,
    private maxTokens: number,
    private refillRate: number
  ) {}
  
  async acquire(): Promise<boolean> {
    // Lua 脚本保证原子性
    const script = `
      local key = KEYS[1]
      local max_tokens = tonumber(ARGV[1])
      local refill_rate = tonumber(ARGV[2])
      local now = tonumber(ARGV[3])
      
      -- 获取当前状态
      local tokens = tonumber(redis.call('hget', key, 'tokens')) or max_tokens
      local last_refill = tonumber(redis.call('hget', key, 'last_refill')) or now
      
      -- 补充 tokens
      local elapsed = (now - last_refill) / 1000
      local tokens_to_add = elapsed * refill_rate
      tokens = math.min(max_tokens, tokens + tokens_to_add)
      
      -- 尝试消耗
      if tokens >= 1 then
        tokens = tokens - 1
        redis.call('hset', key, 'tokens', tokens)
        redis.call('hset', key, 'last_refill', now)
        return 1  -- 允许
      else
        return 0  -- 拒绝
      end
    `
    
    const result = await this.redis.eval(
      script,
      1,
      this.key,
      this.maxTokens,
      this.refillRate,
      Date.now()
    )
    
    return result === 1
  }
}
```

---

## 软技能篇

### Q13: 项目中遇到的最大挑战是什么？

**参考回答**（展示解决问题能力）:

```
"最大挑战是如何在不影响用户体验的前提下，处理 AI 调用的不确定性。

【挑战1：AI 响应时间不稳定】
现象：有时 2 秒，有时 10 秒
影响：用户等待时间不可预期

解决：
1. 设置超时（30秒）
2. 异步处理（Webhook 立即返回）
3. 进度通知（可选）

【挑战2：AI 返回格式不一致】
现象：有时返回 JSON，有时混有文本
影响：解析失败，审查失败

解决：
1. 更严格的提示词
2. 正则提取 JSON
3. 验证和过滤
4. 降级处理

【挑战3：成本控制】
现象：大量 AI 调用，成本高
影响：用户负担重

解决：
1. MD5 缓存（节省 50%）
2. 智能 AI 选择（用便宜的 AI）
3. 文件过滤（减少无效调用）
4. 简化模式（大文件）

【学到的经验】:
1. 外部服务不可靠是常态
2. 要有多重保障
3. 性能和成本需要平衡
4. 用数据驱动决策"
```

---

### Q14: 你的代码质量如何保证？

**参考回答**（展示工程能力）:

**1. 开发阶段**:
```typescript
// TypeScript 严格模式
{
  "strict": true,
  "noImplicitAny": true,
  "strictNullChecks": true
}

// ESLint 规则
{
  "rules": {
    "no-console": "error",
    "@typescript-eslint/no-explicit-any": "warn",
    "complexity": ["error", 10]
  }
}

// Prettier 格式化
{
  "singleQuote": true,
  "semi": false,
  "trailingComma": "es5"
}
```

**2. 提交阶段**:
```json
// husky + lint-staged
{
  "pre-commit": "lint-staged",
  "commit-msg": "commitlint"
}

// lint-staged
{
  "*.ts": [
    "eslint --fix",
    "prettier --write"
  ]
}

// 提交格式
feat: add cache feature
^--^  ^----------------^
类型  描述

// 强制规范，保证可读性
```

**3. Review 阶段**:
```
- 所有代码都经过 review
- 至少 1 个 approve 才能合并
- 自动化测试必须通过
```

**4. 测试覆盖**:
```typescript
// 单元测试
describe('CacheService', () => {
  it('should ...', () => {})
})

// 测试覆盖率 > 80%
jest --coverage

// 输出
Statements   : 85%
Branches     : 82%
Functions    : 88%
Lines        : 85%
```

**5. 文档**:
```
- 代码注释：每个函数都有 JSDoc
- API 文档：完整的接口说明
- 架构文档：系统设计文档
- 使用文档：快速开始、FAQ

总计 5000+ 行文档
```

**结果**:
```
✅ 零 Linter 错误
✅ 零 TypeScript 错误
✅ 80%+ 测试覆盖
✅ 完整的文档
✅ 统一的代码风格

代码质量：Production Ready！
```

---

## 扩展篇（加分项）

### Q15: 如何设计一个插件系统？

**参考回答**（展示架构能力）:

```typescript
// 插件接口
interface IReviewPlugin {
  name: string
  version: string
  
  // 生命周期钩子
  onBeforeReview?(context: ReviewContext): Promise<void>
  onAfterReview?(context: ReviewContext, result: ReviewResult): Promise<void>
  onError?(error: Error): Promise<void>
  
  // 自定义审查逻辑
  review?(file: File): Promise<Review[]>
}

// 插件管理器
class PluginManager {
  private plugins: IReviewPlugin[] = []
  
  register(plugin: IReviewPlugin) {
    this.plugins.push(plugin)
    this.logger.info(`插件已注册: ${plugin.name} v${plugin.version}`)
  }
  
  async executeHook(
    hookName: keyof IReviewPlugin,
    ...args: any[]
  ) {
    for (const plugin of this.plugins) {
      const hook = plugin[hookName]
      if (typeof hook === 'function') {
        await hook.apply(plugin, args)
      }
    }
  }
}

// 使用
const pluginManager = new PluginManager()

// 注册插件
pluginManager.register(new SecurityPlugin())
pluginManager.register(new PerformancePlugin())
pluginManager.register(new DocPlugin())

// 在审查流程中调用
async review(file: File) {
  const context = { file, mr, ... }
  
  // 前置钩子
  await pluginManager.executeHook('onBeforeReview', context)
  
  try {
    // 执行审查
    let reviews = await this.aiReview(file)
    
    // 插件自定义审查
    for (const plugin of pluginManager.plugins) {
      if (plugin.review) {
        const pluginReviews = await plugin.review(file)
        reviews = [...reviews, ...pluginReviews]
      }
    }
    
    // 后置钩子
    await pluginManager.executeHook('onAfterReview', context, reviews)
    
    return reviews
    
  } catch (error) {
    // 错误钩子
    await pluginManager.executeHook('onError', error)
    throw error
  }
}

// 示例插件
class SecurityPlugin implements IReviewPlugin {
  name = 'security-scanner'
  version = '1.0.0'
  
  async review(file: File): Promise<Review[]> {
    const reviews = []
    
    // 检查敏感信息
    if (file.content.includes('password')) {
      reviews.push({
        line: findLine('password'),
        message: '不要在代码中硬编码密码！',
        severity: 'error'
      })
    }
    
    // 检查 SQL 注入
    const sqlPattern = /execute\s*\(\s*["'`].*\$\{/
    if (sqlPattern.test(file.content)) {
      reviews.push({
        line: findLine(sqlPattern),
        message: '可能存在 SQL 注入风险',
        severity: 'error'
      })
    }
    
    return reviews
  }
}
```

**插件配置**:
```typescript
// config.ts
export const plugins = [
  {
    name: 'security-scanner',
    enabled: true,
    config: {
      checkSensitiveData: true,
      checkSQLInjection: true
    }
  },
  {
    name: 'performance-analyzer',
    enabled: true,
    config: {
      maxComplexity: 10,
      maxNesting: 3
    }
  }
]
```

---

### Q16: 如何设计审查规则引擎？

**参考回答**（展示设计能力）:

```typescript
// 规则接口
interface IReviewRule {
  id: string
  name: string
  severity: 'info' | 'warning' | 'error'
  enabled: boolean
  
  // 规则检查
  check(code: string, file: File): Promise<RuleViolation[]>
}

// 规则引擎
class RuleEngine {
  private rules: Map<string, IReviewRule> = new Map()
  
  // 注册规则
  register(rule: IReviewRule) {
    this.rules.set(rule.id, rule)
  }
  
  // 执行所有规则
  async execute(code: string, file: File): Promise<Review[]> {
    const allReviews = []
    
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue
      
      try {
        const violations = await rule.check(code, file)
        allReviews.push(...violations)
      } catch (error) {
        this.logger.error(`规则 ${rule.id} 执行失败`, error)
      }
    }
    
    return allReviews
  }
}

// 具体规则
class NoConsoleLogRule implements IReviewRule {
  id = 'no-console-log'
  name = '禁止 console.log'
  severity = 'warning'
  enabled = true
  
  async check(code: string): Promise<RuleViolation[]> {
    const violations = []
    const lines = code.split('\n')
    
    lines.forEach((line, index) => {
      if (line.includes('console.log')) {
        violations.push({
          lineNumber: index + 1,
          message: '生产代码不应包含 console.log',
          suggestion: '使用 logger.info() 替代'
        })
      }
    })
    
    return violations
  }
}

class ComplexityRule implements IReviewRule {
  id = 'max-complexity'
  name = '圈复杂度检查'
  severity = 'error'
  enabled = true
  
  async check(code: string): Promise<RuleViolation[]> {
    const complexity = this.calculateComplexity(code)
    
    if (complexity > 10) {
      return [{
        lineNumber: 1,
        message: `函数复杂度过高：${complexity}（建议 < 10）`,
        suggestion: '考虑拆分函数'
      }]
    }
    
    return []
  }
  
  private calculateComplexity(code: string): number {
    let complexity = 1
    
    // if/else +1
    complexity += (code.match(/if\s*\(/g) || []).length
    
    // for/while +1
    complexity += (code.match(/for\s*\(/g) || []).length
    complexity += (code.match(/while\s*\(/g) || []).length
    
    // case +1
    complexity += (code.match(/case\s+/g) || []).length
    
    // && || +1
    complexity += (code.match(/&&|\|\|/g) || []).length
    
    return complexity
  }
}

// 组合使用
const engine = new RuleEngine()
engine.register(new NoConsoleLogRule())
engine.register(new ComplexityRule())
engine.register(new SecurityRule())

// 执行
const ruleReviews = await engine.execute(code, file)

// 与 AI 审查结合
const aiReviews = await this.aiService.review(code)
const allReviews = [...ruleReviews, ...aiReviews]
```

---

## 总结：如何在面试中脱颖而出

### 1. 准备充分

**技术深度**:
- ✅ 理解每个技术选择的原因
- ✅ 能说出替代方案及对比
- ✅ 掌握核心算法原理

**数据支撑**:
- ✅ 性能数据：50 倍提升
- ✅ 成本数据：节省 70%
- ✅ 代码量：3000+ 行

**实战能力**:
- ✅ 能现场写核心代码
- ✅ 能画架构图
- ✅ 能分析问题

### 2. 表达清晰

**使用 STAR 法则**:
- Situation: 背景
- Task: 任务
- Action: 行动
- Result: 结果

**多用对比**:
```
"优化前 vs 优化后"
"方案A vs 方案B"
"传统方式 vs 我的方式"
```

**善用数据**:
```
"不是'快'，而是'快 50 倍'"
"不是'省钱'，而是'节省 50%'"
```

### 3. 展示思考

**不只说做了什么**:
```
❌ "我实现了缓存"
✅ "我发现 AI 调用很慢，占用 98% 时间，
   分析后发现 60% 的 diff 是重复的，
   所以设计了 MD5 指纹缓存，
   命中时性能提升 50 倍"
```

**说出权衡**:
```
❌ "我用了 MD5"
✅ "我对比了 MD5 和 SHA256，
   虽然 SHA256 更安全，
   但缓存场景不需要抗破解，
   而 MD5 快 3 倍，所以选择 MD5"
```

### 4. 展示成长

**承认不足**:
```
"当前 LRU 驱逐是 O(n)，
如果缓存规模扩大，会优化为双向链表实现（O(1)）"
```

**说明改进**:
```
"这个项目让我学会了：
1. 架构设计的重要性
2. 性能优化要基于数据
3. 工程质量和业务价值同样重要"
```

---

## 终极建议

### 面试前一晚

1. **通读所有文档**
   - INTERVIEW_GUIDE.md
   - INTERVIEW_DEEP_DIVE.md  
   - INTERVIEW_QA.md
   - INTERVIEW_PRACTICE.md

2. **准备演示**
   - 启动项目
   - 展示缓存统计
   - 展示审查流程

3. **准备数字**
   - 性能：50倍
   - 成本：节省70%
   - 代码：3000行
   - 文档：5000行

### 面试中

1. **自信表达**
   - 不紧张
   - 语速适中
   - 眼神交流

2. **主动深入**
   - 不等追问
   - 主动展开
   - 展示思考

3. **诚实回答**
   - 不懂就说不懂
   - 说明愿意学习
   - 展示学习能力

### 加分话术

**展示业务理解**:
```
"这个项目不只是技术实现，
更重要的是解决了实际问题：
- 节省团队 70% 的审查时间
- 提升新人的学习效率
- 统一团队的代码标准"
```

**展示技术深度**:
```
"在实现缓存时，我研究了多种方案：
- LRU vs LFU
- 内存 vs Redis  
- O(n) vs O(1)
最终选择了..."
```

**展示系统思维**:
```
"设计时考虑了完整的生命周期：
- 开发：易于编码和测试
- 部署：支持水平扩展
- 运维：完善的监控和日志
- 迭代：模块化易于修改"
```

---

**您已经准备充分了！相信自己，展示您的实力！** 💪🎯

