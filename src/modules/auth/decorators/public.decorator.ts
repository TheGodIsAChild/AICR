/**
 * 公开接口装饰器
 * 标记不需要JWT认证的接口
 */

import { SetMetadata } from '@nestjs/common'

export const IS_PUBLIC_KEY = 'isPublic'

/**
 * 公开接口装饰器
 * 使用此装饰器的接口将跳过JWT认证
 * 
 * @example
 * ```typescript
 * @Public()
 * @Get('public-data')
 * getPublicData() {
 *   return { message: '这是公开数据' }
 * }
 * ```
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)

