/**
 * 认证服务
 * 负责用户认证、登录、注册等业务逻辑
 */

import { Injectable, Inject } from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { IUserStorage } from '../interfaces/user-storage.interface'
import { IUser, IUserResponseDto, UserRole } from '../interfaces/user.interface'
import {
  ILoginDto,
  IRegisterDto,
  ILoginResponseDto,
  ITokenResponseDto,
  IJwtPayload,
} from '../interfaces/auth.interface'
import { JwtService } from './jwt.service'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'

/**
 * 认证服务
 */
@Injectable()
export class AuthService {
  constructor(
    @Inject('USER_STORAGE') private readonly userStorage: IUserStorage,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger,
    private readonly jwtService: JwtService
  ) {}

  /**
   * 用户登录
   */
  async login(loginDto: ILoginDto): Promise<ILoginResponseDto> {
    this.logger.info(`用户登录尝试: ${loginDto.username}`, 'AuthService')

    // 查找用户
    const user = await this.userStorage.findByUsername(loginDto.username)
    if (!user) {
      this.logger.warn(`登录失败: 用户不存在 - ${loginDto.username}`, 'AuthService')
      throw new Error('用户名或密码错误')
    }

    // 检查用户是否激活
    if (!user.isActive) {
      this.logger.warn(`登录失败: 用户未激活 - ${loginDto.username}`, 'AuthService')
      throw new Error('用户账户未激活')
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password)
    if (!isPasswordValid) {
      this.logger.warn(`登录失败: 密码错误 - ${loginDto.username}`, 'AuthService')
      throw new Error('用户名或密码错误')
    }

    // 生成token
    const tokens = this.generateTokens(user)

    this.logger.info(`用户登录成功: ${user.username}`, 'AuthService')

    return {
      user: this.toUserResponse(user),
      tokens,
    }
  }

  /**
   * 用户注册
   */
  async register(registerDto: IRegisterDto): Promise<ILoginResponseDto> {
    this.logger.info(`用户注册尝试: ${registerDto.username}`, 'AuthService')

    // 检查用户名是否已存在
    if (await this.userStorage.existsByUsername(registerDto.username)) {
      this.logger.warn(`注册失败: 用户名已存在 - ${registerDto.username}`, 'AuthService')
      throw new Error('用户名已存在')
    }

    // 检查邮箱是否已存在
    if (await this.userStorage.existsByEmail(registerDto.email)) {
      this.logger.warn(`注册失败: 邮箱已存在 - ${registerDto.email}`, 'AuthService')
      throw new Error('邮箱已存在')
    }

    // 验证密码强度
    this.validatePassword(registerDto.password)

    // 创建用户
    const user = await this.userStorage.create({
      username: registerDto.username,
      email: registerDto.email,
      password: registerDto.password,
      role: UserRole.USER, // 默认为普通用户
    })

    // 生成token
    const tokens = this.generateTokens(user)

    this.logger.info(`用户注册成功: ${user.username}`, 'AuthService')

    return {
      user: this.toUserResponse(user),
      tokens,
    }
  }

  /**
   * 刷新token
   */
  async refreshToken(refreshToken: string): Promise<ITokenResponseDto> {
    this.logger.debug('刷新token请求', 'AuthService')

    try {
      // 验证刷新token
      const payload = this.jwtService.verifyRefreshToken(refreshToken)

      // 查找用户
      const user = await this.userStorage.findById(payload.sub)
      if (!user) {
        throw new Error('用户不存在')
      }

      // 检查用户是否激活
      if (!user.isActive) {
        throw new Error('用户账户未激活')
      }

      // 检查token版本号
      if (payload.tokenVersion !== undefined && payload.tokenVersion !== user.tokenVersion) {
        this.logger.warn(`刷新token失败: token版本不匹配 - ${user.username}`, 'AuthService')
        throw new Error('Token已失效')
      }

      // 生成新的token对
      const tokens = this.generateTokens(user)

      this.logger.info(`刷新token成功: ${user.username}`, 'AuthService')

      return tokens
    } catch (error) {
      this.logger.error(
        '刷新token失败',
        error instanceof Error ? error.stack : String(error),
        'AuthService'
      )
      throw error
    }
  }

  /**
   * 验证用户（用于守卫）
   */
  async validateUser(payload: IJwtPayload): Promise<IUser | null> {
    try {
      const user = await this.userStorage.findById(payload.sub)
      if (!user || !user.isActive) {
        return null
      }

      // 检查token版本号
      if (payload.tokenVersion !== undefined && payload.tokenVersion !== user.tokenVersion) {
        return null
      }

      return user
    } catch (error) {
      this.logger.error(
        '验证用户失败',
        error instanceof Error ? error.stack : String(error),
        'AuthService'
      )
      return null
    }
  }

  /**
   * 登出（撤销所有token）
   */
  async logout(userId: string): Promise<void> {
    this.logger.info(`用户登出: ${userId}`, 'AuthService')

    try {
      // 增加token版本号，使所有现有token失效
      await this.userStorage.incrementTokenVersion(userId)
      
      this.logger.info(`用户登出成功，所有token已失效: ${userId}`, 'AuthService')
    } catch (error) {
      this.logger.error(
        '登出失败',
        error instanceof Error ? error.stack : String(error),
        'AuthService'
      )
      throw error
    }
  }

  /**
   * 生成token对
   */
  private generateTokens(user: IUser): ITokenResponseDto {
    const payload: Omit<IJwtPayload, 'iat' | 'exp'> = {
      sub: user.id,
      username: user.username,
      role: user.role,
      tokenVersion: user.tokenVersion,
    }

    return this.jwtService.generateTokenPair(payload)
  }

  /**
   * 转换为用户响应DTO
   */
  private toUserResponse(user: IUser): IUserResponseDto {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }
  }

  /**
   * 验证密码强度
   */
  private validatePassword(password: string): void {
    if (password.length < 6) {
      throw new Error('密码长度至少为6个字符')
    }

    // 可以添加更多密码强度验证规则
    // 例如：必须包含数字、字母、特殊字符等
  }
}

