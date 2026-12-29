<p align="center">
  <img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/icon-180.png" width="72" height="72" alt="DSH Chat Export 图标">
</p>

<h1 align="center">DSH Chat Export</h1>

<p align="center"><a href="README.en.md">English</a> | 简体中文</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-chat-export-kit"><img src="https://img.shields.io/npm/v/dsh-chat-export-kit?style=flat-square" alt="npm 版本"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License: MIT"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/DSH-0.2.2--rc.5-blue?style=flat-square" alt="DSH 0.2.2-rc.5"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/node-%3E%3D24.9-brightgreen?style=flat-square" alt="Node >= 24.9"></a>
</p>

把当前对话或任意历史会话导出成 **Markdown、HTML 或 PDF**。整个过程都在本地浏览器里完成，内容不会上传到任何地方。

## 截图

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-1.png" width="480" alt="DSH 会话标题栏中的导出图标（箭头所指）">

*导出入口在会话标题栏右侧，和分享、更多等按钮放在一起。*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-2.png" width="720" alt="导出对话框：对话、格式与内容选项">

*在弹窗里选择会话、格式和要包含的内容，再勾选需要的回合。*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-3.png" width="720" alt="导出的 PDF：封面与页码">

*PDF 带封面、页眉和「第 X / Y 页」页码，图片按两列网格排版，不会把整条消息压成一张小图。*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-4.png" width="720" alt="导出的 HTML 页面">

*HTML 是带样式的独立页面，可以直接打开或分享。*

## 功能

- **任意会话都能导出**：点标题栏的导出图标打开弹窗，默认当前会话，也可以从下拉框切换到其他历史会话；对话列表在打开下拉框时才加载，打开弹窗更快。
- **三种格式**：Markdown、带样式的独立 HTML 页面，以及浏览器本地生成的 PDF（对中文友好，按打印版式排版）。
- **数学公式正常排版**：HTML 和 PDF 会用内置的 KaTeX 把 TeX 公式排成真正的数学公式，支持 `$…$`、`\(…\)`、`$$…$$`、`\[…\]` 和 `math` 代码块；样式与数学字体只在内容包含公式时内嵌，离线打开也能显示。无法解析的公式会保留原文，不影响整篇导出。PDF 中超宽矩阵会按列拆成多行，并只保留一对括号。Markdown 导出会把有效的 `\(…\)` / `\[…\]` 规范为更通用的 `$…$` / `$$…$$`，显示效果取决于所用 Markdown 查看器是否启用数学公式支持。
- **dsh-ui 组件按文档元素排版**：表格、图表、卡片、步骤、时间线、diff 等 DSH 交互组件在 HTML 和 PDF 里会按真实文档元素呈现；暂不支持的类型会折叠成原始 JSON，不会直接把内容丢掉。
- **打印级 PDF**：可选封面（标题、会话短 ID、导出时间、回合数），每页带页眉和页码；多张图片会排成两列网格，长消息按段落分页，表格按行拆并重复表头，代码按行、列表按项拆分，不会把整段缩得很小；导出过程中会显示当前阶段和百分比。
- **图片直接内嵌**：会话里的图片会嵌入 HTML 和 PDF（单张 ≤5MB、单次导出总计 ≤30MB）；超限图片保留名称、尺寸等文字说明。PDF 渲染时图片会按需缩到最长边 1400px 以控制页面体积，HTML 保留原图。
- **思考过程可选**：默认不导出 reasoning；勾选「包含思考过程」后以可折叠区块呈现。
- **工具调用可选**：默认不导出工具调用和结果；勾选后保留参数与结果（过长会自动截断）。
- **中间助手消息可选**：默认每轮只保留最终回复；打开「包含中间助手消息」后会保留该轮的所有助手步骤。
- **隐私脱敏**：默认把 API Key / Token、密码字段、本地路径、邮箱、电话、IP 和私钥块替换成 `[API_KEY]`、`[PATH]` 这类标签，三种格式都生效。会话标题不脱敏；磁盘上的会话内容也不会被修改。
- **按回合挑选**：列出全部问答回合，默认全选，可以单条勾选，也可以全选或清空。
- **只看助手回复**：可以忽略用户提问，只导出助手回答（能和思考/工具开关叠加使用）。
- **数据只在本地流转**：插件通过同源 Host 路由读取 `sessionQuery`，内容只在本地 Host 进程和本地浏览器之间传递。
- **中英双语界面**：跟随 DSH 界面语言，简体中文和 English 都支持。

## 安装

前置：DeepSeek Harness Web（桌面版或 `dsh web`），以及 Node.js ≥ 24.9（DSH 0.2.2 的 Node 下限）。

从 npm 安装（推荐）：

```bash
dsh plugin --profile web add dsh-chat-export-kit
```

从 GitHub 源码安装：

```bash
dsh plugin --profile web add github:d-mails/dsh-chat-export
```

从本地目录安装：

