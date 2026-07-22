# EasyBot 插件开发模板

此模板帮助你快速开始开发 [EasyBot](https://github.com/muyikk/EasyBot) 本地插件。EasyBot 是一款AI聊天IM机器人框架，通过插件系统扩展机器人的行为和能力，本模板提供了插件开发的标准结构和工具链。

项目已配置好大模型可读的开发指南（`CLAUDE.md` + `docs/plugin-development-guide.md`），可直接使用 Claude Code 等 AI 工具定制你想要的插件。

## 快速开始

### 1. 复制模板

```bash
git clone git@github.com:muyikk/easybot-plugin-template.git my-first-plugin
cd my-first-plugin
npm install
```

### 2. 开发插件

**方式一：直接编辑 JavaScript（推荐入门）**

编辑 `plugin.js`，这是 EasyBot 加载的入口文件。

**方式二：TypeScript 开发**

编辑 `src/plugin.ts`，然后运行编译：

```bash
npm run build        # 一次性编译
npm run watch        # 监听文件变更自动编译
```

### 3. 实时调试

1. 打开 EasyBot → Bot 设置 → 插件设置 → 添加插件
2. 点击 **「实时调试」** 按钮
3. 选择你的插件文件夹（本目录）
4. 插件会被加载并标记为「实时」状态
5. 本目录执行 `npm run watch`


之后每次修改 `plugin.js` 并保存，EasyBot 会自动检测并热加载插件，无需重启！

### 4. 安装分发

调试完成后，点击 **「添加本地插件」** 将插件安装到 EasyBot 的 `data/plugins/` 目录。

## 文件结构

```
my-first-plugin/
├── plugin.js                       ← EasyBot 加载的入口文件（编译产物）
├── src/
│   ├── types.ts                    ← 类型定义
│   └── plugin.ts                   ← TypeScript 源文件
├── docs/
│   └── plugin-development-guide.md ← 插件开发指南
├── package.json
└── tsconfig.json
```

## 更多文档

- 查看 [插件开发指南](https://github.com/muyikk/easybot-plugin-template/blob/main/docs/plugin-development-guide.md) 获取完整的插件 API 参考和类型定义

## 许可

本模板为公共领域，可自由使用和修改。
