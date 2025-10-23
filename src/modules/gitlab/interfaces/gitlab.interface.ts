/**
 * GitLab 接口定义
 */

/**
 * GitLab 项目信息
 */
export interface IGitLabProject {
  id: number
  name: string
  path: string
  path_with_namespace: string
  web_url: string
  default_branch: string
}

/**
 * GitLab MR 信息
 */
export interface IGitLabMergeRequest {
  id: number
  iid: number
  project_id: number
  title: string
  description: string
  state: string
  created_at: string
  updated_at: string
  target_branch: string
  source_branch: string
  author: IGitLabUser
  sha: string
  merge_commit_sha: string | null
  diff_refs: {
    base_sha: string
    head_sha: string
    start_sha: string
  }
  web_url: string
}

/**
 * GitLab 用户信息
 */
export interface IGitLabUser {
  id: number
  username: string
  name: string
  avatar_url: string
}

/**
 * GitLab MR 版本信息
 */
export interface IGitLabMRVersion {
  id: number
  head_commit_sha: string
  base_commit_sha: string
  start_commit_sha: string
  created_at: string
  state: string
}

/**
 * GitLab Diff 信息
 */
export interface IGitLabDiff {
  old_path: string
  new_path: string
  a_mode: string
  b_mode: string
  new_file: boolean
  renamed_file: boolean
  deleted_file: boolean
  diff: string
  generated_file?: boolean
}

/**
 * GitLab 文件内容
 */
export interface IGitLabFile {
  file_name: string
  file_path: string
  size: number
  encoding: string
  content: string
  content_sha256: string
  ref: string
  blob_id: string
  commit_id: string
  last_commit_id: string
}

/**
 * GitLab Webhook 事件
 */
export interface IGitLabWebhookEvent {
  object_kind: 'merge_request' | 'push' | 'note' | 'issue'
  event_type?: string
  user: IGitLabUser
  project: IGitLabProject
  object_attributes?: any
  merge_request?: IGitLabMergeRequest
  repository?: any
}

/**
 * GitLab MR Webhook 事件
 */
export interface IGitLabMRWebhookEvent extends IGitLabWebhookEvent {
  object_kind: 'merge_request'
  object_attributes: {
    id: number
    iid: number
    target_branch: string
    source_branch: string
    source_project_id: number
    author_id: number
    title: string
    created_at: string
    updated_at: string
    state: string
    merge_status: string
    target_project_id: number
    description: string
    last_commit: {
      id: string
      message: string
      timestamp: string
      author: {
        name: string
        email: string
      }
    }
    action: 'open' | 'update' | 'merge' | 'close' | 'reopen'
  }
}

/**
 * GitLab 讨论（评论）
 */
export interface IGitLabDiscussion {
  id: string
  individual_note: boolean
  notes: IGitLabNote[]
}

/**
 * GitLab 笔记（评论）
 */
export interface IGitLabNote {
  id: number
  type: string
  body: string
  attachment: string | null
  author: IGitLabUser
  created_at: string
  updated_at: string
  system: boolean
  noteable_id: number
  noteable_type: string
  resolvable: boolean
  resolved?: boolean
  position?: IGitLabPosition
}

/**
 * GitLab 位置信息（用于行内评论）
 */
export interface IGitLabPosition {
  base_sha: string
  start_sha: string
  head_sha: string
  old_path: string
  new_path: string
  position_type: 'text' | 'image'
  old_line?: number | null
  new_line?: number | null
  line_range?: {
    start: {
      line_code: string
      type: string
      old_line: number | null
      new_line: number | null
    }
    end: {
      line_code: string
      type: string
      old_line: number | null
      new_line: number | null
    }
  }
}

/**
 * 代码审查结果
 */
export interface ICodeReviewResult {
  filePath: string
  lineNumber: number
  severity: 'info' | 'warning' | 'error'
  message: string
  suggestion?: string
  category?: string
}

/**
 * 审查请求
 */
export interface IReviewRequest {
  projectId: number
  mrIid: number
  gitlabToken: string
  gitlabUrl: string
  aiProvider?: string
  reviewRules?: string[]
}

/**
 * 审查响应
 */
export interface IReviewResponse {
  success: boolean
  projectId: number
  mrIid: number
  reviewsCount: number
  commentsPosted: number
  errors?: string[]
  duration?: number
}

