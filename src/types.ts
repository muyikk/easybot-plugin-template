// EasyBot 插件类型定义
//
// 同步自 docs/plugin-development-guide.md 附录 A 及第 3 节

// ============================================================
// ImMessage — 消息对象（第 3 节）
// ============================================================

export interface ImMessage {
  externalChatId: string;           // 外部会话 ID（QQ 号 / Telegram chat ID）
  externalMessageId: string;        // 外部消息 ID
  platform: string;                 // 'qq' | 'telegram'
  senderName: string;               // 发送者标识
  chatName?: string;                // 会话展示名（私聊=昵称，群聊=群名）
  senderNickname?: string;          // 发送者昵称（群聊）
  senderCard?: string;              // 发送者群名片（群聊）
  senderRole?: string;              // 发送者角色 'owner' | 'admin' | 'member'（群聊）
  type?: string;                    // 消息类型 'text' | 'image' | 'file' 等
  content: string;                  // 消息文本内容
  data?: Record<string, unknown>;   // 扩展数据（图片消息含 url）
  timestamp: Date;                  // 消息时间
  mentionsBot?: boolean;            // 群聊中是否 @ 了 Bot
  isFromBot?: boolean;              // 是否是 Bot 自己发的
}

// ============================================================
// PluginApi — 暴露给插件的安全 API（附录 A）
// ============================================================

export interface PluginApi {
  /** 日志记录 */
  log(level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>): void;
  /** 发送文本消息到指定会话（QQ / Telegram） */
  sendMessage(externalChatId: string, content: string): Promise<void>;
  /** 发送图片（QQ 平台支持，Telegram 暂不支持） */
  sendImage?(externalChatId: string, filePath: string): Promise<void>;
  /** 发送图片+文本组合消息（图片在上，文本在下） */
  sendImageWithText?(externalChatId: string, filePath: string, text: string): Promise<void>;
  /** 发送多张图片+可选文本的组合消息（所有图片+文本在一条消息内） */
  sendImages?(externalChatId: string, filePaths: string[], text?: string): Promise<void>;
  /** 发送视频（仅 QQ 群聊支持） */
  sendVideo?(externalChatId: string, filePath: string): Promise<void>;
  /** 发送文件（QQ 平台支持，Telegram 暂不支持） */
  sendFile?(externalChatId: string, filePath: string): Promise<void>;
}

// ============================================================
// PluginField — 配置字段声明（附录 A）
// ============================================================

export interface PluginField {
  key: string;                                                // 字段 key，对应 ctx.config[key]
  label: string;                                              // 显示标签
  type: 'tags' | 'switch' | 'number' | 'text' | 'textarea' | 'select';
  default?: unknown;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];                                         // type='select' 时的选项
}

// ============================================================
// Hook 相关类型（附录 A）
// ============================================================

/** Hook 名称 */
export type HookName = 'preProcess' | 'postReceive' | 'preReply' | 'postSend';

/** 可变 Hook 返回值 */
export type MutatingHookResult = { halt?: boolean; message?: ImMessage } | void;

// ============================================================
// HookContext — Hook 上下文（第 4 节各 Hook ctx 字段汇总）
// ============================================================

export interface HookContext {
  botId: number;                                              // Bot ID
  message: ImMessage;                                         // 原始消息
  settings: Record<string, unknown>;                          // Bot 完整设置
  config: Record<string, unknown>;                            // 插件配置（对应 fields 声明）
  pluginApi: PluginApi;                                       // 插件 API
  chat?: { id: number; externalId: string; type: string };    // 会话信息（postReceive / preReply / postSend 可用，type: 'private' | 'group'）
  savedMessage?: { id: number; role: string; content: string }; // 已持久化的消息（postReceive 可用）
  reply?: string;                                             // 已发送的回复内容（postSend 可用）
  source?: 'rule' | 'auto';                                   // 回复来源（postSend 可用）
}

/** Hook 函数签名 */
export type HookFn = (ctx: HookContext) => Promise<MutatingHookResult> | MutatingHookResult;

// ============================================================
// PluginDefinition — 插件定义（附录 A）
// ============================================================

export interface PluginDefinition {
  name: string;                                               // 唯一标识 [a-z0-9-]
  version: string;                                            // 语义化版本
  description?: string;                                       // 描述
  author?: string;                                            // 作者
  order?: number;                                             // 优先级，默认 100
  defaultEnabled?: boolean;                                   // 添加到 Bot 时默认是否启用，默认 true
  fields?: PluginField[];                                     // 配置字段声明
  hooks: Partial<Record<HookName, HookFn>>;                   // Hook 函数
}
