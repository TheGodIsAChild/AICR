/**
 * 代码审查服务
 * 集成 AI 分析功能进行代码审查
 */

import { Injectable, Inject } from '@nestjs/common'
import { AIService } from '@/modules/ai/services/ai.service'
import { GitLabApiService } from './gitlab-api.service'
import { ReviewCacheService } from './review-cache.service'
import {
  ICodeReviewResult,
  IReviewRequest,
  IReviewResponse,
  IGitLabDiff,
  IGitLabPosition,
  IGitLabMergeRequest,
} from '../interfaces/gitlab.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import {
  CODE_REVIEW_PROMPT_TEMPLATE,
  CODE_REVIEW_SIMPLE_PROMPT_TEMPLATE,
  CODE_REVIEW_FILE_CONTENT_TEMPLATE,
  MAX_DIFF_SIZE,
  MAX_FILES_TO_REVIEW,
  MAX_LINES_PER_FILE,
  SUPPORTED_FILE_EXTENSIONS,
  AI_LANGUAGE_CAPABILITIES,
} from '../constants/gitlab.constants'
import { IConfigService } from '@/shared/interfaces/config.interface'
import { CONFIG_TOKEN } from '@/shared/shared.module'

/**
 * 代码审查服务
 */
@Injectable()
export class CodeReviewService {
  private languageAIMapping: Record<string, string> = {}
  private languagePromptMapping: Record<string, string> = {}

  constructor(
    private readonly aiService: AIService,
    private readonly gitlabApiService: GitLabApiService,
    private readonly reviewCacheService: ReviewCacheService,
    @Inject(LOGGER_TOKEN) private readonly logger: ILogger,
    @Inject(CONFIG_TOKEN) private readonly configService: IConfigService
  ) {
    this.loadLanguageAIMapping()
    this.loadLanguagePromptMapping()
  }

  /**
   * 加载语言到 AI 的映射配置
   */
  private loadLanguageAIMapping(): void {
    try {
      const mapping = this.configService.get<string>('GITLAB_LANGUAGE_AI_MAPPING', '')
      if (mapping && typeof mapping === 'string') {
        // 格式: .ts=deepseek,.py=openai,.go=claude
        const pairs = mapping.split(',')
        for (const pair of pairs) {
          const [ext, ai] = pair.split('=')
          if (ext && ai) {
            this.languageAIMapping[ext.trim()] = ai.trim()
            this.logger.info(
              `语言 AI 映射: ${ext.trim()} -> ${ai.trim()}`,
              'CodeReviewService'
            )
          }
        }
      }
    } catch (error) {
      this.logger.warn(
        '加载语言 AI 映射配置失败，使用默认策略',
        'CodeReviewService'
      )
    }
  }

  /**
   * 加载语言到提示词的映射配置
   */
  private loadLanguagePromptMapping(): void {
    try {
      const mapping = this.configService.get<string>('GITLAB_LANGUAGE_PROMPT_MAPPING', '')
      if (mapping && typeof mapping === 'string') {
        // 格式: .ts=typescript_prompt,.py=python_prompt
        const pairs = mapping.split(',')
        for (const pair of pairs) {
          const [ext, promptKey] = pair.split('=')
          if (ext && promptKey) {
            const prompt = this.configService.get<string>(promptKey.trim(), '')
            if (prompt && typeof prompt === 'string') {
              this.languagePromptMapping[ext.trim()] = prompt
              this.logger.info(
                `语言提示词映射: ${ext.trim()} -> ${promptKey.trim()}`,
                'CodeReviewService'
              )
            }
          }
        }
      }
    } catch (error) {
      this.logger.warn(
        '加载语言提示词映射配置失败，使用默认模板',
        'CodeReviewService'
      )
    }
  }

