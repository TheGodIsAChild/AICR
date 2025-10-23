/**
 * 角色装饰器
 * 标记需要特定角色才能访问的接口
 */

import { SetMetadata } from '@nestjs/common'
import { UserRole } from '../interfaces/user.interface'

export const ROLES_KEY = 'roles'

/**
 * 角色装饰器
 * 指定访问接口所需的用户角色
 * 
 * @param roles - 所需的角色列表
 * 
 * @example
 * ```typescript
 * @Roles(UserRole.ADMIN)
 * @Delete('users/:id')
 * deleteUser(@Param('id') id: string) {
 *   // 只有管理员可以删除用户
 * }
 * ```
 * 
 * @example
 * ```typescript
 * @Roles(UserRole.ADMIN, UserRole.USER)
 * @Get('protected-resource')
 * getProtectedResource() {
 *   // 管理员和普通用户都可以访问
 * }
 * ```
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles)

