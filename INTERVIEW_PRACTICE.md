# 面试实战演练题

## 场景设计题

### 场景 1: 性能瓶颈

**面试官**: 假设系统上线后，发现审查一个大型 MR（100个文件）需要 5 分钟，用户反馈太慢。你会如何优化？

**参考回答**:

我会从以下几个维度分析和优化：

**1. 问题诊断** (2分钟):
```typescript
// 添加性能监控
const startTime = Date.now()
for (const file of files) {
  const fileStart = Date.now()
  await reviewFile(file)
  console.log(`${file.path}: ${Date.now() - fileStart}ms`)
}
// 找出最耗时的环节
```

**2. 短期优化** (立即见效):

a) **并发处理**:
```typescript
// 从串行改为并行
// 串行: 100文件 × 3秒 = 300秒
await Promise.all(
  files.map(file => reviewFile(file))
)
// 并行: 100文件 ÷ 5并发 × 3秒 = 60秒
// 提升5倍！
```

b) **智能缓存**:
```typescript
// 已有缓存机制，确保启用
GITLAB_REVIEW_CACHE_ENABLED=true
// 第二次审查: 5秒（50倍提升）
```

c) **限制文件数**:
```typescript
// 分批审查
const MAX_FILES_PER_BATCH = 20
// 100文件 → 5批 × 20文件
```

**3. 中期优化** (1-2周):

a) **异步队列**:
```typescript
// Webhook 立即返回
POST webhook → 返回 202 Accepted
                 ↓ (异步)
              Queue 处理
                 ↓
            Callback 通知
```

b) **增量审查**:
```typescript
// 只审查新增的 commit
const lastReviewedSHA = await getLastReviewed(mrIid)
const newFiles = await getChangedSince(lastReviewedSHA)
// 减少 80% 的审查量
```

**4. 长期优化** (1-2月):

a) **分布式处理**:
```
Master Node
    ↓ distribute
Worker 1, Worker 2, Worker 3
    ↓ parallel
快 3 倍
```

b) **预测性缓存**:
```typescript
// 基于历史，预热常见模式
if (isCommonPattern(file)) {
  await warmupCache(similarFiles)
}
```

**优化效果预期**:
- 并发: 300s → 60s (5x)
- 缓存: 60s → 5s (12x，缓存命中)
- 增量: 100文件 → 20文件 (5x)
- **总体**: 5分钟 → 10秒以内 ✅

---

### 场景 2: 内存泄漏

**面试官**: 系统运行一周后，内存占用越来越高，最终 OOM。如何排查和解决？

**参考回答**:

**排查步骤**:

1. **确认内存泄漏**:
```bash
# 监控内存增长
node --inspect server.js
# Chrome DevTools → Memory
# 拍摄 Heap Snapshot，对比前后
```

2. **定位泄漏点**:
```typescript
// 可能的泄漏点：
// 1. 缓存无限增长 ❌
private cache = new Map()  // 没有大小限制

// 2. 事件监听器未清理 ❌
setInterval(() => {}, 1000)  // 永不清理

// 3. 闭包引用 ❌
const bigData = loadHugeFile()
return () => { console.log(bigData) }
```

3. **修复方案**:

**问题1: 缓存增长**
```typescript
// 修复前
private cache = new Map()  // ❌ 无限增长

// 修复后
private cache = new Map()
private maxSize = 1000

set(key, value) {
  if (this.cache.size >= this.maxSize) {
    this.evictOldest()  // ✅ LRU 驱逐
  }
  this.cache.set(key, value)
}
```

**问题2: 定时清理**
```typescript
// 修复前
setInterval(() => this.cleanup(), 3600000)  // ❌

// 修复后
private cleanupTimer: NodeJS.Timeout

startCleanup() {
  this.cleanupTimer = setInterval(() => {
    this.cleanup()
  }, 3600000)
}

destroy() {
  clearInterval(this.cleanupTimer)  // ✅ 清理
}
```

**问题3: 过期清理**
```typescript
cleanupExpired() {
  const now = Date.now()
  for (const [key, entry] of this.cache.entries()) {
    if (now - entry.timestamp > this.ttl) {
      this.cache.delete(key)  // ✅ 删除过期项
    }
  }
}
```

4. **监控预防**:
```typescript
// 添加监控
getMemoryUsage() {
  return {
    cacheSize: this.cache.size,
    heapUsed: process.memoryUsage().heapUsed,
    heapTotal: process.memoryUsage().heapTotal,
  }
}

// 告警
if (heapUsed / heapTotal > 0.9) {
  logger.warn('Memory usage high!')
  this.cache.clear()  // 紧急清理
}
```

