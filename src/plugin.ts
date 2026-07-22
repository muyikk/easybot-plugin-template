// EasyBot 插件 TypeScript 源文件
//
// 编辑此文件后运行 `npm run build` 编译为 plugin.js。
// 运行 `npm run watch` 自动监听文件变更并编译。

import type { PluginDefinition } from './types';

// ============================================================
// 插件定义
// ============================================================

const plugin: PluginDefinition = {
  name: 'my-plugin',
  version: '1.0.0',
  description: '一个示例插件，收到 "hello" 时自动回复 "world"',
  author: '',
  order: 20,
  defaultEnabled: true,

  fields: [
    { key: 'enableLog', label: '记录日志', type: 'switch', default: true },
  ],

  hooks: {
    preProcess(ctx) {
      if (ctx.config.enableLog) {
        ctx.pluginApi.log('info', `收到消息: ${ctx.message.content.slice(0, 100)}`);
      }
    },

    async postReceive(ctx) {
      ctx.pluginApi.log('info', `消息已保存 #${ctx.savedMessage!.id}`);

      if (ctx.message.content === 'hello') {
        await ctx.pluginApi.sendMessage(ctx.message.externalChatId, 'hello world');
      }
    },
  },
};

export default plugin;
