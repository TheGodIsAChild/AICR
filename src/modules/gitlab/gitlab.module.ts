/**
 * GitLab 模块
 * 提供 GitLab 集成和代码审查功能
 */

import { Module } from '@nestjs/common'
import { GitLabWebhookController } from './controllers/gitlab-webhook.controller'
import { GitLabApiService } from './services/gitlab-api.service'
import { CodeReviewService } from './services/code-review.service'
import { ReviewCacheService } from './services/review-cache.service'
import { WebhookAuthGuard } from './guards/webhook-auth.guard'
import { AIModule } from '../ai/ai.module'

/**
 * GitLab 模块
 */
@Module({
  imports: [AIModule],
  controllers: [GitLabWebhookController],
  providers: [
    GitLabApiService,
    CodeReviewService,
    ReviewCacheService,
    WebhookAuthGuard,
  ],
  exports: [GitLabApiService, CodeReviewService, ReviewCacheService],
})
export class GitLabModule {}