---

### 场景 3: 并发冲突

**面试官**: 两个 Webhook 同时触发审查同一个 MR，如何避免重复审查和冲突？

**参考回答**:

**问题分析**:
```
Webhook 1 → 审查 MR #123
    ↓
Webhook 2 → 审查 MR #123
    ↓
重复 AI 调用、重复评论 ❌
```

**解决方案**:

**1. 幂等性设计** (最简单):
```typescript
async reviewMR(mrId: number) {
  // 基于 MR 的 diff_refs.head_sha 计算指纹
  const mr = await getMR(mrId)
  const fingerprint = MD5(`${mrId}:${mr.diff_refs.head_sha}`)
  
  // 检查是否已审查过这个版本
  if (this.reviewedMRs.has(fingerprint)) {
    return { message: '已审查过此版本' }
  }
  
  // 审查...
  
  // 标记已审查
  this.reviewedMRs.add(fingerprint)
}
```

**2. 分布式锁** (Redis):
```typescript
async reviewMR(mrId: number) {
  const lockKey = `review:lock:${mrId}`
  const lock = await redis.set(lockKey, 'locked', 'EX', 300, 'NX')
  
  if (!lock) {
    return { message: '正在审查中，请稍候' }
  }
  
  try {
    // 审查...
  } finally {
    await redis.del(lockKey)  // 释放锁
  }
}
```

**3. 队列去重**:
```typescript
class ReviewQueue {
  private processing = new Set<number>()
  
  async addReview(mrId: number) {
    if (this.processing.has(mrId)) {
      return  // 去重
    }
    
    this.processing.add(mrId)
    try {
      await this.review(mrId)
    } finally {
      this.processing.delete(mrId)
    }
  }
}
```

**4. 数据库唯一约束**:
```sql
CREATE TABLE review_records (
  mr_id INT,
  head_sha VARCHAR(40),
  UNIQUE KEY unique_review (mr_id, head_sha)
)

-- 插入时自动去重
INSERT IGNORE INTO review_records ...
```

**选择建议**:
- 单机: 方案1（内存 Set）
- 分布式: 方案2（Redis 锁）
- 持久化: 方案4（数据库）

---

## 算法设计题

### 题目 1: LRU 缓存优化

**面试官**: 当前 LRU 驱逐是 O(n)，如何优化到 O(1)？

**参考回答**:

**当前实现** (O(n)):
```typescript
evictOldest() {
  let oldestKey = null
  let oldestTime = Date.now()
  
  // O(n) 遍历
  for (const [key, entry] of this.cache.entries()) {
    if (entry.timestamp < oldestTime) {
      oldestTime = entry.timestamp
      oldestKey = key
    }
  }
  
  this.cache.delete(oldestKey)
}
```

**优化实现** (O(1)):
```typescript
class LRUCache {
  private cache = new Map<string, Node>()
  private head: Node  // 最新
  private tail: Node  // 最旧
  
  // O(1) 获取
  get(key: string) {
    const node = this.cache.get(key)
    if (!node) return null
    
    // 移到头部
    this.moveToHead(node)  // O(1)
    return node.value
  }
  
  // O(1) 插入
  set(key: string, value: any) {
    if (this.cache.size >= this.maxSize) {
      // O(1) 删除尾部（最旧）
      this.cache.delete(this.tail.key)
      this.removeTail()
    }
    
    const node = new Node(key, value)
    this.cache.set(key, node)
    this.addToHead(node)  // O(1)
  }
  
  // 双向链表操作都是 O(1)
  private moveToHead(node: Node) { }
  private removeTail() { }
}
```

**数据结构**:
```
Map: key → Node (O(1) 查找)
    ↓
DoublyLinkedList: 维护访问顺序 (O(1) 插入/删除)

Head ← → Node1 ← → Node2 ← → Tail
(最新)                      (最旧)
```

---

### 题目 2: Diff 解析算法

**面试官**: 如何从 GitLab Diff 字符串中提取变更行号？

**参考回答**:

**Diff 格式**:
```diff
@@ -10,7 +10,8 @@ function hello() {
-  console.log('old')
+  console.log('new')
+  console.log('added')
```

