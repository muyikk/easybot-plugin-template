# EasyBot 插件开发指南

> 本文档自包含，不熟悉 EasyBot 项目也可独立编写插件。AI 可基于本文档生成插件。

---

## 1. 概述

EasyBot 插件在消息处理流水线中插入自定义逻辑。可拦截消息、改写内容、记录日志等。

插件是单个 JavaScript 文件，默认导出以下对象：

```js
export default {
  name: 'my-plugin',     // 唯一标识
  version: '1.0.0',     // 语义化版本
  hooks: {              // Hook 函数
    preProcess(ctx) { /* ... */ },
  },
};
```

---

## 2. 五分钟快速开始

创建文件夹 `hello-plugin/`，放入 `plugin.js`：

```js
// hello-plugin/plugin.js
export default {
  name: 'hello-plugin',
  version: '1.0.0',
  description: '收到 "hello" 时自动回复 "world"',
  order: 20,
  defaultEnabled: true,

  hooks: {
    preProcess(ctx) {
      if (ctx.message.content === 'hello') {
        return {
          message: { ...ctx.message, content: 'hello world' },
        };
      }
    },
  },
};
```

打开 EasyBot → Bot 设置 → 插件设置 → 添加插件 → **添加本地插件** → 选择 `hello-plugin/` 文件夹。

### 实时调试（推荐开发时使用）

开发阶段推荐使用**实时调试**模式，修改插件文件后自动热加载，无需重新安装：

1. 打开 EasyBot → Bot 设置 → 插件设置 → 添加插件 → **实时调试**
2. 选择你的插件文件夹
3. 插件被加载并标记为「🟢 实时」状态
4. 修改 `plugin.js` 并保存 → EasyBot 自动检测并热加载
5. 开发完成后点击标签上的停止按钮，或使用**添加本地插件**正式安装

> **注意**：重启 EasyBot 后实时调试状态不会自动恢复，需重新选择文件夹。

---

## 3. ImMessage 类型参考

所有 Hook 的 `ctx.message` 均为 `ImMessage` 对象：

```ts
interface ImMessage {
  externalChatId: string;       // 外部会话 ID（QQ 号 / Telegram chat ID）
  externalMessageId: string;    // 外部消息 ID
  platform: string;             // 'qq' | 'telegram'
  senderName: string;           // 发送者标识
  chatName?: string;            // 会话展示名（私聊=昵称，群聊=群名）
  senderNickname?: string;      // 发送者昵称（群聊）
  senderCard?: string;          // 发送者群名片（群聊）
  senderRole?: string;          // 发送者角色 'owner' | 'admin' | 'member'（群聊）
  type?: string;                // 消息类型 'text' | 'image' | 'file' 等
  content: string;              // 消息文本内容
  data?: Record<string, unknown>; // 扩展数据（图片消息含 url）
  timestamp: Date;              // 消息时间
  mentionsBot?: boolean;        // 群聊中是否 @ 了 Bot
  isFromBot?: boolean;          // 是否是 Bot 自己发的
}
```

---

## 4. Hook 参考

消息流水线：

```
preProcess → 保存到数据库 → postReceive → preReply → 规则/自动回复 → postSend
```

### 4.1 preProcess

**时机**：消息到达后、保存前。 **类型**：可变 Hook。

| ctx 字段 | 类型 | 说明 |
|---|---|---|
| `botId` | `number` | Bot ID |
| `message` | `ImMessage` | 原始消息（见第 3 节） |
| `settings` | `object` | Bot 完整设置 |
| `config` | `object` | 插件配置（见第 5 节） |
| `pluginApi` | `PluginApi` | 日志 API（见第 7 节） |

**返回值**：
```js
// 拦截消息，停止流水线
return { halt: true };

// 改写消息内容
return { message: { ...ctx.message, content: '新内容' } };

// 不拦截也不改写
return; // 或不返回
```

### 4.2 postReceive

**时机**：消息保存后。 **类型**：只读 Hook，抛错不影响主流程。

preProcess 字段 + 额外：

| ctx 字段 | 类型 | 说明 |
|---|---|---|
| `chat` | `{ id: number, externalId: string, type: string }` | type: `'private'` / `'group'` |
| `savedMessage` | `{ id: number, role: string, content: string }` | 已持久化的消息 |

