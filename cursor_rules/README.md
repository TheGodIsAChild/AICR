# KOA-AICR 项目

## 项目简介

KOA-AICR 是一个基于 NestJS 的现代化后端应用程序，采用 TypeScript 开发，集成了依赖注入、JWT 认证、MongoDB 数据存储和大模型 AI 服务。项目遵循谷歌开发规范，提供高质量、可维护的代码结构。

## 技术栈

### 核心框架
- **NestJS** - 渐进式 Node.js 框架
- **TypeScript** - 类型安全的 JavaScript 超集
- **Inversify.js** - 强大的依赖注入容器

### 认证与安全
- **JWT** - JSON Web Token 认证
- **Passport** - 认证中间件
- **bcrypt** - 密码加密

### 数据存储
- **MongoDB** - NoSQL 文档数据库
- **Mongoose** - MongoDB 对象建模工具

### AI 集成
- **多模型支持** - 支持 OpenAI、Anthropic 等多种大模型
- **模型切换** - 运行时动态切换 AI 模型
- **配置化管理** - 通过配置文件管理模型参数

### 开发工具
- **ESLint** - 代码质量检查
- **Prettier** - 代码格式化
- **Jest** - 单元测试框架
- **Swagger** - API 文档生成

## 项目特性

### 🏗️ 架构设计
- **模块化架构** - 基于 NestJS 的模块化设计
- **依赖注入** - 使用 Inversify.js 实现 IoC 容器
- **装饰器模式** - 广泛使用装饰器简化开发
- **分层架构** - Controller -> Service -> Repository 分层

### 🔐 安全特性
- **JWT 认证** - 无状态的用户认证
- **角色权限** - 基于角色的访问控制 (RBAC)
- **输入验证** - 严格的数据验证和清理
- **安全配置** - 敏感信息环境变量管理

### 🤖 AI 集成
- **多模型支持** - 同时支持多种大语言模型
- **动态切换** - 运行时切换不同的 AI 模型
- **统一接口** - 提供统一的 AI 服务接口
- **配置管理** - 灵活的模型配置和参数调整

### 📊 数据管理
- **MongoDB 集成** - 高性能的文档数据库
- **Schema 验证** - 严格的数据模型定义
- **索引优化** - 数据库查询性能优化
- **事务支持** - 数据一致性保障

## 开发规范

### 代码风格
项目严格遵循 **Google TypeScript Style Guide**：

- **命名规范**：
  - 类名：PascalCase (`UserService`)
  - 接口：PascalCase + I 前缀 (`IUserRepository`)
  - 方法：camelCase (`getUserById`)
  - 常量：SCREAMING_SNAKE_CASE (`JWT_SECRET`)
  - 文件：kebab-case (`user.service.ts`)

- **格式规范**：
  - 2 个空格缩进
  - 100 字符行长度限制
  - 单引号字符串
  - 尾随逗号

### 架构模式

#### 依赖注入示例
```typescript
@injectable()
export class UserService {
  constructor(
    @inject(TYPES.UserRepository) private userRepository: IUserRepository,
    @inject(TYPES.Logger) private logger: ILogger
  ) {}
}
```

#### 控制器示例
```typescript
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  @Get()
  async findAll(): Promise<User[]> {
    return this.userService.findAll()
  }
}
```

#### AI 服务示例
```typescript
@injectable()
export class AIService implements IAIService {
  async generateResponse(prompt: string, model?: string): Promise<string> {
    const targetModel = model || this.currentModel
    // 模型调用逻辑
  }
}
```

## 项目结构

```
src/
├── common/                 # 通用模块
│   ├── decorators/         # 自定义装饰器
│   ├── filters/            # 异常过滤器
│   ├── guards/             # 路由守卫
│   ├── interceptors/       # 拦截器
│   └── pipes/              # 数据管道
├── config/                 # 配置管理
│   ├── database.config.ts  # 数据库配置
│   ├── jwt.config.ts       # JWT 配置
│   └── ai.config.ts        # AI 模型配置
├── modules/                # 业务模块
│   ├── auth/               # 认证模块
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   └── strategies/
│   ├── user/               # 用户模块
│   │   ├── user.controller.ts
│   │   ├── user.service.ts
│   │   ├── user.repository.ts
│   │   ├── user.entity.ts
│   │   └── dto/
│   └── ai/                 # AI 模块
│       ├── ai.controller.ts
│       ├── ai.service.ts
│       ├── ai.module.ts
│       └── models/
├── shared/                 # 共享模块
│   ├── interfaces/         # 接口定义
│   ├── types/              # 类型定义
│   ├── utils/              # 工具函数
│   └── constants/          # 常量定义
├── container.ts            # IoC 容器配置
├── types.ts                # 依赖注入类型
└── main.ts                 # 应用入口
```