**解析算法**:
```typescript
interface DiffLine {
  type: 'add' | 'remove' | 'context'
  oldLine: number | null
  newLine: number | null
  content: string
}

function parseDiff(diff: string): DiffLine[] {
  const lines = diff.split('\n')
  const result: DiffLine[] = []
  let oldLine = 0
  let newLine = 0
  
  for (const line of lines) {
    // 解析 header: @@ -10,7 +10,8 @@
    if (line.startsWith('@@')) {
      const match = line.match(/@@ -(\d+),(\d+) \+(\d+),(\d+) @@/)
      if (match) {
        oldLine = parseInt(match[1])
        newLine = parseInt(match[3])
      }
      continue
    }
    
    // 删除行
    if (line.startsWith('-')) {
      result.push({
        type: 'remove',
        oldLine: oldLine++,
        newLine: null,
        content: line.substring(1)
      })
    }
    // 新增行
    else if (line.startsWith('+')) {
      result.push({
        type: 'add',
        oldLine: null,
        newLine: newLine++,
        content: line.substring(1)
      })
    }
    // 上下文行
    else {
      result.push({
        type: 'context',
        oldLine: oldLine++,
        newLine: newLine++,
        content: line.substring(1)
      })
    }
  }
  
  return result
}
```

**应用**:
```typescript
// 找到所有新增的行号
const addedLines = parseDiff(diff)
  .filter(line => line.type === 'add')
  .map(line => line.newLine)

// 用于精确评论定位
position.new_line = addedLines[0]
```

---

## 系统设计题

### 题目 1: 设计一个代码审查调度系统

**面试官**: 如果要支持 1000+ 个项目同时使用，如何设计？

**参考回答**:

**系统架构**:

```
┌────────────────────────────────────────────┐
│         Load Balancer (Nginx)              │
└────────────────────────────────────────────┘
                    ↓
┌────────────────────────────────────────────┐
│      API Gateway (Webhook Receiver)        │
│         - Token 验证                        │
│         - 限流                              │
│         - 快速响应 202                      │
└────────────────────────────────────────────┘
                    ↓
┌────────────────────────────────────────────┐
│        Message Queue (RabbitMQ/Kafka)      │
│         - 削峰填谷                          │
│         - 持久化                            │
│         - 优先级队列                        │
└────────────────────────────────────────────┘
                    ↓
┌────────────────────────────────────────────┐
│       Worker Pool (Auto Scaling)           │
│  Worker 1  Worker 2  ...  Worker N         │
│    ↓         ↓              ↓               │
│  审查服务  审查服务      审查服务            │
└────────────────────────────────────────────┘
                    ↓
┌────────────────────────────────────────────┐
│      Shared Cache (Redis Cluster)          │
│         - 审查结果缓存                      │
│         - 分布式锁                          │
└────────────────────────────────────────────┘
                    ↓
┌────────────────────────────────────────────┐
│      Storage (PostgreSQL + MongoDB)        │
│         - 审查历史                          │
│         - 统计数据                          │
└────────────────────────────────────────────┘
```

**关键设计**:

1. **高可用**:
   - 多实例部署
   - 自动故障转移
   - 健康检查

2. **高性能**:
   - Redis 缓存（50倍提升）
   - 并发处理
   - 异步队列

3. **可扩展**:
   - 水平扩展 Worker
   - 消息队列解耦
   - 微服务架构

4. **监控告警**:
   - Prometheus + Grafana
   - 日志聚合（ELK）
   - 告警系统

---

### 题目 2: 如何实现审查结果持久化

**面试官**: 现在缓存只在内存中，如何持久化到数据库？

**参考回答**:

**数据库设计**:

```sql
-- 审查记录表
CREATE TABLE review_records (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  mr_id INT NOT NULL,
  project_id INT NOT NULL,
  head_sha VARCHAR(40) NOT NULL,
  ai_provider VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_mr (project_id, mr_id),
  INDEX idx_sha (head_sha)
);

-- 审查结果表
CREATE TABLE review_results (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  record_id BIGINT,
  file_path VARCHAR(500),
  line_number INT,
  severity ENUM('info', 'warning', 'error'),
  message TEXT,
  suggestion TEXT,
  category VARCHAR(50),
  FOREIGN KEY (record_id) REFERENCES review_records(id)
);

-- 缓存表（可选）
CREATE TABLE review_cache (
  fingerprint CHAR(32) PRIMARY KEY,
  file_path VARCHAR(500),
  reviews JSON,
  ai_provider VARCHAR(20),
  created_at TIMESTAMP,
  accessed_at TIMESTAMP,
  hit_count INT DEFAULT 0,
  INDEX idx_accessed (accessed_at)
);
```

**读写策略**:

