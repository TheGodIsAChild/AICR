/**
 * 认证模块
 * 整合所有认证相关的服务、控制器和守卫
 */

import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { AuthController } from './controllers/auth.controller'
import { UsersController } from './controllers/users.controller'
import { AuthService } from './services/auth.service'
import { JwtService } from './services/jwt.service'
import { JsonUserStorageService } from './services/json-user-storage.service'
import { JwtAuthGuard } from './guards/jwt-auth.guard'
import { RolesGuard } from './guards/roles.guard'

/**
 * 认证模块
 */
@Module({
  imports: [],
  controllers: [
    AuthController,
    UsersController,
  ],
  providers: [
    // 服务
    AuthService,
    JwtService,
    {
      provide: 'USER_STORAGE',
      useClass: JsonUserStorageService,
    },
    // 全局守卫配置
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [
    AuthService,
    JwtService,
    'USER_STORAGE',
  ],
})
export class AuthModule {}

