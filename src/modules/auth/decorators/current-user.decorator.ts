/**
 * 当前用户装饰器
 * 用于获取当前登录用户信息
 */

import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { IJwtPayload } from '../interfaces/auth.interface'

/**
 * 当前用户装饰器
 * 从请求中提取当前登录用户信息
 * 
 * @example
 * ```typescript
 * @Get('profile')
 * getProfile(@CurrentUser() user: IJwtPayload) {
 *   return {
 *     userId: user.sub,
 *     username: user.username,
 *     role: user.role
 *   }
 * }
 * ```
 * 
 * @example
 * ```typescript
 * // 只获取用户ID
 * @Post('posts')
 * createPost(@CurrentUser('sub') userId: string, @Body() data: any) {
 *   return this.postsService.create(userId, data)
 * }
 * ```
 */
export const CurrentUser = createParamDecorator(
  (data: keyof IJwtPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest()
    const user = request.user as IJwtPayload

    return data ? user?.[data] : user
  }
)

