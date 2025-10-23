/**
 * GitLab Webhook 认证守卫
 * 验证 GitLab Webhook 请求的合法性
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Inject,
} from '@nestjs/common'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { IConfigService } from '@/shared/interfaces/config.interface'
import { CONFIG_TOKEN } from '@/shared/shared.module'
import { GITLAB_WEBHOOK_TOKEN_HEADER } from '../constants/gitlab.constants'

/**
 * GitLab Webhook 认证守卫
 */
@Injectable()
export class WebhookAuthGuard implements CanActivate {
  private readonly webhookToken: string

  constructor(
    @Inject(CONFIG_TOKEN) private readonly configService: IConfigService,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {
    // 从配置中获取 webhook token
    this.webhookToken = this.configService.get('GITLAB_WEBHOOK_TOKEN', '')
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 如果未配置 webhook token，则跳过验证（不安全，仅用于开发环境）
    if (!this.webhookToken) {
      this.logger.warn(
        '未配置 GITLAB_WEBHOOK_TOKEN，跳过 Webhook 认证（不安全）',
        'WebhookAuthGuard'
      )
      return true
    }

    const request = context.switchToHttp().getRequest()
    const token = this.extractTokenFromHeader(request)

    if (!token) {
      this.logger.warn(
        'Webhook 请求缺少认证 token',
        'WebhookAuthGuard'
      )
      throw new UnauthorizedException('缺少 GitLab Webhook Token')
    }

    // 验证 token
    if (token !== this.webhookToken) {
      this.logger.warn(
        'Webhook Token 验证失败',
        'WebhookAuthGuard'
      )
      throw new UnauthorizedException('GitLab Webhook Token 无效')
    }

    this.logger.info('Webhook Token 验证成功', 'WebhookAuthGuard')
    return true
  }

  /**
   * 从请求头中提取 token
   */
  private extractTokenFromHeader(request: any): string | undefined {
    return request.headers[GITLAB_WEBHOOK_TOKEN_HEADER]
  }
}