  /**
   * 根据文件扩展名选择最佳 AI 提供商
   */
  private selectBestAI(fileExtension: string, defaultAI: string): string {
    // 1. 优先使用配置的映射
    if (this.languageAIMapping[fileExtension]) {
      this.logger.info(
        `使用配置的 AI: ${fileExtension} -> ${this.languageAIMapping[fileExtension]}`,
        'CodeReviewService'
      )
      return this.languageAIMapping[fileExtension]
    }

    // 2. 根据 AI 能力评分自动选择
    const availableAIs = Object.keys(AI_LANGUAGE_CAPABILITIES)
    let bestAI = defaultAI
    let bestScore = 0

    for (const ai of availableAIs) {
      const capabilities = AI_LANGUAGE_CAPABILITIES[ai as keyof typeof AI_LANGUAGE_CAPABILITIES]
      const score = capabilities[fileExtension as keyof typeof capabilities] || capabilities.default
      
      if (score > bestScore) {
        bestScore = score
        bestAI = ai
      }
    }

    this.logger.info(
      `自动选择 AI: ${fileExtension} -> ${bestAI} (评分: ${bestScore})`,
      'CodeReviewService'
    )

    return bestAI
  }

  /**
   * 获取文件对应的提示词模板
   */
  private getPromptTemplate(fileExtension: string, isSimple: boolean): string {
    // 1. 优先使用配置的提示词
    if (this.languagePromptMapping[fileExtension]) {
      return this.languagePromptMapping[fileExtension]
    }

    // 2. 使用默认模板
    return isSimple ? CODE_REVIEW_SIMPLE_PROMPT_TEMPLATE : CODE_REVIEW_PROMPT_TEMPLATE
  }

  /**
   * 获取缓存统计信息
   */
  getCacheStats() {
    return this.reviewCacheService.getStats()
  }

  /**
   * 清除审查缓存
   */
  clearCache(): void {
    this.reviewCacheService.clear()
  }

  /**
   * 执行代码审查
   */
  async reviewMergeRequest(
    request: IReviewRequest
  ): Promise<IReviewResponse> {
    const startTime = Date.now()
    const { projectId, mrIid, gitlabToken, gitlabUrl, aiProvider } = request

    this.logger.info(
      `开始代码审查: project=${projectId}, mr=${mrIid}`,
      'CodeReviewService'
    )

    try {
      // 1. 获取 MR 信息
      const mr = await this.gitlabApiService.getMergeRequest(
        gitlabUrl,
        gitlabToken,
        projectId,
        mrIid
      )

      // 2. 获取 MR 的 Diffs
      const diffs = await this.gitlabApiService.getMergeRequestDiffs(
        gitlabUrl,
        gitlabToken,
        projectId,
        mrIid
      )

      // 3. 过滤需要审查的文件
      const filesToReview = this.filterFilesToReview(diffs)

      this.logger.info(
        `需要审查的文件数: ${filesToReview.length}`,
        'CodeReviewService'
      )

      if (filesToReview.length === 0) {
        return {
          success: true,
          projectId,
          mrIid,
          reviewsCount: 0,
          commentsPosted: 0,
          duration: Date.now() - startTime,
        }
      }

      // 4. 对每个文件进行审查
      const allReviews: Array<{
        filePath: string
        reviews: ICodeReviewResult[]
      }> = []

      for (const diff of filesToReview) {
        try {
          const reviews = await this.reviewFile(
            diff,
            mr,
            aiProvider || 'deepseek'
          )
          if (reviews.length > 0) {
            allReviews.push({
              filePath: diff.new_path,
              reviews,
            })
          }
        } catch (error) {
          this.logger.error(
            `审查文件失败: ${diff.new_path}`,
            error instanceof Error ? error.stack : String(error),
            'CodeReviewService'
          )
        }
      }

      // 5. 发送审查评论
      const commentsPosted = await this.postReviewComments(
        gitlabUrl,
        gitlabToken,
        projectId,
        mrIid,
        mr,
        allReviews
      )

      const duration = Date.now() - startTime

      this.logger.info(
        `代码审查完成: project=${projectId}, mr=${mrIid}, reviews=${allReviews.length}, comments=${commentsPosted}, duration=${duration}ms`,
        'CodeReviewService'
      )

      return {
        success: true,
        projectId,
        mrIid,
        reviewsCount: allReviews.reduce((sum, r) => sum + r.reviews.length, 0),
        commentsPosted,
        duration,
      }
    } catch (error) {
      this.logger.error(
        `代码审查失败: project=${projectId}, mr=${mrIid}`,
        error instanceof Error ? error.stack : String(error),
        'CodeReviewService'
      )

      return {
        success: false,
        projectId,
        mrIid,
        reviewsCount: 0,
        commentsPosted: 0,
        errors: [error instanceof Error ? error.message : String(error)],
        duration: Date.now() - startTime,
      }
    }
  }