```bash
dsh plugin --profile web add ./dsh-chat-export
```

把命令里的 `web` 换成你的 profile 名（例如 `desktop`）。装完重启 DSH，或者重新打开窗口，就能在任意对话的标题栏右侧看到导出图标。

## 使用

1. 打开任意对话，点标题栏右侧的**导出图标**。
2. 选择会话和格式，按需勾选「包含思考过程」「包含工具调用与结果」「包含中间助手消息」「忽略提问内容」。
3. 在回合列表里取消不想要的回合（默认全部选中）。
4. 点**导出**，浏览器会下载 `<标题>--<会话短ID>.<md|html|pdf>`。

## 兼容性

| DSH | 平台 | 状态 |
| --- | --- | --- |
| 0.2.2-rc.5 | Web（桌面版 / `dsh web`） | 已验证 |
| 更早的 0.2.x | Web | 未验证；`sessionQuery` / `webServer` 接口可能不同 |

需要 Node.js ≥ 24.9。DSH 还在快速迭代，插件 API 可能变化；升级 DSH 后如果插件失效，请对照新版 `sessionQuery` / `webServer` 接口调整。

## 说明与限制

- PDF 的每一页都是浏览器渲染出的整页图片，所以文字**不能选中，也不能搜索**，文件会比较大。长会话可能有几十页，生成时间也会随内容增加；生成时状态栏会显示百分比，随时可以取消。
- 如果直接生成 PDF 失败（或页数超过上限），会自动打开打印视图让你「另存为 PDF」；打印视图也打不开时会改为下载 HTML。
- 默认只导出用户消息和每轮最终的助手回复；中间的助手步骤可以通过「包含中间助手消息」打开。
- 图片附件以 data URI 内嵌，仅限 PNG/JPEG/WebP/GIF，单张 ≤5MB、单次导出 ≤30MB；其他文件或超限图片会显示为文字标签（名称、尺寸、字节数）。
- 无法渲染成文档元素的 `dsh-ui` 类型（Mermaid、SVG、3D 场景、未知类型）会折叠成原始 JSON。
- 数学公式使用随插件内置的 KaTeX（MIT 许可）在本地排版；非标准或不受支持的 TeX 命令会保留原始写法。Markdown 文件本身不执行渲染，需要在支持 `$…$` / `$$…$$` 的查看器中打开；PDF 里的公式和文字一样是页面图片的一部分，不能选中或搜索。单条公式上限 20,000 字符，单条消息最多 2,000 个公式，超限时保留原文；行间公式过宽时 HTML 可横向滚动；PDF 会把超宽矩阵按列均衡拆成多行（只保留一对括号）、长表达式在顶层运算符处换行，仍过宽的公式最多缩到 0.6。
- 复杂嵌套列表等高级 Markdown 结构仍可能被简化。
- 会话列表最多显示 300 个会话，不包含 subagent 子会话。
- 「忽略提问内容」是全局开关，不能按回合单独设置。

## 隐私

导出全程在本地完成：插件不访问外网、不写远程存储、没有遥测。对话内容只在本地 Host 进程和发起导出的浏览器之间、通过同源路由传递。

## 常见问题

- **升级后导出按钮不见了？** 2.0.0 的客户端 bundle 注册在旧模块 id 下；安装 2.0.1 或更新版本即可。
- **市场里为什么显示 “network” 能力标签？** 插件只调用本机同源的 Host 路由，不向互联网发请求，也没有遥测。
- **市场的版本号、下载量为什么不更新？** 目录每天重新生成一次；npm 下载量在首次下载后 24–72 小时才出现。
- **想提前用新版本？** 发版会先发到 npm 的 `next` 标签：`dsh plugin --profile <name> add dsh-chat-export-kit@next`，验证通过后再提升为 `latest`。
- **PDF 里的文字能搜索吗？** 不能，PDF 页面是图片；需要搜索文字时请导出 HTML 或 Markdown。
- **附件为什么没导出来？** 只内嵌 PNG/JPEG/WebP/GIF，单张 ≤5MB、单次 ≤30MB；其他文件会显示成文字标签。

## 开发

零外部运行时依赖，纯 ESM。Host 端代码在 `index.js` 和 `src/`，浏览器端在 `client.js`；离线公式排版所需的自带字体和 KaTeX 资源位于 `vendor/katex/`（MIT 许可）。

```bash
npm test          # 含 vendor SHA-256 校验
npm run coverage
```

## 致谢

- 感谢 [@Alvin20350](https://github.com/Alvin20350) 在 [PR #1](https://github.com/d-mails/dsh-chat-export/pull/1) 中贡献 TeX 数学公式渲染（内置 KaTeX 0.18.7 与离线字体方案）。
- 内置的 KaTeX 采用 MIT 许可，许可见 [vendor/katex/LICENSE](vendor/katex/LICENSE)。

## 许可

[MIT](LICENSE)
