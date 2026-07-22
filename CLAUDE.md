# easybot-plugin-template

EasyBot 插件开发模板项目。

## AI 资源文件

开发 EasyBot 插件时，请以 `docs/plugin-development-guide.md` 为权威参考。该文件包含：
- ImMessage 类型定义
- Hook 流水线（preProcess → postReceive → preReply → postSend）
- PluginApi 接口（log、sendMessage、sendImage 等）
- 配置表单（fields）声明
- 插件定义（PluginDefinition）类型
- 完整示例和故障排除

## 项目结构

```
src/
├── types.ts    ← 类型定义（从 plugin-development-guide.md 附录 A 提取）
└── plugin.ts   ← 插件逻辑，import type from './types'
```

## 构建

```bash
npm run build   # 编译 src/plugin.ts → plugin.js
npm run watch   # 监听文件变更自动编译
```
