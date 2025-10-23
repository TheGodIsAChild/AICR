/**
 * 角色守卫
 * 验证用户是否具有所需的角色权限
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { UserRole } from '../interfaces/user.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'

// 导入ROLES_KEY常量
export const ROLES_KEY = 'roles'

/**
 * 角色守卫
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {}

  canActivate(context: ExecutionContext): boolean {
    // 获取所需角色
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    if (!requiredRoles || requiredRoles.length === 0) {
      return true
    }

    const request = context.switchToHttp().getRequest()
    const user = request.user

    if (!user) {
      this.logger.warn('角色验证失败: 用户信息缺失', 'RolesGuard')
      throw new ForbiddenException('访问被拒绝')
    }

    const hasRole = requiredRoles.some((role) => user.role === role)

    if (!hasRole) {
      this.logger.warn(
        `角色验证失败: 用户 ${user.username} 需要角色 [${requiredRoles.join(', ')}]，当前角色为 ${user.role}`,
        'RolesGuard'
      )
      throw new ForbiddenException('您没有权限访问此资源')
    }

    return true
  }
}

