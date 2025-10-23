/**
 * GitLab 常量定义
 */

/**
 * GitLab Webhook 事件类型
 */
export const GITLAB_WEBHOOK_EVENTS = {
  MERGE_REQUEST: 'merge_request',
  PUSH: 'push',
  NOTE: 'note',
  ISSUE: 'issue',
} as const

/**
 * GitLab MR 动作
 */
export const GITLAB_MR_ACTIONS = {
  OPEN: 'open',
  UPDATE: 'update',
  MERGE: 'merge',
  CLOSE: 'close',
  REOPEN: 'reopen',
} as const

/**
 * GitLab API 版本
 */
export const GITLAB_API_VERSION = 'v4'

/**
 * 代码审查提示词模板
 */
export const CODE_REVIEW_PROMPT_TEMPLATE = `你是一个专业的代码审查专家。请审查以下代码变更，并提供建设性的反馈。

请关注以下方面：
1. 代码质量和可维护性
2. 潜在的bug和错误处理
3. 性能问题
4. 安全漏洞
5. 代码风格和最佳实践
6. 可读性和文档

文件路径: {filePath}
变更类型: {changeType}

代码变更:
\`\`\`{fileExtension}
{diffContent}
\`\`\`

请以JSON数组格式返回审查结果，每个问题包含以下字段：
- lineNumber: 问题所在行号（相对于新文件）
- severity: 严重程度（info/warning/error）
- message: 问题描述
- suggestion: 改进建议（可选）
- category: 问题分类（可选）

如果没有发现问题，请返回空数组 []。
只返回JSON数组，不要包含其他文本。`

/**
 * 简化的代码审查提示词（用于大改动）
 */
export const CODE_REVIEW_SIMPLE_PROMPT_TEMPLATE = `你是一个专业的代码审查专家。以下是一个文件的变更信息：

文件路径: {filePath}
变更类型: {changeType}
新增行数: {addedLines}
删除行数: {deletedLines}

由于变更较大，请基于文件路径、变更类型和规模，提供整体性的审查建议。

请以JSON数组格式返回审查结果（最多3条建议），每个建议包含：
- lineNumber: 0（表示整体建议）
- severity: 严重程度（info/warning/error）
- message: 建议描述
- category: 建议分类

只返回JSON数组，不要包含其他文本。`

/**
 * 最大Diff大小（字符数）
 * 超过此大小将使用简化审查模式
 */
export const MAX_DIFF_SIZE = 5000

/**
 * 最大文件数量
 * 超过此数量将限制审查的文件数
 */
export const MAX_FILES_TO_REVIEW = 50

/**
 * 单个文件最大行数
 */
export const MAX_LINES_PER_FILE = 1000

/**
 * GitLab Webhook Token Header
 */
export const GITLAB_WEBHOOK_TOKEN_HEADER = 'x-gitlab-token'

/**
 * 支持的文件扩展名（用于代码审查）
 */
export const SUPPORTED_FILE_EXTENSIONS = [
  '.js',
  '.ts',
  '.jsx',
  '.tsx',
  '.vue',
  '.py',
  '.java',
  '.go',
  '.rs',
  '.c',
  '.cpp',
  '.cs',
  '.php',
  '.rb',
  '.swift',
  '.kt',
  '.scala',
  '.sql',
  '.sh',
  '.yml',
  '.yaml',
  '.json',
  '.xml',
] as const

/**
 * AI 提供商对编程语言的理解能力评分
 * 分数越高表示对该语言的理解能力越强
 */
export const AI_LANGUAGE_CAPABILITIES = {
  deepseek: {
    // DeepSeek 对中国开发者常用语言支持好
    default: 85,
    '.js': 90,
    '.ts': 95,
    '.jsx': 90,
    '.tsx': 95,
    '.vue': 90,
    '.py': 90,
    '.java': 85,
    '.go': 90,
    '.rs': 80,
    '.c': 85,
    '.cpp': 85,
    '.sql': 85,
  },
  openai: {
    // OpenAI GPT 全面但偏向主流语言
    default: 88,
    '.js': 92,
    '.ts': 93,
    '.jsx': 92,
    '.tsx': 93,
    '.py': 95,
    '.java': 90,
    '.go': 88,
    '.rs': 85,
    '.c': 90,
    '.cpp': 90,
    '.swift': 92,
    '.kt': 88,
  },
  claude: {
    // Claude 对代码理解和推理能力强
    default: 90,
    '.js': 93,
    '.ts': 95,
    '.jsx': 93,
    '.tsx': 95,
    '.py': 95,
    '.java': 92,
    '.go': 90,
    '.rs': 92,
    '.c': 90,
    '.cpp': 90,
    '.swift': 90,
  },
  gemini: {
    // Gemini 对多语言支持均衡
    default: 85,
    '.js': 88,
    '.ts': 90,
    '.py': 90,
    '.java': 88,
    '.go': 85,
    '.kt': 88,
  },
  doubao: {
    // 豆包对中文和常见语言支持好
    default: 82,
    '.js': 88,
    '.ts': 90,
    '.py': 88,
    '.java': 85,
    '.vue': 88,
  },
} as const

/**
 * 获取文件内容的提示词模板（当 diff 为 null 时使用）
 */
export const CODE_REVIEW_FILE_CONTENT_TEMPLATE = `你是一个专业的代码审查专家。请审查以下完整文件内容。

文件路径: {filePath}
文件类型: {fileExtension}
变更类型: {changeType}
文件大小: {fileSize} 行

由于文件变更较大，GitLab 未提供 diff 信息，以下是文件的完整内容：

\`\`\`{fileExtension}
{fileContent}
\`\`\`

请重点关注：
1. 整体代码架构和设计
2. 潜在的性能问题
3. 安全漏洞
4. 错误处理
5. 最佳实践

请以JSON数组格式返回审查结果（最多5条重要建议），每个建议包含：
- lineNumber: 0（表示整体建议）
- severity: 严重程度（info/warning/error）
- message: 建议描述
- suggestion: 改进建议（可选）
- category: 建议分类

只返回JSON数组，不要包含其他文本。`

