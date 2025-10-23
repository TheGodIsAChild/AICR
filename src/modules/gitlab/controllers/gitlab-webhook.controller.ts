/**
 * GitLab Webhook 控制器
 * 处理来自 GitLab 的 Webhook 事件
 */

import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Headers,
  UseGuards,
  HttpCode,
  HttpStatus,
  Inject,
  BadRequestException,
} from '@nestjs/common'
import { WebhookAuthGuard } from '../guards/webhook-auth.guard'
import { CodeReviewService } from '../services/code-review.service'
import {
  IGitLabWebhookEvent,
  IGitLabMRWebhookEvent,
  IReviewResponse,
} from '../interfaces/gitlab.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { IConfigService } from '@/shared/interfaces/config.interface'
import { CONFIG_TOKEN } from '@/shared/shared.module'
import {
  GITLAB_WEBHOOK_EVENTS,
  GITLAB_MR_ACTIONS,
} from '../constants/gitlab.constants'

/**
 * GitLab Webhook 控制器
 */
@Controller('gitlab/webhook')
@UseGuards(WebhookAuthGuard)
export class GitLabWebhookController {
  private readonly gitlabUrl: string
  private readonly gitlabToken: string
  private readonly autoReviewEnabled: boolean
  private readonly aiProvider: string

  constructor(
    private readonly codeReviewService: CodeReviewService,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger,
    @Inject(CONFIG_TOKEN) private readonly configService: IConfigService
  ) {
    // 从配置中获取 GitLab 相关配置
    this.gitlabUrl = this.configService.get(
      'GITLAB_URL',
      'https://gitlab.com'
    )
    this.gitlabToken = this.configService.get('GITLAB_TOKEN', '')
    this.autoReviewEnabled = this.configService.getBoolean(
      'GITLAB_AUTO_REVIEW_ENABLED',
      true
    )
    this.aiProvider = this.configService.get('GITLAB_AI_PROVIDER', 'deepseek')

    this.logger.info(
      `GitLab Webhook 控制器初始化: url=${this.gitlabUrl}, autoReview=${this.autoReviewEnabled}, aiProvider=${this.aiProvider}`,
      'GitLabWebhookController'
    )
  }

  /**
   * 接收 GitLab Webhook 事件
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Headers('x-gitlab-event') gitlabEvent: string,
    @Body() payload: IGitLabWebhookEvent
  ): Promise<{ message: string; data?: any }> {
    this.logger.info(
      `收到 GitLab Webhook 事件: ${gitlabEvent}`,
      'GitLabWebhookController'
    )

    // 验证必要的配置
    if (!this.gitlabToken) {
      throw new BadRequestException(
        '未配置 GITLAB_TOKEN，无法执行代码审查'
      )
    }

    // 根据事件类型分发处理
    switch (payload.object_kind) {
      case GITLAB_WEBHOOK_EVENTS.MERGE_REQUEST:
        return await this.handleMergeRequestEvent(
          payload as IGitLabMRWebhookEvent
        )

      default:
        this.logger.info(
          `忽略事件类型: ${payload.object_kind}`,
          'GitLabWebhookController'
        )
        return {
          message: `事件类型 ${payload.object_kind} 已接收，但未处理`,
        }
    }
  }

  /**
   * 处理 MR 事件
   */
  private async handleMergeRequestEvent(
    event: IGitLabMRWebhookEvent
  ): Promise<{ message: string; data?: any }> {
    const { object_attributes, project } = event
    const { iid, action, state, target_project_id } = object_attributes

    this.logger.info(
      `处理 MR 事件: project=${project.id}, mr=${iid}, action=${action}, state=${state}`,
      'GitLabWebhookController'
    )

    // 只处理打开或更新的 MR
    if (
      action !== GITLAB_MR_ACTIONS.OPEN &&
      action !== GITLAB_MR_ACTIONS.UPDATE
    ) {
      return {
        message: `MR 动作 ${action} 不需要审查`,
      }
    }

    // 只处理 opened 状态的 MR
    if (state !== 'opened') {
      return {
        message: `MR 状态 ${state} 不需要审查`,
      }
    }

    // 检查是否启用自动审查
    if (!this.autoReviewEnabled) {
      this.logger.info('自动审查已禁用', 'GitLabWebhookController')
      return {
        message: '自动审查已禁用',
      }
    }

    // 执行代码审查
    try {
      const reviewResponse = await this.codeReviewService.reviewMergeRequest({
        projectId: target_project_id,
        mrIid: iid,
        gitlabToken: this.gitlabToken,
        gitlabUrl: this.gitlabUrl,
        aiProvider: this.aiProvider,
      })

      return {
        message: '代码审查完成',
        data: reviewResponse,
      }
    } catch (error) {
      this.logger.error(
        `代码审查失败: project=${target_project_id}, mr=${iid}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabWebhookController'
      )

      // 返回成功状态，避免 GitLab 重试
      return {
        message: '代码审查失败',
        data: {
          error: error instanceof Error ? error.message : String(error),
        },
      }
    }
  }

  /**
   * 手动触发代码审查
   */
  @Post('review')
  @HttpCode(HttpStatus.OK)
  async manualReview(
    @Body()
    body: {
      projectId: number
      mrIid: number
      gitlabUrl?: string
      gitlabToken?: string
      aiProvider?: string
    }
  ): Promise<IReviewResponse> {
    const {
      projectId,
      mrIid,
      gitlabUrl = this.gitlabUrl,
      gitlabToken = this.gitlabToken,
      aiProvider = this.aiProvider,
    } = body

    if (!gitlabToken) {
      throw new BadRequestException(
        '未提供 gitlabToken 且未配置 GITLAB_TOKEN'
      )
    }

    this.logger.info(
      `手动触发代码审查: project=${projectId}, mr=${mrIid}`,
      'GitLabWebhookController'
    )

    return await this.codeReviewService.reviewMergeRequest({
      projectId,
      mrIid,
      gitlabToken,
      gitlabUrl,
      aiProvider,
    })
  }

  /**
   * 获取缓存统计信息
   */
  @Get('cache/stats')
  @HttpCode(HttpStatus.OK)
  async getCacheStats(): Promise<any> {
    this.logger.info('获取缓存统计信息', 'GitLabWebhookController')
    return this.codeReviewService.getCacheStats()
  }

  /**
   * 清除审查缓存
   */
  @Delete('cache')
  @HttpCode(HttpStatus.OK)
  async clearCache(): Promise<{ message: string }> {
    this.logger.info('清除审查缓存', 'GitLabWebhookController')
    this.codeReviewService.clearCache()
    return {
      message: '缓存已清空',
    }
  }
}