```typescript
class PersistentReviewCache {
  private memCache = new Map()  // L1 缓存
  private db: Database           // L2 缓存
  
  async get(fingerprint: string) {
    // 1. 先查内存
    let result = this.memCache.get(fingerprint)
    if (result) {
      return result  // L1 命中
    }
    
    // 2. 查数据库
    result = await this.db.query(
      'SELECT reviews FROM review_cache WHERE fingerprint = ?',
      [fingerprint]
    )
    
    if (result) {
      // 更新命中次数和访问时间
      await this.db.query(
        'UPDATE review_cache SET hit_count = hit_count + 1, accessed_at = NOW() WHERE fingerprint = ?',
        [fingerprint]
      )
      
      // 回填到内存
      this.memCache.set(fingerprint, result)
      return result  // L2 命中
    }
    
    return null  // 未命中
  }
  
  async set(fingerprint: string, reviews: any[]) {
    // 1. 写入内存
    this.memCache.set(fingerprint, reviews)
    
    // 2. 异步写入数据库
    setImmediate(async () => {
      await this.db.query(
        'INSERT INTO review_cache (fingerprint, reviews, created_at, accessed_at) VALUES (?, ?, NOW(), NOW()) ON DUPLICATE KEY UPDATE reviews = VALUES(reviews), accessed_at = NOW()',
        [fingerprint, JSON.stringify(reviews)]
      )
    })
  }
}
```

**优势**:
- 内存快速访问
- 数据持久化
- 跨实例共享

---

## 压力面试题

### 题目: 如果我不认可你的设计

**面试官**: 
1. 为什么用 MD5 而不是 SHA256？
2. 为什么用 Map 而不是 Redis？
3. 为什么用轮询而不是 Webhook？

**参考回答**:

**1. MD5 vs SHA256**:

*面试官质疑*: "MD5 已被破解，不安全"

*回答*:
```
我的考虑：
✅ 这里 MD5 用于缓存 Key，不是加密场景
✅ 不需要抗碰撞性（SHA1 级别即可）
✅ MD5 速度更快（3x faster）
✅ 长度更短（32 vs 64 字符）

如果是密码哈希，我会用 bcrypt/argon2
如果需要更强保证，可以改用 SHA256

性能对比：
- MD5: 500MB/s
- SHA256: 150MB/s
- 缓存场景：MD5 完全够用
```

**2. Map vs Redis**:

*面试官质疑*: "Map 无法跨实例共享"

*回答*:
```
架构演进：

Phase 1 (MVP): Map
- 单实例
- 快速验证
- 零依赖

Phase 2 (Growth): Redis
- 多实例
- 数据共享
- 持久化

现状：
- 项目处于 Phase 1
- Map 满足需求
- 设计上可无缝切换到 Redis

切换成本：
interface ICache {
  get(key: string): Promise<any>
  set(key: string, value: any): Promise<void>
}

// 实现1: MemoryCache (当前)
// 实现2: RedisCache (未来)
```

**3. 轮询 vs Webhook**:

*面试官质疑*: "为什么不用轮询？"

*回答*:
```
Webhook 优势：
✅ 实时性：事件发生立即处理
✅ 效率：按需处理，不浪费资源
✅ 准确性：GitLab 主动推送，不会遗漏

轮询劣势：
❌ 延迟：最快 1 分钟轮询一次
❌ 浪费：99% 的轮询是无效的
❌ 复杂：需要记录状态、去重

对比：
          实时性  资源消耗  实现复杂度
Webhook    ⭐⭐⭐    ⭐⭐⭐      ⭐⭐
轮询       ⭐       ⭐         ⭐⭐⭐

选择：Webhook 明显更优
```

---

## 总结与建议

### 面试技巧

1. **STAR 法则**:
   - Situation: 场景描述
   - Task: 任务目标
   - Action: 采取行动
   - Result: 实际效果

2. **数据说话**:
   - "提升 50 倍性能"
   - "节省 50% 成本"
   - "支持 1000+ 并发"

3. **权衡思维**:
   - 不同方案的 trade-off
   - 为什么选择这个方案
   - 其他方案的问题

4. **扩展思维**:
   - 现在怎么做
   - 未来怎么优化
   - 如何演进

### 加分项

✅ **画图**: 架构图、流程图、时序图  
✅ **代码**: 现场写核心算法  
✅ **数据**: 性能测试数据  
✅ **思考**: 深度思考，不是死记硬背  
✅ **学习**: 展示学习能力和成长  

### 避坑指南

❌ 不懂装懂  
❌ 死记硬背  
❌ 只说优点不说缺点  
❌ 不考虑扩展性  
❌ 忽略性能和成本  

---

**祝您面试顺利！加油！** 💪