  /**
   * 过滤需要审查的文件
   */
  private filterFilesToReview(diffs: IGitLabDiff[]): IGitLabDiff[] {
    const filtered = diffs.filter((diff) => {
      // 跳过删除的文件
      if (diff.deleted_file) {
        return false
      }

      // 跳过生成的文件
      if (diff.generated_file) {
        return false
      }

      // 只审查支持的文件类型
      const ext = this.getFileExtension(diff.new_path)
      if (!SUPPORTED_FILE_EXTENSIONS.includes(ext as any)) {
        return false
      }

      return true
    })

    // 限制最大文件数
    return filtered.slice(0, MAX_FILES_TO_REVIEW)
  }

  /**
   * 审查单个文件
   */
  private async reviewFile(
    diff: IGitLabDiff,
    mr: IGitLabMergeRequest,
    defaultAIProvider: string
  ): Promise<ICodeReviewResult[]> {
    const { new_path, diff: diffContent, new_file } = diff

    this.logger.info(`审查文件: ${new_path}`, 'CodeReviewService')

    const fileExtension = this.getFileExtension(new_path)
    const changeType = new_file ? '新文件' : '修改'

    // 根据文件类型智能选择 AI
    const aiProvider = this.selectBestAI(fileExtension, defaultAIProvider)

    // 判断 diff 是否为 null 或过大
    if (!diffContent) {
      this.logger.warn(
        `文件 ${new_path} 的 diff 为 null，将尝试获取完整文件内容`,
        'CodeReviewService'
      )
      return await this.reviewFileByContent(
        diff,
        mr,
        aiProvider,
        fileExtension,
        changeType
      )
    }

    // 计算 diff 指纹，检查缓存
    const fingerprint = this.reviewCacheService.calculateFingerprint(
      new_path,
      diffContent,
      aiProvider
    )

    const cachedReviews = this.reviewCacheService.get(fingerprint)
    if (cachedReviews) {
      this.logger.info(
        `使用缓存的审查结果: ${new_path} (指纹: ${fingerprint.substring(0, 8)}...)`,
        'CodeReviewService'
      )
      return cachedReviews
    }

    if (diffContent.length > MAX_DIFF_SIZE) {
      this.logger.info(
        `文件 ${new_path} 的 diff 过大 (${diffContent.length} 字符)，使用简化模式`,
        'CodeReviewService'
      )
      return await this.reviewFileSimple(diff, aiProvider)
    }

    // 完整审查模式
    const promptTemplate = this.getPromptTemplate(fileExtension, false)
    const prompt = promptTemplate
      .replace('{filePath}', new_path)
      .replace('{changeType}', changeType)
      .replace('{fileExtension}', fileExtension)
      .replace(/{fileExtension}/g, fileExtension)
      .replace('{diffContent}', diffContent)

    try {
      const response = await this.aiService.simpleChat(
        aiProvider as any,
        prompt,
        '你是一个专业的代码审查助手，擅长发现代码问题并提供建设性建议。'
      )

      // 解析 AI 响应
      const reviews = this.parseAIResponse(response, new_path)

      this.logger.info(
        `文件审查完成 (AI: ${aiProvider}): ${new_path}, 发现 ${reviews.length} 个问题`,
        'CodeReviewService'
      )

      // 保存到缓存
      this.reviewCacheService.set(fingerprint, new_path, reviews, aiProvider)

      return reviews
    } catch (error) {
      this.logger.error(
        `AI 审查失败: ${new_path}`,
        error instanceof Error ? error.stack : String(error),
        'CodeReviewService'
      )
      return []
    }
  }

