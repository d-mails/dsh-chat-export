<p align="center">
  <img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/icon-180.png" width="72" height="72" alt="DSH Chat Export 图标">
</p>

<h1 align="center">DSH Chat Export</h1>

<p align="center"><a href="README.md">English</a> | 简体中文</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-chat-export-kit"><img src="https://img.shields.io/npm/v/dsh-chat-export-kit?style=flat-square" alt="npm 版本"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License: MIT"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/DSH-0.2.2--rc.5-blue?style=flat-square" alt="DSH 0.2.2-rc.5"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/node-%3E%3D24.9-brightgreen?style=flat-square" alt="Node >= 24.9"></a>
</p>

把当前会话或任意历史会话导出为 **Markdown / HTML / PDF**，全程在本地浏览器完成，不上传任何内容。

## 截图

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-1.png" width="480" alt="DSH 会话标题栏中的导出图标（箭头所指）">

*标题栏右侧的导出图标（箭头所指）。*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-2.png" width="720" alt="导出对话框：对话、格式与内容选项">

*可选择对话、格式、内容选项与要导出的回合。*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-3.png" width="720" alt="导出的 PDF：封面与页码">

*PDF 输出带封面、页眉与页码。*

<img src="https://raw.githubusercontent.com/d-mails/dsh-chat-export/main/assets/screenshot-4.png" width="720" alt="导出的 HTML 页面">

*HTML 输出保持相同的样式，为独立自包含页面。*

## 功能

- **选择对话导出**：标题栏的导出图标打开对话框，默认当前会话，也可从下拉列表选择任意历史会话。
- **三种格式**：Markdown、HTML（带样式的独立网页）、PDF（浏览器端光栅化生成，支持中文，打印级排版）。
- **dsh-ui 保真**：DSH 的交互式 `dsh-ui` 组件（表格、图表、卡片、步骤、时间线、diff 等）在 HTML 与 PDF 中按真实文档元素排版，不再被压平或丢弃；未支持的类型会回退为可折叠的原始 JSON。
- **打印级 PDF**：可选封面（标题、会话短 ID、导出时间、回合数），每页带页眉与会话标题，页脚显示「第 X / Y 页」。
- **图片附件内嵌**：会话中的图片会嵌入 HTML 与 PDF（单张 ≤5MB、单次导出总计 ≤30MB）；超限图片仍以可读标签表示。
- **思考过程可选**：默认忽略对话中的思考（reasoning）内容；勾选「包含思考过程」后以可折叠区块导出。
- **工具调用可选**：默认忽略工具调用与结果；勾选后导出每个工具调用的参数与结果（结果超长会自动截断）。
- **中间步骤可选**：默认每轮只导出最终助手回复；勾选「包含中间助手消息」后保留该轮所有助手步骤。
- **隐私脱敏**：默认把 API Key / Token、密码字段、本地路径、邮箱、电话、IP 与私钥块替换为类型标签（`[API_KEY]`、`[PATH]` 等），三种格式都生效；会话标题不脱敏，磁盘上的会话内容不会被修改。
- **回合选择**：列出全部问答回合并默认全选，可逐条勾选或全选/清空，只导出需要的部分。
- **忽略提问内容**：可勾选只导出助手回复，不导出用户提问（可按需叠加思考/工具）。
- **本地安全**：插件通过同源 Host 路由读取 `sessionQuery`，数据只在本地进程与本地浏览器之间流转。
- **中英双语界面**：跟随 DSH 界面语言，支持简体中文与 English（界面与导出文件标签）。

## 安装

前置：DeepSeek Harness Web（桌面版或 `dsh web`），Node.js ≥ 24.9（DSH 0.2.2 的 Node 下限）。

从 npm 安装：

```bash
dsh plugin --profile web add dsh-chat-export-kit
```

从 GitHub 源码安装：

```bash
dsh plugin --profile web add github:d-mails/dsh-chat-export
```

本地目录安装：

