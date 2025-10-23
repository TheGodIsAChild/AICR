/**
 * 代码审查缓存服务
 * 使用 MD5 指纹避免重复审查相同的代码变更
 */

import { Injectable, Inject } from '@nestjs/common'
import { createHash } from 'crypto'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { ICodeReviewResult } from '../interfaces/gitlab.interface'
import { IConfigService } from '@/shared/interfaces/config.interface'
import { CONFIG_TOKEN } from '@/shared/shared.module'

/**
 * 缓存项接口
 */
interface ICacheEntry {
  fingerprint: string
  filePath: string
  reviews: ICodeReviewResult[]
  aiProvider: string
  timestamp: number
  hitCount: number
}

/**
 * 代码审查缓存服务
 */
@Injectable()
export class ReviewCacheService {
  private cache: Map<string, ICacheEntry> = new Map()
  private readonly maxCacheSize: number
  private readonly cacheTTL: number // 缓存过期时间（毫秒）
  private readonly enableCache: boolean

  constructor(
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger,
    @Inject(CONFIG_TOKEN) private readonly configService: IConfigService
  ) {
    // 从配置读取缓存参数
    this.enableCache = this.configService.getBoolean(
      'GITLAB_REVIEW_CACHE_ENABLED',
      true
    )
    this.maxCacheSize = this.configService.getNumber(
      'GITLAB_REVIEW_CACHE_SIZE',
      1000
    )
    this.cacheTTL = this.configService.getNumber(
      'GITLAB_REVIEW_CACHE_TTL',
      24 * 60 * 60 * 1000 // 默认 24 小时
    )

    this.logger.info(
      `审查缓存服务初始化: enabled=${this.enableCache}, maxSize=${this.maxCacheSize}, ttl=${this.cacheTTL}ms`,
      'ReviewCacheService'
    )

    // 定期清理过期缓存
    if (this.enableCache) {
      this.startCleanupTimer()
    }
  }

  /**
   * 计算 diff 的 MD5 指纹
   */
  calculateFingerprint(
    filePath: string,
    diffContent: string,
    aiProvider: string
  ): string {
    // 组合文件路径、diff内容和AI提供商生成唯一指纹
    const content = `${filePath}:${aiProvider}:${diffContent}`
    return createHash('md5').update(content).digest('hex')
  }

  /**
   * 从缓存获取审查结果
   */
  get(fingerprint: string): ICodeReviewResult[] | null {
    if (!this.enableCache) {
      return null
    }

    const entry = this.cache.get(fingerprint)

    if (!entry) {
      return null
    }

    // 检查是否过期
    const now = Date.now()
    if (now - entry.timestamp > this.cacheTTL) {
      this.cache.delete(fingerprint)
      this.logger.info(
        `缓存已过期并删除: ${entry.filePath}`,
        'ReviewCacheService'
      )
      return null
    }

    // 更新命中次数
    entry.hitCount++
    entry.timestamp = now // 更新访问时间

    this.logger.info(
      `缓存命中: ${entry.filePath} (命中 ${entry.hitCount} 次)`,
      'ReviewCacheService'
    )

    return entry.reviews
  }

  /**
   * 保存审查结果到缓存
   */
  set(
    fingerprint: string,
    filePath: string,
    reviews: ICodeReviewResult[],
    aiProvider: string
  ): void {
    if (!this.enableCache) {
      return
    }

    // 检查缓存大小限制
    if (this.cache.size >= this.maxCacheSize) {
      this.evictOldest()
    }

    const entry: ICacheEntry = {
      fingerprint,
      filePath,
      reviews,
      aiProvider,
      timestamp: Date.now(),
      hitCount: 0,
    }

    this.cache.set(fingerprint, entry)

    this.logger.info(
      `缓存已保存: ${filePath} (缓存大小: ${this.cache.size}/${this.maxCacheSize})`,
      'ReviewCacheService'
    )
  }

  /**
   * 清除缓存
   */
  clear(): void {
    const size = this.cache.size
    this.cache.clear()
    this.logger.info(`缓存已清空: 删除 ${size} 条记录`, 'ReviewCacheService')
  }

  /**
   * 删除过期的缓存项
   */
  private cleanupExpired(): void {
    const now = Date.now()
    let expiredCount = 0

    for (const [fingerprint, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.cacheTTL) {
        this.cache.delete(fingerprint)
        expiredCount++
      }
    }

    if (expiredCount > 0) {
      this.logger.info(
        `清理过期缓存: 删除 ${expiredCount} 条记录，剩余 ${this.cache.size} 条`,
        'ReviewCacheService'
      )
    }
  }

  /**
   * 驱逐最旧的缓存项（LRU策略）
   */
  private evictOldest(): void {
    let oldestKey: string | null = null
    let oldestTime = Date.now()

    // 找到访问时间最早的项
    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp
        oldestKey = key
      }
    }

    if (oldestKey) {
      const entry = this.cache.get(oldestKey)
      this.cache.delete(oldestKey)
      this.logger.info(
        `缓存已满，驱逐最旧项: ${entry?.filePath}`,
        'ReviewCacheService'
      )
    }
  }

  /**
   * 启动定期清理定时器
   */
  private startCleanupTimer(): void {
    // 每小时清理一次过期缓存
    const cleanupInterval = 60 * 60 * 1000
    setInterval(() => {
      this.cleanupExpired()
    }, cleanupInterval)

    this.logger.info(
      '缓存清理定时器已启动，每小时执行一次',
      'ReviewCacheService'
    )
  }

  /**
   * 获取缓存统计信息
   */
  getStats(): {
    enabled: boolean
    size: number
    maxSize: number
    ttl: number
    entries: Array<{
      filePath: string
      aiProvider: string
      hitCount: number
      age: number
    }>
  } {
    const now = Date.now()
    const entries = Array.from(this.cache.values()).map((entry) => ({
      filePath: entry.filePath,
      aiProvider: entry.aiProvider,
      hitCount: entry.hitCount,
      age: now - entry.timestamp,
    }))

    return {
      enabled: this.enableCache,
      size: this.cache.size,
      maxSize: this.maxCacheSize,
      ttl: this.cacheTTL,
      entries,
    }
  }

  /**
   * 批量检查指纹是否存在
   */
  hasFingerprints(fingerprints: string[]): Record<string, boolean> {
    const result: Record<string, boolean> = {}

    for (const fingerprint of fingerprints) {
      const entry = this.cache.get(fingerprint)
      const now = Date.now()

      // 检查是否存在且未过期
      result[fingerprint] =
        entry !== undefined && now - entry.timestamp <= this.cacheTTL
    }

    return result
  }

  /**
   * 预热缓存（批量加载）
   */
  warmup(
    entries: Array<{
      fingerprint: string
      filePath: string
      reviews: ICodeReviewResult[]
      aiProvider: string
    }>
  ): void {
    if (!this.enableCache) {
      return
    }

    let loaded = 0
    for (const entry of entries) {
      if (this.cache.size < this.maxCacheSize) {
        this.set(
          entry.fingerprint,
          entry.filePath,
          entry.reviews,
          entry.aiProvider
        )
        loaded++
      } else {
        break
      }
    }

    this.logger.info(
      `缓存预热完成: 加载 ${loaded}/${entries.length} 条记录`,
      'ReviewCacheService'
    )
  }
}

