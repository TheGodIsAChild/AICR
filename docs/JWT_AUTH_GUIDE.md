# JWT 用户权限校验使用指南

本文档介绍如何使用项目中的 JWT 认证系统。

## 📋 目录

- [功能概览](#功能概览)
- [快速开始](#快速开始)
- [API 接口](#api-接口)
- [使用装饰器](#使用装饰器)
- [测试认证](#测试认证)

## 🎯 功能概览

### 已实现功能

✅ **JWT Token 生成和验证**
- 访问 Token (Access Token) - 有效期 1 小时
- 刷新 Token (Refresh Token) - 有效期 7 天
- Token 版本控制（支持撤销所有 Token）

✅ **用户管理**
- JSON 文件存储用户数据（位于 `data/auth/users.json`）
- 密码使用 bcrypt 哈希加密（12 轮）
- 默认管理员账户：`admin` / `admin123`
- 支持用户角色：ADMIN, USER, GUEST

✅ **认证接口**
- 用户登录
- 用户注册
- Token 刷新
- 用户登出
- 获取当前用户信息

✅ **权限控制**
- 全局 JWT 认证守卫
- 基于角色的访问控制 (RBAC)
- 公开接口装饰器
- 当前用户装饰器

✅ **队列接口保护**
- 所有队列接口需要登录
- 管理操作（暂停、恢复、清理、清空）仅管理员可访问

## 🚀 快速开始

### 1. 配置环境变量

编辑 `.env` 文件：

```bash
# JWT 配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=1h
JWT_REFRESH_SECRET=your-refresh-secret-key-change-this-in-production
JWT_REFRESH_EXPIRES_IN=7d

# 安全配置
BCRYPT_SALT_ROUNDS=12
```

⚠️ **重要**：在生产环境中务必修改默认密钥！

### 2. 启动服务器

```bash
pnpm dev
```

服务器将在 `http://localhost:3000` 启动。

### 3. 访问 API 文档

打开浏览器访问：`http://localhost:3000/api/docs`

## 📡 API 接口

### 认证接口

#### 1. 用户登录

**POST** `/api/v1/auth/login`

```json
{
  "username": "admin",
  "password": "admin123"
}
```

**响应：**

```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "user": {
      "id": "user_xxx",
      "username": "admin",
      "email": "admin@example.com",
      "role": "admin",
      "isActive": true
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "tokenType": "Bearer",
      "expiresIn": 3600
    }
  }
}
```

#### 2. 用户注册

**POST** `/api/v1/auth/register`

```json
{
  "username": "newuser",
  "email": "user@example.com",
  "password": "password123"
}
```

#### 3. 刷新 Token

**POST** `/api/v1/auth/refresh`

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### 4. 用户登出

**POST** `/api/v1/auth/logout`

**Headers:**
```
Authorization: Bearer <accessToken>
```

#### 5. 获取当前用户信息

**GET** `/api/v1/auth/me`

**Headers:**
```
Authorization: Bearer <accessToken>
```

### 用户管理接口（管理员专用）

#### 1. 获取所有用户

**GET** `/api/v1/users`

**Headers:**
```
Authorization: Bearer <accessToken>
```

#### 2. 获取指定用户

**GET** `/api/v1/users/:id`

#### 3. 获取个人资料

**GET** `/api/v1/users/profile/me`

#### 4. 更新用户信息

**PUT** `/api/v1/users/:id`

```json
{
  "email": "newemail@example.com",
  "role": "admin",
  "isActive": true
}
```

#### 5. 删除用户

**DELETE** `/api/v1/users/:id`

### 队列接口（需要认证）

所有队列接口需要在请求头中携带 JWT Token：

**Headers:**
```
Authorization: Bearer <accessToken>
```

- `GET /api/v1/queue/status` - 获取队列状态（所有登录用户）
- `GET /api/v1/queue/stats` - 获取队列统计（所有登录用户）
- `POST /api/v1/queue/pause` - 暂停队列（仅管理员）
- `POST /api/v1/queue/resume` - 恢复队列（仅管理员）
- `POST /api/v1/queue/cleanup` - 清理队列（仅管理员）
- `POST /api/v1/queue/clear` - 清空队列（仅管理员）

## 🎨 使用装饰器

### 1. 公开接口装饰器 `@Public()`

标记不需要 JWT 认证的接口：

```typescript
import { Public } from '@/modules/auth/decorators/public.decorator'

@Controller('public')
export class PublicController {
  @Public()
  @Get('data')
  getPublicData() {
    return { message: '这是公开数据，无需登录' }
  }
}
```

### 2. 角色装饰器 `@Roles(...roles)`

限制接口只能由特定角色访问：

```typescript
import { Roles } from '@/modules/auth/decorators/roles.decorator'
import { UserRole } from '@/modules/auth/interfaces/user.interface'

@Controller('admin')
export class AdminController {
  // 仅管理员可访问
  @Roles(UserRole.ADMIN)
  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    // 删除用户逻辑
  }

  // 管理员和普通用户都可访问
  @Roles(UserRole.ADMIN, UserRole.USER)
  @Get('dashboard')
  getDashboard() {
    // 返回仪表板数据
  }
}
```

### 3. 当前用户装饰器 `@CurrentUser()`

获取当前登录用户信息：

```typescript
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator'
import { IJwtPayload } from '@/modules/auth/interfaces/auth.interface'

@Controller('posts')
export class PostsController {
  @Post()
  createPost(
    @CurrentUser() user: IJwtPayload,
    @Body() data: CreatePostDto
  ) {
    // user.sub - 用户ID
    // user.username - 用户名
    // user.role - 用户角色
    return this.postsService.create(user.sub, data)
  }

  // 只获取用户ID
  @Get('my')
  getMyPosts(@CurrentUser('sub') userId: string) {
    return this.postsService.findByUserId(userId)
  }
}
```

## 🧪 测试认证

### 使用 cURL 测试

#### 1. 登录获取 Token

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

#### 2. 使用 Token 访问受保护接口

```bash
curl -X GET http://localhost:3000/api/v1/queue/status \
  -H "Authorization: Bearer <your_access_token>"
```

#### 3. 测试管理员权限

```bash
# 暂停队列（仅管理员）
curl -X POST http://localhost:3000/api/v1/queue/pause \
  -H "Authorization: Bearer <admin_access_token>"
```

### 使用 Swagger UI 测试

1. 访问 `http://localhost:3000/api/docs`
2. 点击右上角的 "Authorize" 按钮
3. 先调用 `/auth/login` 接口获取 Token
4. 复制返回的 `accessToken`
5. 在 Authorize 对话框中输入：`Bearer <accessToken>`
6. 点击 "Authorize" 按钮
7. 现在可以测试受保护的接口了

## 🔒 安全建议

### 生产环境配置

1. **修改默认密钥**
   ```bash
   JWT_SECRET=使用强随机密钥
   JWT_REFRESH_SECRET=使用另一个强随机密钥
   ```

2. **缩短 Token 有效期**
   ```bash
   JWT_EXPIRES_IN=15m  # 15分钟
   JWT_REFRESH_EXPIRES_IN=7d
   ```

3. **启用 HTTPS**
   - 确保在生产环境中使用 HTTPS
   - 防止 Token 在传输过程中被窃取

4. **修改默认管理员密码**
   - 登录后立即修改默认管理员密码
   - 或删除默认账户，创建新的管理员账户

5. **限制刷新 Token 使用**
   - 刷新 Token 应该安全存储（HttpOnly Cookie）
   - 考虑实现 Token 轮换机制

### 密码策略

当前密码要求：
- 最小长度：6 个字符
- 建议增强：
  - 至少包含一个大写字母
  - 至少包含一个小写字母
  - 至少包含一个数字
  - 至少包含一个特殊字符

可以在 `src/modules/auth/services/auth.service.ts` 的 `validatePassword` 方法中修改。

## 🔄 迁移到 MongoDB

当前使用 JSON 文件存储用户数据，未来可以轻松迁移到 MongoDB：

1. 创建 MongoDB 用户存储服务实现 `IUserStorage` 接口
2. 在 `auth.module.ts` 中替换提供者：

```typescript
{
  provide: 'USER_STORAGE',
  useClass: MongoUserStorageService, // 替换 JsonUserStorageService
}
```

## 📚 相关文件

- **接口定义**：`src/modules/auth/interfaces/`
- **服务实现**：`src/modules/auth/services/`
- **守卫**：`src/modules/auth/guards/`
- **装饰器**：`src/modules/auth/decorators/`
- **控制器**：`src/modules/auth/controllers/`
- **用户数据**：`data/auth/users.json`

## ❓ 常见问题

### Q: Token 过期怎么办？

A: 使用 Refresh Token 刷新：

```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<your_refresh_token>"}'
```

### Q: 如何撤销用户的所有 Token？

A: 调用登出接口会增加用户的 Token 版本号，使所有现有 Token 失效：

```bash
curl -X POST http://localhost:3000/api/v1/auth/logout \
  -H "Authorization: Bearer <access_token>"
```

### Q: 如何添加新的用户角色？

A: 编辑 `src/modules/auth/interfaces/user.interface.ts`：

```typescript
export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  MODERATOR = 'moderator', // 新角色
  GUEST = 'guest',
}
```

### Q: 忘记管理员密码怎么办？

A: 删除 `data/auth/users.json` 文件，重启服务器会自动创建默认管理员账户。

## 📞 支持

如有问题，请查看：
- API 文档：`http://localhost:3000/api/docs`
- 项目 README：`README.md`
- 示例代码：`examples/`

