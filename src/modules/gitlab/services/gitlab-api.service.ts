/**
 * GitLab API 服务
 * 封装所有 GitLab API 调用
 */

import { Injectable, Inject } from '@nestjs/common'
import axios, { AxiosInstance } from 'axios'
import {
  IGitLabProject,
  IGitLabMergeRequest,
  IGitLabMRVersion,
  IGitLabDiff,
  IGitLabFile,
  IGitLabDiscussion,
  IGitLabPosition,
} from '../interfaces/gitlab.interface'
import { ILogger } from '@/shared/interfaces/logger.interface'
import { LOGGER_TOKEN } from '@/shared/providers/logger.provider'
import { GITLAB_API_VERSION } from '../constants/gitlab.constants'

/**
 * GitLab API 服务
 */
@Injectable()
export class GitLabApiService {
  private axiosInstance: AxiosInstance

  constructor(@Inject(LOGGER_TOKEN) private readonly logger: ILogger) {
    this.axiosInstance = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  }

  /**
   * 创建带认证的 Axios 实例
   */
  private createAuthClient(gitlabUrl: string, token: string): AxiosInstance {
    return axios.create({
      baseURL: `${gitlabUrl}/api/${GITLAB_API_VERSION}`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'PRIVATE-TOKEN': token,
      },
    })
  }

  /**
   * 获取所有项目
   */
  async getProjects(
    gitlabUrl: string,
    token: string,
    options?: {
      perPage?: number
      page?: number
      search?: string
    }
  ): Promise<IGitLabProject[]> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      const response = await client.get('/projects', {
        params: {
          per_page: options?.perPage || 100,
          page: options?.page || 1,
          search: options?.search,
          membership: true,
        },
      })

      this.logger.info(
        `获取项目列表成功，共 ${response.data.length} 个项目`,
        'GitLabApiService'
      )
      return response.data
    } catch (error) {
      this.logger.error(
        '获取项目列表失败',
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 获取单个项目信息
   */
  async getProject(
    gitlabUrl: string,
    token: string,
    projectId: number
  ): Promise<IGitLabProject> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      const response = await client.get(`/projects/${projectId}`)

      this.logger.info(`获取项目信息成功: ${projectId}`, 'GitLabApiService')
      return response.data
    } catch (error) {
      this.logger.error(
        `获取项目信息失败: ${projectId}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 获取 MR 信息
   */
  async getMergeRequest(
    gitlabUrl: string,
    token: string,
    projectId: number,
    mrIid: number
  ): Promise<IGitLabMergeRequest> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      const response = await client.get(
        `/projects/${projectId}/merge_requests/${mrIid}`
      )

      this.logger.info(
        `获取 MR 信息成功: project=${projectId}, mr=${mrIid}`,
        'GitLabApiService'
      )
      return response.data
    } catch (error) {
      this.logger.error(
        `获取 MR 信息失败: project=${projectId}, mr=${mrIid}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 获取 MR 版本信息
   */
  async getMergeRequestVersions(
    gitlabUrl: string,
    token: string,
    projectId: number,
    mrIid: number
  ): Promise<IGitLabMRVersion[]> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      const response = await client.get(
        `/projects/${projectId}/merge_requests/${mrIid}/versions`
      )

      this.logger.info(
        `获取 MR 版本信息成功: project=${projectId}, mr=${mrIid}, versions=${response.data.length}`,
        'GitLabApiService'
      )
      return response.data
    } catch (error) {
      this.logger.error(
        `获取 MR 版本信息失败: project=${projectId}, mr=${mrIid}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 获取 MR 的 Diffs
   */
  async getMergeRequestDiffs(
    gitlabUrl: string,
    token: string,
    projectId: number,
    mrIid: number
  ): Promise<IGitLabDiff[]> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      const response = await client.get(
        `/projects/${projectId}/merge_requests/${mrIid}/diffs`
      )

      this.logger.info(
        `获取 MR Diffs 成功: project=${projectId}, mr=${mrIid}, files=${response.data.length}`,
        'GitLabApiService'
      )
      return response.data
    } catch (error) {
      this.logger.error(
        `获取 MR Diffs 失败: project=${projectId}, mr=${mrIid}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 获取文件内容
   */
  async getRepositoryFile(
    gitlabUrl: string,
    token: string,
    projectId: number,
    filePath: string,
    ref: string
  ): Promise<IGitLabFile> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      const encodedPath = encodeURIComponent(filePath)
      const response = await client.get(
        `/projects/${projectId}/repository/files/${encodedPath}`,
        {
          params: { ref },
        }
      )

      this.logger.info(
        `获取文件内容成功: project=${projectId}, file=${filePath}, ref=${ref}`,
        'GitLabApiService'
      )
      return response.data
    } catch (error) {
      this.logger.error(
        `获取文件内容失败: project=${projectId}, file=${filePath}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 发送普通评论
   */
  async createMergeRequestNote(
    gitlabUrl: string,
    token: string,
    projectId: number,
    mrIid: number,
    body: string
  ): Promise<void> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      await client.post(`/projects/${projectId}/merge_requests/${mrIid}/notes`, {
        body,
      })

      this.logger.info(
        `发送普通评论成功: project=${projectId}, mr=${mrIid}`,
        'GitLabApiService'
      )
    } catch (error) {
      this.logger.error(
        `发送普通评论失败: project=${projectId}, mr=${mrIid}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 发送行内评论（Discussion）
   */
  async createMergeRequestDiscussion(
    gitlabUrl: string,
    token: string,
    projectId: number,
    mrIid: number,
    body: string,
    position: IGitLabPosition
  ): Promise<IGitLabDiscussion> {
    try {
      const client = this.createAuthClient(gitlabUrl, token)
      const response = await client.post(
        `/projects/${projectId}/merge_requests/${mrIid}/discussions`,
        {
          body,
          position,
        }
      )

      this.logger.info(
        `发送行内评论成功: project=${projectId}, mr=${mrIid}, file=${position.new_path}, line=${position.new_line}`,
        'GitLabApiService'
      )
      return response.data
    } catch (error) {
      this.logger.error(
        `发送行内评论失败: project=${projectId}, mr=${mrIid}`,
        error instanceof Error ? error.stack : String(error),
        'GitLabApiService'
      )
      throw error
    }
  }

  /**
   * 批量发送行内评论
   */
  async createMultipleDiscussions(
    gitlabUrl: string,
    token: string,
    projectId: number,
    mrIid: number,
    discussions: Array<{ body: string; position: IGitLabPosition }>
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    const results = {
      success: 0,
      failed: 0,
      errors: [] as string[],
    }

    for (const discussion of discussions) {
      try {
        await this.createMergeRequestDiscussion(
          gitlabUrl,
          token,
          projectId,
          mrIid,
          discussion.body,
          discussion.position
        )
        results.success++
        
        // 添加延迟避免API限流
        await this.delay(500)
      } catch (error) {
        results.failed++
        results.errors.push(
          error instanceof Error ? error.message : String(error)
        )
      }
    }

    this.logger.info(
      `批量发送评论完成: success=${results.success}, failed=${results.failed}`,
      'GitLabApiService'
    )

    return results
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}

