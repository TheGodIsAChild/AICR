/**
 * 配置服务实现
 * 
 * 提供应用配置管理功能
 */

import { Injectable } from '@nestjs/common'
import { IConfigService } from '@/shared/interfaces/config.interface'

@Injectable()
export class ConfigService implements IConfigService {
  constructor() {
    // 配置服务初始化
  }

  get<T = string>(key: string, defaultValue?: T): T {
    const value = process.env[key]
    if (value === undefined) {
      if (defaultValue !== undefined) {
        return defaultValue
      }
      throw new Error(`配置项不存在: ${key}`)
    }
    return value as T
  }

  getNumber(key: string, defaultValue?: number): number {
    const value = this.get(key, defaultValue?.toString())
    const numValue = parseInt(value, 10)
    if (isNaN(numValue)) {
      if (defaultValue !== undefined) {
        return defaultValue
      }
      throw new Error(`配置项不是有效数字: ${key} = ${value}`)
    }
    return numValue
  }

  getBoolean(key: string, defaultValue?: boolean): boolean {
    const value = this.get(key, defaultValue?.toString())
    return value === 'true'
  }

  has(key: string): boolean {
    return process.env[key] !== undefined
  }

  getAll(): Record<string, any> {
    return { ...process.env }
  }
}