```js
postReceive(ctx) {
  ctx.pluginApi.log('info', `消息已保存 #${ctx.savedMessage.id}`);
},
```

### 4.3 preReply

**时机**：回复前。 **类型**：可变 Hook。字段同 preProcess + chat。

```js
preReply(ctx) {
  if (ctx.chat.type === 'group') {
    return { halt: true }; // 群聊不回复
  }
},
```

### 4.4 postSend

**时机**：回复发出后。 **类型**：只读 Hook。

preProcess 字段 + 额外：

| ctx 字段 | 类型 | 说明 |
|---|---|---|
| `chat` | `{ id: number, externalId: string, type: string }` | 会话信息 |
| `reply` | `string` | 已发送的回复内容 |
| `source` | `'rule' \| 'auto'` | 回复来源 |

```js
postSend(ctx) {
  ctx.pluginApi.log('info', `已回复[${ctx.source}]: ${ctx.reply.slice(0, 50)}`);
},
```

---

## 5. 配置表单（fields）

在插件定义中添加 `fields` 数组，前端自动生成配置 UI，用户配置后通过 `ctx.config` 获取。

```js
export default {
  name: 'my-plugin',
  version: '1.0.0',

  fields: [
    { key: 'keywords',  label: '关键词',   type: 'tags',     default: [],       placeholder: '输入后回车' },
    { key: 'maxLen',    label: '最大长度', type: 'number',   default: 100,      min: 1, max: 500 },
    { key: 'enableLog', label: '记录日志', type: 'switch',   default: true },
    { key: 'mode',      label: '模式',     type: 'select',   default: '放行',   options: ['拦截', '标记', '放行'] },
    { key: 'template',  label: '模板',     type: 'textarea', default: '',       placeholder: '输入模板...' },
    { key: 'title',     label: '标题',     type: 'text',     default: '',       placeholder: '输入标题' },
  ],

  hooks: {
    preProcess(ctx) {
      // ctx.config = { keywords: [], maxLen: 100, enableLog: true, mode: '放行', ... }
      if (ctx.config.enableLog) {
        ctx.pluginApi.log('info', '处理中...');
      }
    },
  },
};
```

### 字段类型总览

| `type` | 渲染 | 支持的属性 |
|---|---|---|
| `tags` | 标签输入框 | `default` (string[]), `placeholder` |
| `switch` | 开关 | `default` (boolean) |
| `number` | 数字输入 | `default`, `min`, `max`, `step` |
| `text` | 单行文本 | `default`, `placeholder` |
| `textarea` | 多行文本 | `default`, `placeholder` |
| `select` | 下拉选择 | `default`, `options` (string[]) |

### 默认值行为

- `fields` 声明的 `default` 值在用户未保存配置时自动生效
- `ctx.config` 始终包含所有 field key，值为用户配置或默认值
- 不声明 `fields` 则回退到 JSON 编辑器（用户手写 JSON）

---

## 6. 异步 Hook

Hook 函数可以是 `async`：

```js
hooks: {
  async preProcess(ctx) {
    // 注意：目前无超时机制，避免长时间阻塞
    const result = await someAsyncOperation();
    if (result.shouldBlock) return { halt: true };
  },
},
```

---

## 7. pluginApi 参考

| 方法 | QQ 私聊 | QQ 群聊 | Telegram | 说明 |
|---|---|---|---|---|
| `sendMessage` | ✅ | ✅ | ✅ | 文本消息 |
| `sendImage` | ✅ | ✅ | ❌ | 图片文件 |
| `sendImageWithText` | ✅ | ✅ | ❌ | 图片+文本组合 |
| `sendImages` | ✅ | ✅ | ❌ | 多图+文本合并（一条消息） |
| `sendVideo` | ❌ | ✅ | ❌ | 视频文件 |
| `sendFile` | ✅ | ✅ | ❌ | 文件（如 PDF） |

### 7.1 日志

```js
ctx.pluginApi.log(level, message, meta?);
// level: 'info' | 'warn' | 'error'
// message: 日志文本
// meta: 可选的附加数据对象