## 环境配置

### 环境变量示例
```env
# 应用配置
NODE_ENV=development
PORT=3000

# 数据库配置
DATABASE_URL=mongodb://localhost:27017/koa-aicr
DATABASE_NAME=koa-aicr

# JWT 配置
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_REFRESH_EXPIRES_IN=30d

# AI 模型配置
DEFAULT_AI_MODEL=gpt-3.5-turbo
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=your-anthropic-api-key
GOOGLE_AI_API_KEY=your-google-ai-api-key

# 日志配置
LOG_LEVEL=info
LOG_FILE_PATH=./logs/app.log

# 安全配置
BCRYPT_SALT_ROUNDS=12
RATE_LIMIT_TTL=60
RATE_LIMIT_LIMIT=100
```

## API 文档

项目集成了 Swagger 自动生成 API 文档：

- **开发环境**: `http://localhost:3000/api/docs`
- **生产环境**: 根据部署域名访问 `/api/docs`

### 主要 API 端点

#### 认证相关
- `POST /auth/login` - 用户登录
- `POST /auth/register` - 用户注册
- `POST /auth/refresh` - 刷新令牌
- `POST /auth/logout` - 用户登出

#### 用户管理
- `GET /users` - 获取用户列表
- `GET /users/:id` - 获取用户详情
- `PUT /users/:id` - 更新用户信息
- `DELETE /users/:id` - 删除用户

#### AI 服务
- `POST /ai/generate` - 生成 AI 响应
- `GET /ai/models` - 获取可用模型列表
- `PUT /ai/model` - 切换 AI 模型
- `GET /ai/config` - 获取当前配置

## 开发指南

### 本地开发环境搭建

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd KOA-AICR
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **配置环境变量**
   ```bash
   cp .env.example .env
   # 编辑 .env 文件，填入实际配置
   ```

4. **启动数据库**
   ```bash
   # 使用 Docker 启动 MongoDB
   docker run -d -p 27017:27017 --name mongodb mongo:latest
   ```

5. **启动开发服务器**
   ```bash
   npm run start:dev
   ```

### 开发流程

1. **创建新功能分支**
   ```bash
   git checkout -b feature/new-feature
   ```

2. **编写代码**
   - 遵循项目代码规范
   - 使用依赖注入模式
   - 编写单元测试

3. **代码检查**
   ```bash
   npm run lint
   npm run test
   ```

4. **提交代码**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   git push origin feature/new-feature
   ```

### 测试策略

- **单元测试**: 使用 Jest 进行服务层和工具函数测试
- **集成测试**: 测试 API 端点和数据库交互
- **E2E 测试**: 端到端业务流程测试

```bash
# 运行所有测试
npm run test

# 运行测试并生成覆盖率报告
npm run test:cov

# 运行 E2E 测试
npm run test:e2e
```

## 部署指南

### Docker 部署

1. **构建镜像**
   ```bash
   docker build -t koa-aicr .
   ```

2. **运行容器**
   ```bash
   docker run -d -p 3000:3000 --env-file .env koa-aicr
   ```

### 生产环境配置

- 使用 PM2 进行进程管理
- 配置 Nginx 反向代理
- 设置 SSL 证书
- 配置日志轮转
- 设置监控和告警

## 贡献指南

### 代码贡献流程

1. Fork 项目到个人仓库
2. 创建功能分支
3. 编写代码和测试
4. 提交 Pull Request
5. 代码审查和合并

### 代码审查标准

- 代码符合项目规范
- 包含必要的单元测试
- API 变更需要更新文档
- 性能和安全考虑
- 向后兼容性

## 常见问题

### Q: 如何添加新的 AI 模型？
A: 在 `src/modules/ai/models/` 目录下创建新的模型适配器，实现 `IAIModel` 接口，然后在配置文件中注册。

### Q: 如何自定义认证策略？
A: 在 `src/modules/auth/strategies/` 目录下创建新的策略类，继承 Passport 策略，并在认证模块中注册。

### Q: 如何优化数据库查询性能？
A: 使用 MongoDB 索引、实现查询缓存、优化聚合管道、使用分页查询等方式。

### Q: 如何处理大文件上传？
A: 使用流式处理、分片上传、云存储服务等方式处理大文件。

## 许可证

本项目采用 MIT 许可证，详情请参阅 [LICENSE](LICENSE) 文件。

## 联系方式

- 项目维护者: [维护者姓名]
- 邮箱: [联系邮箱]
- 项目地址: [GitHub 仓库地址]

---

**注意**: 本项目仍在积极开发中，API 可能会发生变化。建议在生产环境使用前进行充分测试。
