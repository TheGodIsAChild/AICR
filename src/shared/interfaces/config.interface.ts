/**
 * 配置服务接口定义
 * 
 * 这个文件定义了应用配置管理的标准接口
 */

/**
 * 配置服务接口
 */
export interface IConfigService {
  /**
   * 获取配置值
   * 
   * @param key 配置键
   * @param defaultValue 默认值
   * @returns 配置值
   */
  get<T = string>(key: string, defaultValue?: T): T

  /**
   * 获取数字类型配置
   * 
   * @param key 配置键
   * @param defaultValue 默认值
   * @returns 数字值
   */
  getNumber(key: string, defaultValue?: number): number

  /**
   * 获取布尔类型配置
   * 
   * @param key 配置键
   * @param defaultValue 默认值
   * @returns 布尔值
   */
  getBoolean(key: string, defaultValue?: boolean): boolean

  /**
   * 检查配置是否存在
   * 
   * @param key 配置键
   * @returns 是否存在
   */
  has(key: string): boolean

  /**
   * 获取所有配置
   * 
   * @returns 所有配置
   */
  getAll(): Record<string, any>
}
