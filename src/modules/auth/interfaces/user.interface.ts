/**
 * 用户接口定义
 */

/**
 * 用户角色
 */
export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  GUEST = 'guest',
}

/**
 * 用户实体接口
 */
export interface IUser {
  /**
   * 用户唯一标识
   */
  id: string

  /**
   * 用户名（唯一）
   */
  username: string

  /**
   * 邮箱（唯一）
   */
  email: string

  /**
   * 密码（哈希后）
   */
  password: string

  /**
   * 用户角色
   */
  role: UserRole

  /**
   * 是否激活
   */
  isActive: boolean

  /**
   * 创建时间
   */
  createdAt: Date

  /**
   * 更新时间
   */
  updatedAt: Date

  /**
   * refresh token版本号（用于撤销token）
   */
  tokenVersion?: number
}

/**
 * 创建用户DTO
 */
export interface ICreateUserDto {
  username: string
  email: string
  password: string
  role?: UserRole
}

/**
 * 更新用户DTO
 */
export interface IUpdateUserDto {
  email?: string
  password?: string
  role?: UserRole
  isActive?: boolean
}

/**
 * 用户响应DTO（不包含敏感信息）
 */
export interface IUserResponseDto {
  id: string
  username: string
  email: string
  role: UserRole
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

