/**
 * JWT认证守卫
 * 验证请求中的JWT token
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Inject,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '../services/jwt.service'
import { AuthService } from '../services/auth.service'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { IS_PUBLIC_KEY } from '../decorators/public.decorator'

/**
 * JWT认证守卫
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly authService: AuthService,
    private readonly reflector: Reflector,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 检查是否是公开接口
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    if (isPublic) {
      return true
    }

    const request = context.switchToHttp().getRequest()
    const token = this.extractTokenFromHeader(request)

    if (!token) {
      this.logger.warn('请求缺少认证token', 'JwtAuthGuard')
      throw new UnauthorizedException('未提供认证token')
    }

    try {
      // 验证token
      const payload = this.jwtService.verifyAccessToken(token)

      // 验证用户
      const user = await this.authService.validateUser(payload)
      if (!user) {
        throw new UnauthorizedException('用户验证失败')
      }

      // 将用户信息附加到请求对象
      request.user = payload

      return true
    } catch (error) {
      this.logger.warn(
        `认证失败: ${error instanceof Error ? error.message : String(error)}`,
        'JwtAuthGuard'
      )
      
      if (error instanceof UnauthorizedException) {
        throw error
      }
      
      throw new UnauthorizedException(
        error instanceof Error ? error.message : '认证失败'
      )
    }
  }

  /**
   * 从请求头中提取token
   */
  private extractTokenFromHeader(request: any): string | undefined {
    const authorization = request.headers.authorization
    if (!authorization) {
      return undefined
    }

    const [type, token] = authorization.split(' ')
    return type === 'Bearer' ? token : undefined
  }
}

