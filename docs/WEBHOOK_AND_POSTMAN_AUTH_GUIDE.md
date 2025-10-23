# Webhook 和 Postman 使用 JWT 认证指南

本文档详细介绍如何在 Webhook 和 Postman 中使用 JWT 认证访问受保护的接口。

## 📋 目录

- [Postman 使用指南](#postman-使用指南)
- [Webhook 实现指南](#webhook-实现指南)
- [常见场景示例](#常见场景示例)
- [错误处理](#错误处理)

---

## 🔵 Postman 使用指南

### 方法一：手动添加 Token（快速测试）

#### 步骤 1：获取 Token

1. 创建一个新的 POST 请求
2. URL: `http://localhost:3000/api/v1/auth/login`
3. 选择 Body → raw → JSON
4. 输入登录信息：

```json
{
  "username": "admin",
  "password": "admin123"
}
```

5. 点击 **Send** 发送请求
6. 复制响应中的 `accessToken`

```json
{
  "success": true,
  "data": {
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
}
```

#### 步骤 2：使用 Token 访问受保护接口

1. 创建新的请求（例如：GET 队列状态）
2. URL: `http://localhost:3000/api/v1/queue/status`
3. 切换到 **Headers** 标签
4. 添加新的 Header：
   - Key: `Authorization`
   - Value: `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`（替换为你的 Token）

5. 点击 **Send** 发送请求

✅ 成功返回队列状态！

---

### 方法二：使用 Postman 变量（推荐）

#### 步骤 1：创建环境变量

1. 点击右上角的 **眼睛图标** → **Add** 创建新环境
2. 环境名称：`KOA-AICR Development`
3. 添加变量：
   - `baseUrl`: `http://localhost:3000/api/v1`
   - `accessToken`: 留空
   - `refreshToken`: 留空

4. 点击 **Save** 保存
5. 选择这个环境（右上角下拉菜单）

#### 步骤 2：创建登录请求并自动保存 Token

1. 创建 POST 请求
2. URL: `{{baseUrl}}/auth/login`
3. Body → raw → JSON:

```json
{
  "username": "admin",
  "password": "admin123"
}
```

4. 切换到 **Tests** 标签
5. 添加以下脚本（自动保存 Token）：

```javascript
// 解析响应
const response = pm.response.json();

// 如果登录成功，保存 Token 到环境变量
if (response.success && response.data.tokens) {
    pm.environment.set("accessToken", response.data.tokens.accessToken);
    pm.environment.set("refreshToken", response.data.tokens.refreshToken);
    
    console.log("✅ Token 已保存到环境变量");
    console.log("Access Token:", response.data.tokens.accessToken.substring(0, 50) + "...");
}
```

6. 点击 **Send** 执行登录
7. 查看 Console（底部），确认 Token 已保存

#### 步骤 3：配置认证

1. 创建新的请求（例如：GET 队列状态）
2. URL: `{{baseUrl}}/queue/status`
3. 切换到 **Authorization** 标签
4. Type 选择：**Bearer Token**
5. Token 输入：`{{accessToken}}`

6. 点击 **Send** 发送请求

✅ 自动使用环境变量中的 Token！

#### 步骤 4：创建 Collection 级别的认证（最佳实践）

1. 创建一个新的 Collection：`KOA-AICR API`
2. 右键 Collection → **Edit**
3. 切换到 **Authorization** 标签
4. Type 选择：**Bearer Token**
5. Token 输入：`{{accessToken}}`
6. 点击 **Update** 保存

7. 将所有请求添加到这个 Collection
8. 每个请求的 Authorization 设置为 **Inherit auth from parent**

✅ 所有请求自动继承 Collection 的认证配置！

---

### 方法三：自动刷新 Token（高级）

创建一个预请求脚本来自动刷新过期的 Token：

1. 编辑 Collection → **Pre-request Script**
2. 添加以下脚本：

```javascript
// 检查 Token 是否存在
const accessToken = pm.environment.get("accessToken");
const refreshToken = pm.environment.get("refreshToken");

// 如果没有 Token，跳过（需要先登录）
if (!accessToken) {
    console.log("⚠️ 未找到 Token，请先登录");
    return;
}

// 解码 Token 检查过期时间
function isTokenExpired(token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const exp = payload.exp * 1000; // 转换为毫秒
        const now = Date.now();
        
        // 提前 5 分钟刷新
        return (exp - now) < 300000;
    } catch (e) {
        return true;
    }
}

// 如果 Token 快过期，自动刷新
if (isTokenExpired(accessToken) && refreshToken) {
    console.log("🔄 Token 即将过期，正在刷新...");
    
    pm.sendRequest({
        url: pm.environment.get("baseUrl") + "/auth/refresh",
        method: 'POST',
        header: {
            'Content-Type': 'application/json'
        },
        body: {
            mode: 'raw',
            raw: JSON.stringify({
                refreshToken: refreshToken
            })
        }
    }, function (err, response) {
        if (err) {
            console.error("❌ 刷新 Token 失败:", err);
            return;
        }
        
        const data = response.json();
        if (data.success && data.data) {
            pm.environment.set("accessToken", data.data.accessToken);
            pm.environment.set("refreshToken", data.data.refreshToken);
            console.log("✅ Token 刷新成功");
        }
    });
}
```

---

## 🔴 Webhook 实现指南

### 场景一：在 Webhook 中调用需要认证的接口

当其他系统通过 Webhook 调用你的接口时，他们需要在请求头中携带 Token。

#### 示例：GitHub Webhook 调用你的接口

假设你需要在 GitHub 有新的 Push 时，调用你的队列接口创建任务。

**你的接口代码（已经实现）：**

```typescript
// src/controllers/queue.controller.ts
@Post('examples/email')
@ApiOperation({ summary: '发送邮件任务示例' })
async sendEmail(@Body() emailData: any) {
  // 这个接口需要 JWT 认证
  const task = await this.queueService.addTask('send_email', emailData);
  return { success: true, taskId: task.id };
}
```

**配置 Webhook 服务（例如：n8n, Zapier, Make）：**

1. **设置触发器**（例如：GitHub Push 事件）

2. **添加 HTTP 请求节点**
   - Method: `POST`
   - URL: `https://your-domain.com/api/v1/queue/examples/email`
   
3. **设置 Headers**：
   ```json
   {
     "Authorization": "Bearer YOUR_SERVICE_TOKEN_HERE",
     "Content-Type": "application/json"
   }
   ```

4. **设置 Body**：
   ```json
   {
     "to": "admin@example.com",
     "subject": "New Push to Repository",
     "content": "{{github.commit.message}}"
   }
   ```

---

### 场景二：创建专用的 Webhook Token

为了安全，建议为每个 Webhook 创建专用的用户和 Token。

#### 步骤 1：创建 Webhook 专用用户

使用 Postman 或 curl：

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "webhook_github",
    "email": "webhook-github@example.com",
    "password": "STRONG_RANDOM_PASSWORD_HERE"
  }'
```

#### 步骤 2：获取长期 Token

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "webhook_github",
    "password": "STRONG_RANDOM_PASSWORD_HERE"
  }'
```

保存返回的 `accessToken`（默认1小时过期）和 `refreshToken`（默认7天过期）。

#### 步骤 3：实现 Token 刷新机制

**方案 A：使用长期 Token（不推荐生产环境）**

修改环境变量延长 Token 有效期：

```bash
# .env
JWT_EXPIRES_IN=30d  # 30天过期（仅用于 Webhook 测试）
```

**方案 B：实现自动刷新（推荐）**

在你的 Webhook 服务中添加 Token 刷新逻辑：

```javascript
// webhook-client.js
class WebhookClient {
  constructor(baseUrl, refreshToken) {
    this.baseUrl = baseUrl;
    this.refreshToken = refreshToken;
    this.accessToken = null;
  }

  async refreshAccessToken() {
    const response = await fetch(`${this.baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: this.refreshToken })
    });

    const data = await response.json();
    if (data.success) {
      this.accessToken = data.data.accessToken;
      this.refreshToken = data.data.refreshToken;
      return true;
    }
    return false;
  }

  async callAPI(endpoint, method = 'GET', body = null) {
    // 如果没有 Token，先刷新
    if (!this.accessToken) {
      await this.refreshAccessToken();
    }

    let response = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : null
    });

    // 如果返回 401，刷新 Token 后重试
    if (response.status === 401) {
      const refreshed = await this.refreshAccessToken();
      if (refreshed) {
        response = await fetch(`${this.baseUrl}${endpoint}`, {
          method,
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: body ? JSON.stringify(body) : null
        });
      }
    }

    return await response.json();
  }
}

