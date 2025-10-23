/**
 * AI 服务接口定义
 */

/**
 * AI 提供商枚举
 */
export enum AIProvider {
  OPENAI = 'openai',           // OpenAI GPT系列
  CLAUDE = 'claude',           // Anthropic Claude
  GEMINI = 'gemini',           // Google Gemini
  QIANWEN = 'qianwen',         // 阿里千问
  DEEPSEEK = 'deepseek',       // DeepSeek
  DOUBAO = 'doubao',           // 字节豆包
  ERNIE = 'ernie',             // 百度文心
  CHATGLM = 'chatglm',         // 智谱 ChatGLM
  SPARK = 'spark',             // 讯飞星火
}

/**
 * AI 模型枚举
 */
export enum AIModel {
  // OpenAI 模型
  GPT_4O = 'gpt-4o',
  GPT_4O_MINI = 'gpt-4o-mini',
  GPT_4_TURBO = 'gpt-4-turbo',
  GPT_4 = 'gpt-4',
  GPT_35_TURBO = 'gpt-3.5-turbo',
  
  // Claude 模型
  CLAUDE_3_OPUS = 'claude-3-opus-20240229',
  CLAUDE_3_SONNET = 'claude-3-sonnet-20240229',
  CLAUDE_3_HAIKU = 'claude-3-haiku-20240307',
  CLAUDE_35_SONNET = 'claude-3-5-sonnet-20241022',
  
  // Gemini 模型
  GEMINI_PRO = 'gemini-pro',
  GEMINI_PRO_VISION = 'gemini-pro-vision',
  
  // 国产模型
  QIANWEN_TURBO = 'qwen-turbo',
  QIANWEN_PLUS = 'qwen-plus',
  QIANWEN_MAX = 'qwen-max',
  DEEPSEEK_CHAT = 'deepseek-chat',
  DEEPSEEK_CODER = 'deepseek-coder',
  GLM_4 = 'glm-4',
  GLM_4V = 'glm-4v',
  ERNIE_4 = 'ernie-4.0',
  ERNIE_35 = 'ernie-3.5',
}

/**
 * 消息角色
 */
export enum MessageRole {
  SYSTEM = 'system',
  USER = 'user',
  ASSISTANT = 'assistant',
}

/**
 * 消息内容类型
 */
export enum ContentType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
  AUDIO = 'audio',
}

/**
 * 消息内容接口
 */
export interface IMessageContent {
  /**
   * 内容类型
   */
  type: ContentType

  /**
   * 文本内容（当 type 为 text 时）
   */
  text?: string

  /**
   * 图片URL或Base64（当 type 为 image 时）
   */
  imageUrl?: string

  /**
   * 文件URL或路径（当 type 为 file 时）
   */
  fileUrl?: string

  /**
   * 音频URL或路径（当 type 为 audio 时）
   */
  audioUrl?: string

  /**
   * MIME类型
   */
  mimeType?: string
}

/**
 * 消息接口
 */
export interface IMessage {
  /**
   * 消息角色
   */
  role: MessageRole

  /**
   * 消息内容（可以是字符串或内容数组）
   */
  content: string | IMessageContent[]

  /**
   * 消息名称（可选）
   */
  name?: string
}

/**
 * AI 请求参数
 */
export interface IAIRequest {
  /**
   * AI 提供商
   */
  provider: AIProvider

  /**
   * AI 模型（可选，使用默认模型）
   */
  model?: AIModel | string

  /**
   * 消息列表
   */
  messages: IMessage[]

  /**
   * 系统提示词（可选，会被转换为 system 消息）
   */
  systemPrompt?: string

  /**
   * 温度参数 (0-2)，控制随机性
   */
  temperature?: number

  /**
   * 最大生成token数
   */
  maxTokens?: number

  /**
   * Top-P 采样参数
   */
  topP?: number

  /**
   * 流式输出
   */
  stream?: boolean

  /**
   * 其他提供商特定的参数
   */
  extra?: Record<string, any>
}

/**
 * AI 响应接口
 */
export interface IAIResponse {
  /**
   * 成功状态
   */
  success: boolean

  /**
   * 提供商
   */
  provider: AIProvider

  /**
   * 使用的模型
   */
  model: string

  /**
   * 生成的内容
   */
  content: string

  /**
   * 原始响应（调试用）
   */
  rawResponse?: any

  /**
   * 使用的 token 数
   */
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }

  /**
   * 错误信息（如果失败）
   */
  error?: string

  /**
   * 请求时间戳
   */
  timestamp: Date

  /**
   * 处理耗时（毫秒）
   */
  duration?: number
}

/**
 * AI 流式响应接口
 */
export interface IAIStreamChunk {
  /**
   * 增量内容
   */
  delta: string

  /**
   * 是否完成
   */
  done: boolean

  /**
   * 原始chunk数据
   */
  rawChunk?: any
}

/**
 * AI Provider 配置接口
 */
export interface IAIProviderConfig {
  /**
   * API Key
   */
  apiKey: string

  /**
   * API Base URL（可选）
   */
  baseUrl?: string

  /**
   * 默认模型
   */
  defaultModel?: string

  /**
   * 超时时间（毫秒）
   */
  timeout?: number

  /**
   * 重试次数
   */
  maxRetries?: number

  /**
   * 其他配置
   */
  extra?: Record<string, any>
}

/**
 * AI Provider 抽象接口
 */
export interface IAIProvider {
  /**
   * 提供商名称
   */
  readonly provider: AIProvider

  /**
   * 支持的模型列表
   */
  readonly supportedModels: string[]

  /**
   * 初始化
   */
  initialize(config: IAIProviderConfig): void

  /**
   * 聊天补全
   */
  chat(request: IAIRequest): Promise<IAIResponse>

  /**
   * 流式聊天
   */
  chatStream(request: IAIRequest): AsyncGenerator<IAIStreamChunk>

  /**
   * 检查健康状态
   */
  healthCheck(): Promise<boolean>
}

