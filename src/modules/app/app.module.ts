import { Module } from '@nestjs/common'
import { AppController } from './app.controller'
import { SharedModule } from '@/shared/shared.module'
import { AuthModule } from '../auth/auth.module'
import { QueueModule } from '../queue.module'
import { AIModule } from '../ai/ai.module'
import { GitLabModule } from '../gitlab/gitlab.module'

/**
 * 应用主模块
 * 配置应用的核心功能
 */
@Module({
  imports: [
    SharedModule, // 共享模块（Logger、Config等）
    AuthModule,   // 认证模块
    QueueModule,  // 队列模块
    AIModule,     // AI 服务模块
    GitLabModule, // GitLab 集成模块
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
