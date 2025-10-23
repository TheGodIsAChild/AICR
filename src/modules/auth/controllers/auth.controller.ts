/**
 * 认证控制器
 * 提供登录、注册、token刷新等接口
 */

import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Inject,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common'
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger'
import { AuthService } from '../services/auth.service'
import {
  ILoginDto,
  IRegisterDto,
  IRefreshTokenDto,
} from '../interfaces/auth.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { Public } from '../decorators/public.decorator'

/**
 * 认证控制器
 */
@ApiTags('认证')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {}

  /**
   * 用户登录
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '用户登录',
    description: '使用用户名和密码登录，返回JWT token',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        username: { type: 'string', example: 'admin' },
        password: { type: 'string', example: 'admin123' },
      },
      required: ['username', 'password'],
    },
  })
  @ApiResponse({
    status: 200,
    description: '登录成功',
    schema: {
      type: 'object',
      properties: {
        user: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            username: { type: 'string' },
            email: { type: 'string' },
            role: { type: 'string' },
            isActive: { type: 'boolean' },
          },
        },
        tokens: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
            tokenType: { type: 'string', example: 'Bearer' },
            expiresIn: { type: 'number', example: 3600 },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: '用户名或密码错误' })
  async login(@Body() loginDto: ILoginDto) {
    try {
      const result = await this.authService.login(loginDto)
      return {
        success: true,
        message: '登录成功',
        data: result,
      }
    } catch (error) {
      this.logger.error(
        '登录失败',
        error instanceof Error ? error.stack : String(error),
        'AuthController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '登录失败',
      }
    }
  }

  /**
   * 用户注册
   */
  @Public()
  @Post('register')
  @ApiOperation({
    summary: '用户注册',
    description: '注册新用户账户',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        username: { type: 'string', example: 'newuser' },
        email: { type: 'string', example: 'user@example.com' },
        password: { type: 'string', example: 'password123' },
      },
      required: ['username', 'email', 'password'],
    },
  })
  @ApiResponse({
    status: 201,
    description: '注册成功',
  })
  @ApiResponse({ status: 400, description: '用户名或邮箱已存在' })
  async register(@Body() registerDto: IRegisterDto) {
    try {
      const result = await this.authService.register(registerDto)
      return {
        success: true,
        message: '注册成功',
        data: result,
      }
    } catch (error) {
      this.logger.error(
        '注册失败',
        error instanceof Error ? error.stack : String(error),
        'AuthController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '注册失败',
      }
    }
  }

  /**
   * 刷新token
   */
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '刷新访问token',
    description: '使用刷新token获取新的访问token',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refreshToken: { type: 'string', description: '刷新token' },
      },
      required: ['refreshToken'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Token刷新成功',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        refreshToken: { type: 'string' },
        tokenType: { type: 'string', example: 'Bearer' },
        expiresIn: { type: 'number', example: 3600 },
      },
    },
  })
  @ApiResponse({ status: 401, description: '刷新token无效或已过期' })
  async refreshToken(@Body() refreshTokenDto: IRefreshTokenDto) {
    try {
      const tokens = await this.authService.refreshToken(refreshTokenDto.refreshToken)
      return {
        success: true,
        message: 'Token刷新成功',
        data: tokens,
      }
    } catch (error) {
      this.logger.error(
        'Token刷新失败',
        error instanceof Error ? error.stack : String(error),
        'AuthController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Token刷新失败',
      }
    }
  }

  /**
   * 用户登出
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '用户登出',
    description: '登出当前用户，使所有token失效',
  })
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: '登出成功',
  })
  async logout(@Request() req: any) {
    try {
      // 如果有用户信息（从JWT守卫中获取）
      if (req.user && req.user.sub) {
        await this.authService.logout(req.user.sub)
      }
      
      return {
        success: true,
        message: '登出成功',
      }
    } catch (error) {
      this.logger.error(
        '登出失败',
        error instanceof Error ? error.stack : String(error),
        'AuthController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '登出失败',
      }
    }
  }

  /**
   * 获取当前用户信息
   */
  @Get('me')
  @ApiOperation({
    summary: '获取当前用户信息',
    description: '获取当前登录用户的详细信息',
  })
  @ApiBearerAuth('JWT-auth')
  @ApiResponse({
    status: 200,
    description: '获取成功',
  })
  @ApiResponse({
    status: 401,
    description: '未授权',
  })
  async getCurrentUser(@Request() req: any) {
    try {
      // 从JWT守卫中获取用户信息
      if (!req.user) {
        return {
          success: false,
          message: '未登录',
        }
      }

      return {
        success: true,
        message: '获取成功',
        data: {
          user: req.user,
        },
      }
    } catch (error) {
      this.logger.error(
        '获取用户信息失败',
        error instanceof Error ? error.stack : String(error),
        'AuthController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '获取失败',
      }
    }
  }
}

