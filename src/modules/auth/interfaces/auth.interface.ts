/**
 * 认证相关接口定义
 */

import { IUserResponseDto } from './user.interface'

/**
 * JWT Token负载
 */
export interface IJwtPayload {
  /**
   * 用户ID
   */
  sub: string

  /**
   * 用户名
   */
  username: string

  /**
   * 用户角色
   */
  role: string

  /**
   * 签发时间
   */
  iat?: number

  /**
   * 过期时间
   */
  exp?: number

  /**
   * token版本号（用于refresh token）
   */
  tokenVersion?: number
}

/**
 * 登录请求DTO
 */
export interface ILoginDto {
  username: string
  password: string
}

/**
 * 注册请求DTO
 */
export interface IRegisterDto {
  username: string
  email: string
  password: string
}

/**
 * Token响应DTO
 */
export interface ITokenResponseDto {
  /**
   * 访问token
   */
  accessToken: string

  /**
   * 刷新token
   */
  refreshToken: string

  /**
   * token类型
   */
  tokenType: string

  /**
   * 过期时间（秒）
   */
  expiresIn: number
}

/**
 * 登录响应DTO
 */
export interface ILoginResponseDto {
  /**
   * 用户信息
   */
  user: IUserResponseDto

  /**
   * Token信息
   */
  tokens: ITokenResponseDto
}

/**
 * 刷新Token请求DTO
 */
export interface IRefreshTokenDto {
  refreshToken: string
}

/**
 * 认证请求（包含用户信息）
 */
export interface IAuthenticatedRequest extends Request {
  user?: IJwtPayload
}