// 使用示例
const client = new WebhookClient(
  'http://localhost:3000/api/v1',
  'YOUR_REFRESH_TOKEN_HERE'
);

// 调用接口
const result = await client.callAPI('/queue/examples/email', 'POST', {
  to: 'user@example.com',
  subject: 'Test Email',
  content: 'This is a test'
});

console.log(result);
```

---

### 场景三：接收来自外部的 Webhook（需要验证调用方）

如果你需要接收外部系统的 Webhook，你可能需要验证请求的来源。

#### 创建公开的 Webhook 接收端点

```typescript
// src/controllers/webhook.controller.ts
import { Controller, Post, Body, Headers } from '@nestjs/common'
import { Public } from '@/modules/auth/decorators/public.decorator'

@Controller('webhooks')
export class WebhookController {
  
  // 公开端点 - 使用签名验证而非 JWT
  @Public()
  @Post('github')
  async handleGithubWebhook(
    @Body() payload: any,
    @Headers('x-hub-signature-256') signature: string
  ) {
    // 验证 GitHub 签名
    const isValid = this.verifyGithubSignature(payload, signature);
    if (!isValid) {
      return { error: 'Invalid signature' };
    }

    // 处理 Webhook 事件
    // 这里可以调用你的队列服务（内部调用，无需 Token）
    await this.queueService.addTask('process_github_event', payload);
    
    return { success: true };
  }