  /**
   * 通过获取文件完整内容进行审查（当 diff 为 null 时使用）
   */
  private async reviewFileByContent(
    diff: IGitLabDiff,
    mr: IGitLabMergeRequest,
    aiProvider: string,
    fileExtension: string,
    changeType: string
  ): Promise<ICodeReviewResult[]> {
    const { new_path } = diff

    try {
      // 获取文件的完整内容
      const fileContent = await this.gitlabApiService.getRepositoryFile(
        mr.web_url.split('/merge_requests')[0].replace(/-\//, ''),
        // 从 web_url 提取 GitLab URL
        process.env.GITLAB_TOKEN || '',
        mr.project_id,
        new_path,
        mr.diff_refs.head_sha
      )

      // 解码 Base64 内容
      const decodedContent = Buffer.from(
        fileContent.content,
        fileContent.encoding as BufferEncoding
      ).toString('utf-8')

      const lines = decodedContent.split('\n')
      const fileSize = lines.length

      this.logger.info(
        `成功获取文件内容: ${new_path} (${fileSize} 行)`,
        'CodeReviewService'
      )

      // 如果文件太大，只审查前 500 行
      const contentToReview =
        fileSize > 500 ? lines.slice(0, 500).join('\n') : decodedContent
      const truncated = fileSize > 500

      const prompt = CODE_REVIEW_FILE_CONTENT_TEMPLATE.replace(
        '{filePath}',
        new_path
      )
        .replace('{fileExtension}', fileExtension)
        .replace(/{fileExtension}/g, fileExtension)
        .replace('{changeType}', changeType)
        .replace('{fileSize}', fileSize.toString())
        .replace(
          '{fileContent}',
          truncated
            ? `${contentToReview}\n\n... (文件过大，仅显示前 500 行)`
            : contentToReview
        )

      const response = await this.aiService.simpleChat(
        aiProvider as any,
        prompt,
        '你是一个专业的代码审查助手，擅长发现代码问题并提供建设性建议。'
      )

      const reviews = this.parseAIResponse(response, new_path)

      this.logger.info(
        `文件内容审查完成 (AI: ${aiProvider}): ${new_path}, 提供 ${reviews.length} 条建议`,
        'CodeReviewService'
      )

      return reviews
    } catch (error) {
      this.logger.error(
        `获取文件内容失败: ${new_path}`,
        error instanceof Error ? error.stack : String(error),
        'CodeReviewService'
      )

      // 降级到简化审查模式
      this.logger.info(
        `降级到简化审查模式: ${new_path}`,
        'CodeReviewService'
      )
      return await this.reviewFileSimple(diff, aiProvider)
    }
  }

  /**
   * 简化审查模式（用于大改动或无法获取完整diff的情况）
   */
  private async reviewFileSimple(
    diff: IGitLabDiff,
    aiProvider: string
  ): Promise<ICodeReviewResult[]> {
    const { new_path, new_file, diff: diffContent } = diff

    this.logger.info(
      `使用简化审查模式: ${new_path}`,
      'CodeReviewService'
    )

    const fileExtension = this.getFileExtension(new_path)

    // 统计变更行数
    const { addedLines, deletedLines } = this.countDiffLines(diffContent || '')
    const changeType = new_file ? '新文件' : '修改'

    // 简化模式也使用缓存（基于文件路径和行数变更）
    const simpleFingerprint = this.reviewCacheService.calculateFingerprint(
      new_path,
      `${changeType}:+${addedLines}:-${deletedLines}`,
      aiProvider
    )

    const cachedReviews = this.reviewCacheService.get(simpleFingerprint)
    if (cachedReviews) {
      this.logger.info(
        `使用缓存的简化审查结果: ${new_path}`,
        'CodeReviewService'
      )
      return cachedReviews
    }

    const promptTemplate = this.getPromptTemplate(fileExtension, true)
    const prompt = promptTemplate
      .replace('{filePath}', new_path)
      .replace('{changeType}', changeType)
      .replace('{addedLines}', addedLines.toString())
      .replace('{deletedLines}', deletedLines.toString())

    try {
      const response = await this.aiService.simpleChat(
        aiProvider as any,
        prompt,
        '你是一个专业的代码审查助手。'
      )

      const reviews = this.parseAIResponse(response, new_path)

      this.logger.info(
        `简化审查完成 (AI: ${aiProvider}): ${new_path}, 提供 ${reviews.length} 条建议`,
        'CodeReviewService'
      )

      // 保存到缓存
      this.reviewCacheService.set(
        simpleFingerprint,
        new_path,
        reviews,
        aiProvider
      )

      return reviews
    } catch (error) {
      this.logger.error(
        `简化审查失败: ${new_path}`,
        error instanceof Error ? error.stack : String(error),
        'CodeReviewService'
      )
      return []
    }
  }

  /**
   * 发送审查评论
   */
  private async postReviewComments(
    gitlabUrl: string,
    gitlabToken: string,
    projectId: number,
    mrIid: number,
    mr: IGitLabMergeRequest,
    reviews: Array<{ filePath: string; reviews: ICodeReviewResult[] }>
  ): Promise<number> {
    const discussions: Array<{ body: string; position: IGitLabPosition }> = []

    // 构建评论
    for (const fileReview of reviews) {
      for (const review of fileReview.reviews) {
        // 如果 lineNumber 为 0，发送普通评论
        if (review.lineNumber === 0) {
          const body = this.formatReviewComment(review)
          try {
            await this.gitlabApiService.createMergeRequestNote(
              gitlabUrl,
              gitlabToken,
              projectId,
              mrIid,
              `**📝 ${fileReview.filePath}**\n\n${body}`
            )
          } catch (error) {
            this.logger.error(
              `发送普通评论失败`,
              error instanceof Error ? error.stack : String(error),
              'CodeReviewService'
            )
          }
          continue
        }

        // 构建行内评论
        const position: IGitLabPosition = {
          base_sha: mr.diff_refs.base_sha,
          start_sha: mr.diff_refs.start_sha,
          head_sha: mr.diff_refs.head_sha,
          old_path: fileReview.filePath,
          new_path: fileReview.filePath,
          position_type: 'text',
          new_line: review.lineNumber,
        }

        const body = this.formatReviewComment(review)

        discussions.push({ body, position })
      }
    }

    // 批量发送评论
    if (discussions.length > 0) {
      const result = await this.gitlabApiService.createMultipleDiscussions(
        gitlabUrl,
        gitlabToken,
        projectId,
        mrIid,
        discussions
      )

      if (result.failed > 0) {
        this.logger.warn(
          `部分评论发送失败: failed=${result.failed}, errors=${result.errors.join('; ')}`,
          'CodeReviewService'
        )
      }

      return result.success
    }

    return 0
  }

  /**
   * 格式化审查评论
   */
  private formatReviewComment(review: ICodeReviewResult): string {
    const severityEmoji = {
      error: '🔴',
      warning: '🟡',
      info: 'ℹ️',
    }

    let comment = `${severityEmoji[review.severity]} **${review.severity.toUpperCase()}**`

    if (review.category) {
      comment += ` [${review.category}]`
    }

    comment += `\n\n${review.message}`

    if (review.suggestion) {
      comment += `\n\n**建议：**\n${review.suggestion}`
    }

    comment += '\n\n---\n*🤖 此评论由 AI 代码审查助手自动生成*'

    return comment
  }

  /**
   * 解析 AI 响应
   */
  private parseAIResponse(
    response: string,
    filePath: string
  ): ICodeReviewResult[] {
    try {
      // 尝试提取 JSON 数组
      const jsonMatch = response.match(/\[[\s\S]*\]/)
      if (!jsonMatch) {
        this.logger.warn(
          `无法从 AI 响应中提取 JSON: ${response.substring(0, 100)}`,
          'CodeReviewService'
        )
        return []
      }

      const reviews = JSON.parse(jsonMatch[0]) as ICodeReviewResult[]

      // 验证和补充字段
      return reviews
        .filter(
          (r) =>
            r.lineNumber !== undefined &&
            r.severity &&
            r.message
        )
        .map((r) => ({
          ...r,
          filePath,
        }))
    } catch (error) {
      this.logger.error(
        `解析 AI 响应失败`,
        error instanceof Error ? error.stack : String(error),
        'CodeReviewService'
      )
      return []
    }
  }

  /**
   * 获取文件扩展名
   */
  private getFileExtension(filePath: string): string {
    const parts = filePath.split('.')
    return parts.length > 1 ? `.${parts[parts.length - 1]}` : ''
  }

  /**
   * 统计 diff 变更行数
   */
  private countDiffLines(diff: string): {
    addedLines: number
    deletedLines: number
  } {
    const lines = diff.split('\n')
    let addedLines = 0
    let deletedLines = 0

    for (const line of lines) {
      if (line.startsWith('+') && !line.startsWith('+++')) {
        addedLines++
      } else if (line.startsWith('-') && !line.startsWith('---')) {
        deletedLines++
      }
    }

    return { addedLines, deletedLines }
  }
}

