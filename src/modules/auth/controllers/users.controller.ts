/**
 * 用户管理控制器
 * 提供用户CRUD操作接口（管理员功能）
 */

import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Inject,
} from '@nestjs/common'
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger'
import { IUserStorage } from '../interfaces/user-storage.interface'
import { IUpdateUserDto } from '../interfaces/user.interface'
import { Roles } from '../decorators/roles.decorator'
import { UserRole } from '../interfaces/user.interface'
import { CurrentUser } from '../decorators/current-user.decorator'
import { IJwtPayload } from '../interfaces/auth.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'

/**
 * 用户管理控制器
 */
@ApiTags('用户管理')
@ApiBearerAuth('JWT-auth')
@Controller('users')
export class UsersController {
  constructor(
    @Inject('USER_STORAGE') private readonly userStorage: IUserStorage,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger
  ) {}

  /**
   * 获取所有用户（仅管理员）
   */
  @Roles(UserRole.ADMIN)
  @Get()
  @ApiOperation({
    summary: '获取所有用户',
    description: '获取系统中所有用户列表（仅管理员）',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getAllUsers() {
    try {
      const users = await this.userStorage.findAll()
      
      // 移除密码字段
      const safeUsers = users.map(user => {
        const { password, ...safeUser } = user
        return safeUser
      })

      return {
        success: true,
        message: '获取用户列表成功',
        data: {
          users: safeUsers,
          total: safeUsers.length,
        },
      }
    } catch (error) {
      this.logger.error(
        '获取用户列表失败',
        error instanceof Error ? error.stack : String(error),
        'UsersController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '获取用户列表失败',
      }
    }
  }

  /**
   * 获取指定用户信息
   */
  @Roles(UserRole.ADMIN)
  @Get(':id')
  @ApiOperation({
    summary: '获取用户信息',
    description: '获取指定用户的详细信息（仅管理员）',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  @ApiResponse({ status: 200, description: '获取成功' })
  @ApiResponse({ status: 404, description: '用户不存在' })
  async getUser(@Param('id') id: string) {
    try {
      const user = await this.userStorage.findById(id)
      
      if (!user) {
        return {
          success: false,
          message: '用户不存在',
        }
      }

      const { password, ...safeUser } = user

      return {
        success: true,
        message: '获取用户信息成功',
        data: { user: safeUser },
      }
    } catch (error) {
      this.logger.error(
        '获取用户信息失败',
        error instanceof Error ? error.stack : String(error),
        'UsersController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '获取用户信息失败',
      }
    }
  }

  /**
   * 获取当前用户个人资料
   */
  @Get('profile/me')
  @ApiOperation({
    summary: '获取个人资料',
    description: '获取当前登录用户的个人资料',
  })
  @ApiResponse({ status: 200, description: '获取成功' })
  async getMyProfile(@CurrentUser() currentUser: IJwtPayload) {
    try {
      const user = await this.userStorage.findById(currentUser.sub)
      
      if (!user) {
        return {
          success: false,
          message: '用户不存在',
        }
      }

      const { password, ...safeUser } = user

      return {
        success: true,
        message: '获取个人资料成功',
        data: { user: safeUser },
      }
    } catch (error) {
      this.logger.error(
        '获取个人资料失败',
        error instanceof Error ? error.stack : String(error),
        'UsersController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '获取个人资料失败',
      }
    }
  }

  /**
   * 更新用户信息（仅管理员）
   */
  @Roles(UserRole.ADMIN)
  @Put(':id')
  @ApiOperation({
    summary: '更新用户信息',
    description: '更新指定用户的信息（仅管理员）',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  @ApiResponse({ status: 200, description: '更新成功' })
  @ApiResponse({ status: 404, description: '用户不存在' })
  async updateUser(
    @Param('id') id: string,
    @Body() updateDto: IUpdateUserDto
  ) {
    try {
      const updatedUser = await this.userStorage.update(id, updateDto)
      
      if (!updatedUser) {
        return {
          success: false,
          message: '用户不存在',
        }
      }

      const { password, ...safeUser } = updatedUser

      this.logger.info(`管理员更新了用户: ${updatedUser.username}`, 'UsersController')

      return {
        success: true,
        message: '用户信息更新成功',
        data: { user: safeUser },
      }
    } catch (error) {
      this.logger.error(
        '更新用户信息失败',
        error instanceof Error ? error.stack : String(error),
        'UsersController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '更新用户信息失败',
      }
    }
  }

  /**
   * 删除用户（仅管理员）
   */
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  @ApiOperation({
    summary: '删除用户',
    description: '删除指定用户（仅管理员）',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  @ApiResponse({ status: 200, description: '删除成功' })
  @ApiResponse({ status: 404, description: '用户不存在' })
  async deleteUser(@Param('id') id: string) {
    try {
      const success = await this.userStorage.delete(id)
      
      if (!success) {
        return {
          success: false,
          message: '用户不存在或删除失败',
        }
      }

      this.logger.info(`管理员删除了用户: ${id}`, 'UsersController')

      return {
        success: true,
        message: '用户删除成功',
      }
    } catch (error) {
      this.logger.error(
        '删除用户失败',
        error instanceof Error ? error.stack : String(error),
        'UsersController'
      )
      return {
        success: false,
        message: error instanceof Error ? error.message : '删除用户失败',
      }
    }
  }
}