  private verifyGithubSignature(payload: any, signature: string): boolean {
    // 使用 GitHub Secret 验证签名
    const crypto = require('crypto');
    const secret = process.env.GITHUB_WEBHOOK_SECRET;
    const expectedSignature = 'sha256=' + 
      crypto.createHmac('sha256', secret)
        .update(JSON.stringify(payload))
        .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }
}
```

---

## 📚 常见场景示例

### 1. Postman Collection 导入

创建一个完整的 Postman Collection：

```json
{
  "info": {
    "name": "KOA-AICR API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "auth": {
    "type": "bearer",
    "bearer": [
      { "key": "token", "value": "{{accessToken}}", "type": "string" }
    ]
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Login",
          "event": [
            {
              "listen": "test",
              "script": {
                "exec": [
                  "const response = pm.response.json();",
                  "if (response.success && response.data.tokens) {",
                  "    pm.environment.set('accessToken', response.data.tokens.accessToken);",
                  "    pm.environment.set('refreshToken', response.data.tokens.refreshToken);",
                  "}"
                ]
              }
            }
          ],
          "request": {
            "method": "POST",
            "url": "{{baseUrl}}/auth/login",
            "body": {
              "mode": "raw",
              "raw": "{\n  \"username\": \"admin\",\n  \"password\": \"admin123\"\n}"
            }
          }
        }
      ]
    },
    {
      "name": "Queue",
      "item": [
        {
          "name": "Get Queue Status",
          "request": {
            "method": "GET",
            "url": "{{baseUrl}}/queue/status"
          }
        }
      ]
    }
  ]
}
```

保存为 `KOA-AICR.postman_collection.json`，然后在 Postman 中导入。

---

### 2. curl 脚本示例

```bash
#!/bin/bash

# 配置
BASE_URL="http://localhost:3000/api/v1"
USERNAME="admin"
PASSWORD="admin123"

# 1. 登录获取 Token
echo "🔐 正在登录..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USERNAME\",\"password\":\"$PASSWORD\"}")

# 提取 Token
ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.data.tokens.accessToken')

if [ "$ACCESS_TOKEN" = "null" ]; then
  echo "❌ 登录失败"
  exit 1
fi

echo "✅ 登录成功"
echo "Token: ${ACCESS_TOKEN:0:50}..."

# 2. 使用 Token 访问受保护接口
echo ""
echo "📊 获取队列状态..."
curl -X GET "$BASE_URL/queue/status" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  | jq '.'

# 3. 暂停队列（需要管理员权限）
echo ""
echo "⏸️  暂停队列..."
curl -X POST "$BASE_URL/queue/pause" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  | jq '.'