```bash
dsh plugin --profile web add ./dsh-chat-export
```

安装后重启 `dsh web`（或重新打开 DSH），在任意对话标题栏右侧即可看到导出图标（向下箭头）。

## 使用

1. 打开任意对话，在标题栏右侧点击 **导出图标**（向下箭头）。
2. 选择对话、格式，按需勾选「包含思考过程」「包含工具调用与结果」「包含中间助手消息」「忽略提问内容」。
3. 在回合列表中取消不需要的回合（默认全部选中）。
4. 点击 **导出**，浏览器下载 `<标题>--<会话短ID>.<md|html|pdf>`。

## 兼容性

| DSH | 平台 | 状态 |
| --- | --- | --- |
| 0.2.2-rc.5 | Web（桌面版 / `dsh web`） | 已验证 |
| 更早的 0.2.x | Web | 未验证；`sessionQuery` / `webServer` 接口可能不同 |

需要 Node.js ≥ 24.9（DSH 0.2.2 的 Node 下限）。DSH 处于快速迭代期，插件 API 可能变化；升级 DSH 后若失效，请对照新版 `sessionQuery` / `webServer` 接口调整。

## 说明与限制

- PDF 由浏览器把导出 HTML 光栅化为**整页图片**后组装为多页 PDF；分页优先在真实渲染图的空白行带中切分，但极密内容找不到可用空白带时仍可能被切到。因为是图片，PDF 文字**不可选中/搜索**，文件也较大；生成耗时随对话长度增加（长文可能数十页）。工具栏的「取消」会中断请求与光栅化，状态栏会显示百分比。
- 若当前环境无法直接生成 PDF（或对话过长），会自动打开打印视图让你「另存为 PDF」；打印视图也无法打开时再下载 HTML。
- 默认只导出用户消息与每轮最终的助手回复；中间的助手步骤可通过「包含中间助手消息」开关保留。
- 图片附件以 data URI 内嵌，仅限 PNG/JPEG/WebP/GIF，单张 ≤5MB、单次导出 ≤30MB；其他文件与超限图片以可读标签表示（名称、尺寸、字节数）。
- 无法渲染为文档元素的 `dsh-ui` 类型（Mermaid、SVG、3D 场景、未知类型）回退为可折叠的原始 JSON。
- Markdown 转换不支持数学公式、复杂嵌套列表等高级语法。
- 会话列表最多显示 300 个会话，不包含 subagent 子会话。
- 「忽略提问内容」是全局开关，不是逐回合开关。

## 隐私

导出完全本地：插件不发起外网请求、不写远程存储、无遥测。所有对话内容仅在本地 Host 进程与发起导出的本地浏览器之间、经同源路由传递。

## 常见问题

- **升级后导出按钮消失了？** 2.0.0 的客户端 bundle 注册在旧的模块 id 下；请安装 2.0.1 或更高版本。
- **市场为什么显示 “network” 能力标签？** 插件只调用本机同源的 Host 路由，不向互联网发请求、无遥测。
- **市场的版本号/下载量为什么不更新？** 目录每天重建一次；npm 下载量在首次下载后 24–72 小时才出现。
- **想提前用新版本？** 发版会先发到 npm 的 `next` 标签：`dsh plugin --profile <name> add dsh-chat-export-kit@next`；验证后再提升为 `latest`。
- **PDF 文字能搜索吗？** 不能，PDF 页面是图片；需要文字搜索时请用 HTML 或 Markdown。
- **附件为什么缺失？** 只内嵌 PNG/JPEG/WebP/GIF，单张 ≤5MB、单次 ≤30MB；其他文件显示为可读标签。

## 开发

零运行时依赖，纯 ESM。Host 端代码在 `index.js` 与 `src/`，浏览器端在 `client.js`。

```bash
node --test test/core.test.js test/client.test.js test/handlers.test.js test/features.test.js
```

## 许可

[MIT](LICENSE)
