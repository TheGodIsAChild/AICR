# JWT 认证测试命令

## 测试步骤

### 1. 测试公开接口（无需认证）

```bash
curl http://localhost:3000/api/v1
```

### 2. 测试受保护接口（应该返回401）

```bash
curl http://localhost:3000/api/v1/queue/status
```

### 3. 用户登录

```bash
curl -X POST http://localhost:3000/api/v1/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"admin\",\"password\":\"admin123\"}"
```

复制返回的 `accessToken`，在下面的命令中替换 `<YOUR_TOKEN>`

### 4. 使用 Token 访问受保护接口

```bash
curl http://localhost:3000/api/v1/queue/status ^
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 5. 获取当前用户信息

```bash
curl http://localhost:3000/api/v1/auth/me ^
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 6. 测试管理员权限（暂停队列）

```bash
curl -X POST http://localhost:3000/api/v1/queue/pause ^
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 7. 恢复队列

```bash
curl -X POST http://localhost:3000/api/v1/queue/resume ^
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 8. 注册新用户

```bash
curl -X POST http://localhost:3000/api/v1/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"testuser\",\"email\":\"test@example.com\",\"password\":\"password123\"}"
```

### 9. 获取所有用户（管理员功能）

```bash
curl http://localhost:3000/api/v1/users ^
  -H "Authorization: Bearer <YOUR_TOKEN>"
```

### 10. 刷新 Token

```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh ^
  -H "Content-Type: application/json" ^
  -d "{\"refreshToken\":\"<YOUR_REFRESH_TOKEN>\"}"
```

## 使用 Swagger UI 测试（推荐）

1. 打开浏览器访问：http://localhost:3000/api/docs
2. 找到 "认证" 标签下的 `/auth/login` 接口
3. 点击 "Try it out"
4. 输入默认账户：
   - username: admin
   - password: admin123
5. 点击 "Execute"
6. 复制返回的 `accessToken`
7. 点击页面右上角的 "Authorize" 按钮
8. 输入：Bearer <YOUR_TOKEN>
9. 点击 "Authorize" 然后关闭
10. 现在可以测试所有需要认证的接口了！

## 预期结果

✅ 公开接口可以直接访问
✅ 受保护接口未认证时返回 401
✅ 使用正确的 Token 可以访问受保护接口
✅ 管理员可以执行管理操作（暂停、恢复队列等）
✅ 普通用户无法执行管理操作（返回 403）

