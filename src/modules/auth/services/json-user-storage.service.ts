/**
 * JSON文件用户存储服务
 * 使用JSON文件存储用户数据
 */

import { Injectable, Inject } from '@nestjs/common'
import * as fs from 'fs/promises'
import * as path from 'path'
import { IUserStorage } from '../interfaces/user-storage.interface'
import { IUser, ICreateUserDto, IUpdateUserDto, UserRole } from '../interfaces/user.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import * as bcrypt from 'bcryptjs'

/**
 * JSON用户存储服务
 */
@Injectable()
export class JsonUserStorageService implements IUserStorage {
  private readonly filePath: string
  private users: Map<string, IUser> = new Map()
  private initialized = false

  constructor(
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {
    // 设置用户数据文件路径
    this.filePath = path.join(process.cwd(), 'data', 'auth', 'users.json')
  }

  /**
   * 初始化存储（延迟加载）
   */
  private async ensureInitialized(): Promise<void> {
    if (this.initialized) {
      return
    }

    try {
      // 确保目录存在
      const dir = path.dirname(this.filePath)
      await fs.mkdir(dir, { recursive: true })

      // 尝试读取现有数据
      try {
        const data = await fs.readFile(this.filePath, 'utf-8')
        const users: IUser[] = JSON.parse(data)
        
        // 加载到内存
        users.forEach(user => {
          // 转换日期字符串为Date对象
          user.createdAt = new Date(user.createdAt)
          user.updatedAt = new Date(user.updatedAt)
          this.users.set(user.id, user)
        })
        
        this.logger.info(`从文件加载了 ${users.length} 个用户`, 'JsonUserStorage')
      } catch (error: any) {
        if (error.code === 'ENOENT') {
          // 文件不存在，创建默认管理员用户
          await this.createDefaultAdmin()
        } else {
          throw error
        }
      }

      this.initialized = true
    } catch (error) {
      this.logger.error(
        '初始化用户存储失败',
        error instanceof Error ? error.stack : String(error),
        'JsonUserStorage'
      )
      throw error
    }
  }

  /**
   * 创建默认管理员用户
   */
  private async createDefaultAdmin(): Promise<void> {
    const adminUser: IUser = {
      id: this.generateId(),
      username: 'admin',
      email: 'admin@example.com',
      password: await bcrypt.hash('admin123', 12),
      role: UserRole.ADMIN,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      tokenVersion: 0,
    }

    this.users.set(adminUser.id, adminUser)
    await this.save()
    
    this.logger.info('创建了默认管理员用户: admin / admin123', 'JsonUserStorage')
  }

  /**
   * 保存数据到文件
   */
  private async save(): Promise<void> {
    try {
      const users = Array.from(this.users.values())
      const data = JSON.stringify(users, null, 2)
      await fs.writeFile(this.filePath, data, 'utf-8')
    } catch (error) {
      this.logger.error(
        '保存用户数据失败',
        error instanceof Error ? error.stack : String(error),
        'JsonUserStorage'
      )
      throw error
    }
  }

  /**
   * 生成唯一ID
   */
  private generateId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }

  /**
   * 根据ID查找用户
   */
  async findById(id: string): Promise<IUser | null> {
    await this.ensureInitialized()
    return this.users.get(id) || null
  }

  /**
   * 根据用户名查找用户
   */
  async findByUsername(username: string): Promise<IUser | null> {
    await this.ensureInitialized()
    
    for (const user of this.users.values()) {
      if (user.username === username) {
        return user
      }
    }
    
    return null
  }

  /**
   * 根据邮箱查找用户
   */
  async findByEmail(email: string): Promise<IUser | null> {
    await this.ensureInitialized()
    
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user
      }
    }
    
    return null
  }

  /**
   * 查找所有用户
   */
  async findAll(): Promise<IUser[]> {
    await this.ensureInitialized()
    return Array.from(this.users.values())
  }

  /**
   * 创建用户
   */
  async create(userData: ICreateUserDto): Promise<IUser> {
    await this.ensureInitialized()

    // 检查用户名是否已存在
    if (await this.existsByUsername(userData.username)) {
      throw new Error('用户名已存在')
    }

    // 检查邮箱是否已存在
    if (await this.existsByEmail(userData.email)) {
      throw new Error('邮箱已存在')
    }

    // 哈希密码
    const hashedPassword = await bcrypt.hash(userData.password, 12)

    // 创建新用户
    const newUser: IUser = {
      id: this.generateId(),
      username: userData.username,
      email: userData.email,
      password: hashedPassword,
      role: userData.role || UserRole.USER,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      tokenVersion: 0,
    }

    this.users.set(newUser.id, newUser)
    await this.save()

    this.logger.info(`创建新用户: ${newUser.username}`, 'JsonUserStorage')
    return newUser
  }

  /**
   * 更新用户
   */
  async update(id: string, userData: IUpdateUserDto): Promise<IUser | null> {
    await this.ensureInitialized()

    const user = this.users.get(id)
    if (!user) {
      return null
    }

    // 更新字段
    if (userData.email !== undefined) {
      // 检查新邮箱是否已被其他用户使用
      const existingUser = await this.findByEmail(userData.email)
      if (existingUser && existingUser.id !== id) {
        throw new Error('邮箱已被使用')
      }
      user.email = userData.email
    }

    if (userData.password !== undefined) {
      user.password = await bcrypt.hash(userData.password, 12)
    }

    if (userData.role !== undefined) {
      user.role = userData.role
    }

    if (userData.isActive !== undefined) {
      user.isActive = userData.isActive
    }

    user.updatedAt = new Date()

    this.users.set(id, user)
    await this.save()

    this.logger.info(`更新用户: ${user.username}`, 'JsonUserStorage')
    return user
  }

  /**
   * 删除用户
   */
  async delete(id: string): Promise<boolean> {
    await this.ensureInitialized()

    const user = this.users.get(id)
    if (!user) {
      return false
    }

    this.users.delete(id)
    await this.save()

    this.logger.info(`删除用户: ${user.username}`, 'JsonUserStorage')
    return true
  }

  /**
   * 增加用户的token版本号
   */
  async incrementTokenVersion(id: string): Promise<void> {
    await this.ensureInitialized()

    const user = this.users.get(id)
    if (!user) {
      throw new Error('用户不存在')
    }

    user.tokenVersion = (user.tokenVersion || 0) + 1
    user.updatedAt = new Date()

    this.users.set(id, user)
    await this.save()

    this.logger.info(`用户 ${user.username} 的token版本号已更新`, 'JsonUserStorage')
  }

  /**
   * 检查用户名是否已存在
   */
  async existsByUsername(username: string): Promise<boolean> {
    const user = await this.findByUsername(username)
    return user !== null
  }

  /**
   * 检查邮箱是否已存在
   */
  async existsByEmail(email: string): Promise<boolean> {
    const user = await this.findByEmail(email)
    return user !== null
  }
}

