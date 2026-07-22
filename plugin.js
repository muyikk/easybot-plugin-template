// src/plugin.ts
var plugin = {
  name: "my-plugin",
  version: "1.0.0",
  description: '\u4E00\u4E2A\u793A\u4F8B\u63D2\u4EF6\uFF0C\u6536\u5230 "hello" \u65F6\u81EA\u52A8\u56DE\u590D "world"',
  author: "",
  order: 20,
  defaultEnabled: true,
  fields: [
    { key: "enableLog", label: "\u8BB0\u5F55\u65E5\u5FD7", type: "switch", default: true }
  ],
  hooks: {
    preProcess(ctx) {
      if (ctx.config.enableLog) {
        ctx.pluginApi.log("info", `\u6536\u5230\u6D88\u606F: ${ctx.message.content.slice(0, 100)}`);
      }
    },
    async postReceive(ctx) {
      ctx.pluginApi.log("info", `\u6D88\u606F\u5DF2\u4FDD\u5B58 #${ctx.savedMessage.id}`);
      if (ctx.message.content === "hello") {
        await ctx.pluginApi.sendMessage(ctx.message.externalChatId, "hello world");
      }
    }
  }
};
var plugin_default = plugin;
export {
  plugin_default as default
};