# 4. 恢复队列
echo ""
echo "▶️  恢复队列..."
curl -X POST "$BASE_URL/queue/resume" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  | jq '.'
```

保存为 `test-api.sh`，然后运行：
```bash
chmod +x test-api.sh
./test-api.sh
```

---

### 3. Python 脚本示例

```python
import requests
import json

class APIClient:
    def __init__(self, base_url, username, password):
        self.base_url = base_url
        self.username = username
        self.password = password
        self.access_token = None
        self.refresh_token = None
        
    def login(self):
        """登录获取 Token"""
        response = requests.post(
            f"{self.base_url}/auth/login",
            json={"username": self.username, "password": self.password}
        )
        data = response.json()
        
        if data.get('success'):
            self.access_token = data['data']['tokens']['accessToken']
            self.refresh_token = data['data']['tokens']['refreshToken']
            print("✅ 登录成功")
            return True
        
        print("❌ 登录失败:", data.get('message'))
        return False
    
    def get_headers(self):
        """获取请求头"""
        return {
            'Authorization': f'Bearer {self.access_token}',
            'Content-Type': 'application/json'
        }
    
    def get_queue_status(self):
        """获取队列状态"""
        response = requests.get(
            f"{self.base_url}/queue/status",
            headers=self.get_headers()
        )
        return response.json()
    
    def pause_queue(self):
        """暂停队列"""
        response = requests.post(
            f"{self.base_url}/queue/pause",
            headers=self.get_headers()
        )
        return response.json()
    
    def add_email_task(self, to, subject, content):
        """添加邮件任务"""
        response = requests.post(
            f"{self.base_url}/queue/examples/email",
            headers=self.get_headers(),
            json={
                "to": to,
                "subject": subject,
                "content": content
            }
        )
        return response.json()

# 使用示例
if __name__ == "__main__":
    client = APIClient(
        base_url="http://localhost:3000/api/v1",
        username="admin",
        password="admin123"
    )
    
    # 登录
    if client.login():
        # 获取队列状态
        status = client.get_queue_status()
        print(f"📊 队列状态: {json.dumps(status, indent=2)}")
        
        # 添加邮件任务
        result = client.add_email_task(
            to="user@example.com",
            subject="测试邮件",
            content="这是一封测试邮件"
        )
        print(f"📧 邮件任务: {json.dumps(result, indent=2)}")
```

---

## ❌ 错误处理

### 常见错误及解决方案

#### 1. 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "未提供认证token"
}
```

**原因**：缺少 Authorization 头
**解决**：添加 `Authorization: Bearer <token>` 头

---

#### 2. Token 过期

```json
{
  "statusCode": 401,
  "message": "Token已过期"
}
```

**解决**：使用 Refresh Token 刷新：

```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken": "YOUR_REFRESH_TOKEN"}'
```

---

#### 3. 403 Forbidden

```json
{
  "statusCode": 403,
  "message": "您没有权限访问此资源"
}
```

**原因**：用户角色不足（例如普通用户访问管理员接口）
**解决**：使用管理员账户登录

---

#### 4. Token 格式错误

```json
{
  "statusCode": 401,
  "message": "Token无效"
}
```

**常见错误**：
- ❌ `Authorization: eyJhbGci...`（缺少 Bearer）
- ✅ `Authorization: Bearer eyJhbGci...`

---

## 🎯 最佳实践

### Postman

1. ✅ 使用环境变量管理 Token
2. ✅ 使用 Collection 级别的认证
3. ✅ 在 Tests 脚本中自动保存 Token
4. ✅ 使用 Pre-request Script 自动刷新过期 Token

### Webhook

1. ✅ 为每个 Webhook 创建专用用户
2. ✅ 实现 Token 自动刷新机制
3. ✅ 使用环境变量存储敏感信息
4. ✅ 记录所有 Webhook 调用日志
5. ✅ 实现重试机制处理临时故障

### 安全建议

1. 🔒 永远不要在代码中硬编码 Token
2. 🔒 使用 HTTPS 传输 Token
3. 🔒 定期轮换 Webhook Token
4. 🔒 监控异常的 API 调用
5. 🔒 为 Webhook 用户设置最小权限

---

## 📞 需要帮助？

- API 文档：`http://localhost:3000/api/docs`
- 详细认证指南：`docs/JWT_AUTH_GUIDE.md`
- 测试命令：`test-auth.md`

祝你使用愉快！🎉