// 输出格式：[plugin:<name>] [level] message {"meta":"data"}
```

示例：
```js
ctx.pluginApi.log('info', '消息被拦截', { content: ctx.message.content });
ctx.pluginApi.log('warn', '阈值接近上限');
ctx.pluginApi.log('error', '处理异常');
```

### 7.2 发送消息 `QQ` `Telegram`

插件可以通过 `pluginApi` 主动向会话发送消息。所有平台可用。

```js
// 发送文本消息
await ctx.pluginApi.sendMessage(externalChatId, '回复内容');

// externalChatId 来自 ctx.chat.externalId（postReceive/preReply/postSend）
// 或 ctx.message.externalChatId（preProcess）
```

### 7.3 发送图片（可选）`QQ`

`filePath` 为本地图片绝对路径。Telegram 不支持，始终做存在性检查。

```js
if (ctx.pluginApi.sendImage) {
  await ctx.pluginApi.sendImage(ctx.chat.externalId, '/path/to/image.jpg');
}
```

### 7.4 发送图片+文本组合（可选）`QQ`

图片在上、文本在下，合并为一条消息。部分 NapCat 版本不支持，应做好降级处理：

```js
if (ctx.pluginApi.sendImageWithText) {
  try {
    await ctx.pluginApi.sendImageWithText(
      ctx.chat.externalId,
      '/path/to/cover.jpg',
      '文本内容',
    );
  } catch {
    // 降级：分别发送
    if (ctx.pluginApi.sendImage) {
      await ctx.pluginApi.sendImage(ctx.chat.externalId, '/path/to/cover.jpg');
    }
    await ctx.pluginApi.sendMessage(ctx.chat.externalId, '文本内容');
  }
}
```

### 7.5 发送视频（可选）`QQ群聊`

仅 QQ 群聊可用，私聊和 Telegram 将抛出错误。

```js
if (ctx.chat.type === 'group' && ctx.pluginApi.sendVideo) {
  await ctx.pluginApi.sendVideo(ctx.chat.externalId, '/path/to/video.mp4');
}
```

### 7.6 发送多图+文本组合（可选）`QQ`

多张图片加可选文本合并为一条消息。参数 `filePaths` 为图片本地路径数组，`text` 可选。

```js
if (ctx.pluginApi.sendImages) {
  try {
    await ctx.pluginApi.sendImages(
      ctx.chat.externalId,
      ['/path/to/img1.jpg', '/path/to/img2.jpg'],
      '这是图文描述文本',
    );
  } catch {
    // 降级：逐张发送图片，最后发文本
    for (const imgPath of imgPaths) {
      if (ctx.pluginApi.sendImage) {
        await ctx.pluginApi.sendImage(ctx.chat.externalId, imgPath);
      }
    }
    await ctx.pluginApi.sendMessage(ctx.chat.externalId, '图文描述文本');
  }
}
```

Telegram 平台会走 `bot.service.ts` 的自动降级——逐张发图再发文本。

### 7.7 发送文件（可选）`QQ`

发送文件（如 PDF 等）。`filePath` 为本地文件绝对路径。Telegram 不支持。

```js
if (ctx.pluginApi.sendFile) {
  try {
    await ctx.pluginApi.sendFile(ctx.chat.externalId, '/path/to/document.pdf');
  } catch {
    ctx.pluginApi.log('error', '文件发送失败');
  }
}
```

> **注意**：`sendImage`、`sendImageWithText`、`sendImages`、`sendVideo`、`sendFile` 为可选方法，存在性取决于 Bot 平台。始终做存在性检查和 try-catch 兜底。

---

## 8. 使用 npm 包

插件可以使用 npm 包，且无需接触 EasyBot 项目本身。Node.js 动态加载插件后，会从插件文件所在目录向上逐级查找 `node_modules/`：

```
data/plugins/my-plugin/          ← 插件文件在这里
data/plugins/my-plugin/node_modules/  ← Node.js 先查这里 ✅
data/plugins/node_modules/
data/node_modules/
<EasyBot>/node_modules/
```

**推荐方式：自包含依赖**

将依赖放入插件文件夹，随插件一起分发：

```
my-plugin/
  plugin.js            ← import { xxx } from 'some-lib'
  node_modules/
    some-lib/
      ...
