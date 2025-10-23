/**
 * 用户存储接口
 * 定义用户数据的持久化操作
 */

import { IUser, ICreateUserDto, IUpdateUserDto } from './user.interface'

/**
 * 用户存储接口
 * 支持JSON文件存储和后续的MongoDB实现
 */
export interface IUserStorage {
  /**
   * 根据ID查找用户
   */
  findById(id: string): Promise<IUser | null>

  /**
   * 根据用户名查找用户
   */
  findByUsername(username: string): Promise<IUser | null>

  /**
   * 根据邮箱查找用户
   */
  findByEmail(email: string): Promise<IUser | null>

  /**
   * 查找所有用户
   */
  findAll(): Promise<IUser[]>

  /**
   * 创建用户
   */
  create(userData: ICreateUserDto): Promise<IUser>

  /**
   * 更新用户
   */
  update(id: string, userData: IUpdateUserDto): Promise<IUser | null>

  /**
   * 删除用户
   */
  delete(id: string): Promise<boolean>

  /**
   * 增加用户的token版本号
   */
  incrementTokenVersion(id: string): Promise<void>

  /**
   * 检查用户名是否已存在
   */
  existsByUsername(username: string): Promise<boolean>

  /**
   * 检查邮箱是否已存在
   */
  existsByEmail(email: string): Promise<boolean>
}

