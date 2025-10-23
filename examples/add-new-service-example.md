# 添加新服务示例

## 场景：添加一个邮件服务

### 1. 定义服务接口

```typescript
// src/shared/interfaces/email.interface.ts
export interface IEmailService {
  sendEmail(to: string, subject: string, body: string): Promise<void>
  sendTemplateEmail(to: string, template: string, data: any): Promise<void>
}
```

### 2. 实现服务类

```typescript
// src/shared/services/email.service.ts
import { injectable, inject } from 'inversify'
import { TYPES } from '@/core/di'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { IEmailService } from '@/shared/interfaces/email.interface'

@injectable()
export class EmailService implements IEmailService {
  constructor(
    @inject(TYPES.Logger) private logger: ILogger,
    @inject(TYPES.ConfigService) private config: IConfigService
  ) {}

  async sendEmail(to: string, subject: string, body: string): Promise<void> {
    this.logger.info(`发送邮件到: ${to}`, 'EmailService')
    
    // 实现邮件发送逻辑
    const smtpHost = this.config.get('SMTP_HOST')
    const smtpPort = this.config.get('SMTP_PORT', '587')
    
    // 邮件发送实现...
    this.logger.info('邮件发送成功', 'EmailService')
  }

  async sendTemplateEmail(to: string, template: string, data: any): Promise<void> {
    this.logger.info(`发送模板邮件: ${template} 到: ${to}`, 'EmailService')
    
    // 实现模板邮件发送逻辑...
    this.logger.info('模板邮件发送成功', 'EmailService')
  }
}
```

### 3. 添加类型定义（如果需要）

```typescript
// src/core/di/types.ts
export const SERVICE_TYPES = {
  // 现有类型...
  EmailService: Symbol.for('EmailService'), // 添加新的服务类型
}
```

### 4. 在注册表中配置服务

```typescript
// src/core/di/service-registry.ts
export const businessServiceRegistrations: ServiceRegistrationConfig[] = [
  // 现有配置...
  
  {
    identifier: TYPES.EmailService,
    implementation: EmailService,
    scope: 'singleton',
    dependencies: [TYPES.Logger, TYPES.ConfigService],
    tags: ['business', 'email', 'notification'],
    priority: 45,
    description: '邮件发送服务，支持普通邮件和模板邮件',
    condition: () => !!process.env.SMTP_HOST, // 仅在配置了 SMTP 时注册
    lazy: true, // 延迟初始化，按需创建
  },
]
```

### 5. 创建 NestJS 提供者（如果需要在控制器中使用）

```typescript
// src/shared/providers/email.provider.ts
import { Provider } from '@nestjs/common'
import { getService, TYPES } from '@/core/di'
import { IEmailService } from '@/shared/interfaces/email.interface'

export const EmailServiceProvider: Provider = {
  provide: 'EMAIL_SERVICE',
  useFactory: () => getService<IEmailService>(TYPES.EmailService),
}

export const EMAIL_SERVICE_TOKEN = 'EMAIL_SERVICE'
```

### 6. 在控制器中使用

```typescript
// src/modules/notification/notification.controller.ts
import { Controller, Post, Body, Inject } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { EMAIL_SERVICE_TOKEN } from '@/shared/providers/email.provider'
import { IEmailService } from '@/shared/interfaces/email.interface'

@ApiTags('通知')
@Controller('notifications')
export class NotificationController {
  constructor(
    @Inject(EMAIL_SERVICE_TOKEN) private emailService: IEmailService
  ) {}

  @Post('send-email')
  @ApiOperation({ summary: '发送邮件' })
  async sendEmail(@Body() emailData: { to: string; subject: string; body: string }) {
    await this.emailService.sendEmail(emailData.to, emailData.subject, emailData.body)
    return { success: true, message: '邮件发送成功' }
  }
}
```

### 7. 在模块中注册提供者

```typescript
// src/modules/notification/notification.module.ts
import { Module } from '@nestjs/common'
import { NotificationController } from './notification.controller'
import { EmailServiceProvider } from '@/shared/providers/email.provider'

@Module({
  controllers: [NotificationController],
  providers: [EmailServiceProvider],
})
export class NotificationModule {}

// 在主模块中导入
// src/modules/app/app.module.ts
@Module({
  imports: [NotificationModule], // 添加新模块
  controllers: [AppController],
  providers: [LoggerProvider],
})
export class AppModule {}
```

## 🎯 完成！

现在您的邮件服务已经：

1. ✅ **在注册表中配置** - 通过配置驱动注册
2. ✅ **自动注册到容器** - 容器初始化时自动注册
3. ✅ **支持依赖注入** - 可以注入到其他服务中
4. ✅ **可在控制器中使用** - 通过 NestJS 提供者桥接
5. ✅ **完整的生命周期** - 支持初始化、运行、清理
6. ✅ **条件注册** - 仅在配置了 SMTP 时注册
7. ✅ **延迟初始化** - 按需创建，提高启动性能

这就是使用注册表方式添加新服务的完整流程！