```

用户安装插件时整个文件夹被复制，依赖自动就位。也可用 esbuild / rollup 等工具将依赖打包进 `plugin.js`，无需 `node_modules/`。

---

## 9. 多插件执行顺序

同一 Bot 的多个插件按 `order` 升序执行。可变 Hook 中前一个插件返回的 `message` 传给后一个：

```
order=10: keyword-block  → { halt: true } 则停止，后续不执行
order=20: my-plugin      → { message: ... } 改写消息
order=50: log-plugin     → 只读，不影响流程
```

优先级高的拦截类插件设小 `order` 值。

---

## 10. 完整示例

```js
// keyword-block/plugin.js
export default {
  name: 'keyword-block',
  version: '1.0.0',
  description: '拦截包含指定关键词的消息，阻止机器人回复',
  order: 10,
  defaultEnabled: false,

  fields: [
    { key: 'keywords',   label: '关键词',           type: 'tags',   default: [] },
    { key: 'logBlocked', label: '拦截时记录日志',    type: 'switch', default: true },
  ],

  hooks: {
    preProcess(ctx) {
      const { keywords, logBlocked } = ctx.config;
      if (!keywords || keywords.length === 0) return;

      const content = ctx.message.content;
      const hit = keywords.some(kw =>
        content.toLowerCase().includes(kw.toLowerCase())
      );

      if (hit) {
        if (logBlocked) {
          ctx.pluginApi.log('info', `消息被拦截: "${content.slice(0, 100)}"`);
        }
        return { halt: true };
      }
    },
  },
};
```

---

## 11. 故障排除

| 问题 | 可能原因 | 解决 |
|---|---|---|
| 安装时报错 | JS 语法错误、缺少必填字段、name 不合法 | 检查报错信息，确保 name 只含 `a-z0-9-` |
| 插件不生效 | 未启用、Bot 未配置该插件 | 检查插件卡片开关是否为开 |
| `ctx.config.xxx` 是 undefined | 字段 key 与 fields 声明不一致 | 确保 `fields[].key` 与代码中 `ctx.config.xxx` 一致 |
| 本地插件修改后不生效 | 已安装的插件需重新安装，或使用实时调试模式 | 开发时推荐使用**实时调试**模式自动热加载 |
| Hook 抛错后插件失效 | 单个插件抛错只跳过该插件 | 检查控制台日志 |

---

## 附录 A：完整类型定义

```ts
// 插件定义
interface PluginDefinition {
  name: string;                              // 唯一标识 [a-z0-9-]
  version: string;                           // 语义化版本
  description?: string;                      // 描述
  author?: string;                           // 作者
  order?: number;                            // 优先级，默认 100
  defaultEnabled?: boolean;                  // 添加到 Bot 时默认是否启用，默认 true
  fields?: PluginField[];                    // 配置字段声明
  hooks: Partial<Record<HookName, HookFn>>;  // Hook 函数
}

// 配置字段
interface PluginField {
  key: string;                               // 字段 key，对应 ctx.config[key]
  label: string;                             // 显示标签
  type: 'tags' | 'switch' | 'number' | 'text' | 'textarea' | 'select';
  default?: unknown;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];                        // type='select' 时的选项
}

// Hook 名称
type HookName = 'preProcess' | 'postReceive' | 'preReply' | 'postSend';

// PluginApi — 暴露给插件的安全 API
interface PluginApi {
  log(level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>): void;
  /** 发送文本消息到指定会话 */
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

// 可变 Hook 返回值
type MutatingHookResult = { halt?: boolean; message?: ImMessage } | void;
```

## 附录 B：文件命名

本地插件文件夹内的入口文件支持三种命名：

```
my-plugin/
  plugin.js      ← ESM（推荐）
  plugin.mjs     ← ESM
  plugin.cjs     ← CommonJS
```

CommonJS 示例：

```js
// plugin.cjs
module.exports = {
  name: 'my-plugin',
  version: '1.0.0',
  hooks: {
    preProcess(ctx) { /* ... */ },
  },
};
```
