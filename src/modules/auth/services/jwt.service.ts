/**
 * JWT服务
 * 负责生成和验证JWT token
 */

import { Injectable, Inject } from '@nestjs/common'
import * as jwt from 'jsonwebtoken'
import { IJwtPayload, ITokenResponseDto } from '../interfaces/auth.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { IConfigService } from '@/shared/interfaces/config.interface'
import { CONFIG_TOKEN } from '@/shared/shared.module'

/**
 * JWT配置接口
 */
export interface IJwtConfig {
  secret: string
  expiresIn: string
  refreshSecret: string
  refreshExpiresIn: string
}

/**
 * JWT服务
 */
@Injectable()
export class JwtService {
  private readonly config: IJwtConfig

  constructor(
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger,
    @Inject(CONFIG_TOKEN) private readonly configService: IConfigService
  ) {
    // 从配置服务加载JWT配置
    this.config = {
      secret: this.configService.get('JWT_SECRET', 'default-secret-change-in-production'),
      expiresIn: this.configService.get('JWT_EXPIRES_IN', '1h'),
      refreshSecret: this.configService.get('JWT_REFRESH_SECRET', 'default-refresh-secret-change-in-production'),
      refreshExpiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN', '7d'),
    }

    // 在开发环境警告使用默认密钥
    if (this.config.secret === 'default-secret-change-in-production') {
      this.logger.warn('使用默认JWT密钥，请在生产环境中修改', 'JwtService')
    }
  }

  /**
   * 生成访问token
   */
  generateAccessToken(payload: Omit<IJwtPayload, 'iat' | 'exp'>): string {
    try {
      const token = jwt.sign(payload as jwt.JwtPayload, this.config.secret, {
        expiresIn: this.config.expiresIn,
      } as jwt.SignOptions)

      this.logger.debug(`生成访问token: ${payload.username}`, 'JwtService')
      return token
    } catch (error) {
      this.logger.error(
        '生成访问token失败',
        error instanceof Error ? error.stack : String(error),
        'JwtService'
      )
      throw new Error('生成访问token失败')
    }
  }

  /**
   * 生成刷新token
   */
  generateRefreshToken(payload: Omit<IJwtPayload, 'iat' | 'exp'>): string {
    try {
      const token = jwt.sign(payload as jwt.JwtPayload, this.config.refreshSecret, {
        expiresIn: this.config.refreshExpiresIn,
      } as jwt.SignOptions)

      this.logger.debug(`生成刷新token: ${payload.username}`, 'JwtService')
      return token
    } catch (error) {
      this.logger.error(
        '生成刷新token失败',
        error instanceof Error ? error.stack : String(error),
        'JwtService'
      )
      throw new Error('生成刷新token失败')
    }
  }

  /**
   * 生成token对（访问token + 刷新token）
   */
  generateTokenPair(payload: Omit<IJwtPayload, 'iat' | 'exp'>): ITokenResponseDto {
    const accessToken = this.generateAccessToken(payload)
    const refreshToken = this.generateRefreshToken(payload)

    // 解析过期时间
    const expiresIn = this.parseExpiresIn(this.config.expiresIn)

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn,
    }
  }

  /**
   * 验证访问token
   */
  verifyAccessToken(token: string): IJwtPayload {
    try {
      const payload = jwt.verify(token, this.config.secret) as IJwtPayload
      return payload
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Token已过期')
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Token无效')
      } else {
        this.logger.error(
          '验证访问token失败',
          error instanceof Error ? error.stack : String(error),
          'JwtService'
        )
        throw new Error('验证token失败')
      }
    }
  }

  /**
   * 验证刷新token
   */
  verifyRefreshToken(token: string): IJwtPayload {
    try {
      const payload = jwt.verify(token, this.config.refreshSecret) as IJwtPayload
      return payload
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('刷新Token已过期')
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('刷新Token无效')
      } else {
        this.logger.error(
          '验证刷新token失败',
          error instanceof Error ? error.stack : String(error),
          'JwtService'
        )
        throw new Error('验证刷新token失败')
      }
    }
  }

  /**
   * 解码token（不验证）
   */
  decodeToken(token: string): IJwtPayload | null {
    try {
      const payload = jwt.decode(token) as IJwtPayload
      return payload
    } catch (error) {
      this.logger.error(
        '解码token失败',
        error instanceof Error ? error.stack : String(error),
        'JwtService'
      )
      return null
    }
  }

  /**
   * 解析过期时间字符串为秒数
   */
  private parseExpiresIn(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/)
    if (!match) {
      return 3600 // 默认1小时
    }

    const value = parseInt(match[1], 10)
    const unit = match[2]

    switch (unit) {
      case 's':
        return value
      case 'm':
        return value * 60
      case 'h':
        return value * 3600
      case 'd':
        return value * 86400
      default:
        return 3600
    }
  }
}

