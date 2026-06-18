# sf-symbol-mcp

语言：[English](README.md) | 简体中文

`sf-symbol-mcp` 是一个本地 MCP 服务器和 CLI，可以让编码智能体从 Mac 上已安装的 SF Symbols 应用中查询真实存在的 SF Symbol 名称。

它可以帮助 Codex、Claude Code、Cursor 和其他 MCP 客户端在生成 SwiftUI 或 UIKit 代码之前，停止猜测 `Image(systemName:)` 的值。

## 重要法律说明

本项目不是 Apple 项目，也不隶属于 Apple。

SF Symbols 和 SF Symbols 应用是 Apple 资源。本包不会分发 Apple 图稿、plist 元数据、生成的索引或完整符号数据库。它会读取用户本机已安装的 SF Symbols 应用中的元数据，并在该用户机器上写入本地索引。

请将 SF Symbols 用于应用内界面图标，例如标签页、工具栏按钮、列表行和状态指示器。不要将 SF Symbols 直接用作 App Store 图标、启动器图标、Logo、品牌标识、商标或营销 Logo。

## 环境要求

- macOS，用于访问官方 SF Symbols 应用的元数据路径
- Node.js 20 或更新版本
- SF Symbols 应用安装在 `/Applications/SF Symbols.app`，或通过 `SF_SYMBOLS_APP_PATH` 指向其他 `.app`

CLI 也可以通过用户提供的名称文件，使用 `--names-file` 构建一个有限的本地索引。

## 快速开始

这个 npm 包目前尚未发布。请先从本地 checkout 安装：

```bash
npm install
npm run build
npm install -g .
sf-symbol-mcp inspect
sf-symbol-mcp build-index
sf-symbol-mcp search "income trend chart" --platform iOS --min-os 17.0
sf-symbol-mcp serve
```

包发布到 npm 后，用户可以这样安装：

```bash
npm install -g sf-symbol-mcp
```

默认情况下，生成的索引会存储在包目录之外：

- macOS：`~/Library/Application Support/sf-symbol-mcp/sf-symbols-index.json`
- 其他平台：`~/.cache/sf-symbol-mcp/sf-symbols-index.json`

可以用下面的环境变量覆盖默认路径：

```bash
export SF_SYMBOLS_INDEX_PATH="$HOME/.sf-symbol-mcp/sf-symbols-index.json"
```

## 本地开发

```bash
npm install
npm run build
npm test
node dist/cli.js inspect
node dist/cli.js build-index
node dist/cli.js serve
```

## Codex 配置

全局安装后：

```bash
codex mcp add sf-symbols -- sf-symbol-mcp serve
```

从本地 checkout 使用：

```bash
npm install
npm run build
codex mcp add sf-symbols -- node /absolute/path/to/sf-symbol-mcp/dist/cli.js serve
```

将 `AGENTS.md` 中的规则加入 Apple 平台应用项目，让智能体在使用 SF Symbols 前先进行验证。

## Claude / Cursor MCP 配置

使用已安装 CLI 的 stdio transport：

```json
{
  "mcpServers": {
    "sf-symbols": {
      "command": "sf-symbol-mcp",
      "args": ["serve"]
    }
  }
}
```

本地 checkout 可使用：

```json
{
  "mcpServers": {
    "sf-symbols": {
      "command": "node",
      "args": ["/absolute/path/to/sf-symbol-mcp/dist/cli.js", "serve"]
    }
  }
}
```

## CLI 参考

```bash
sf-symbol-mcp inspect
sf-symbol-mcp build-index [--output path] [--names-file path]
sf-symbol-mcp search "calendar work schedule" --platform iOS --min-os 17.0 --limit 10
sf-symbol-mcp get calendar.badge.clock --platform iOS --min-os 17.0
sf-symbol-mcp suggest --intent "premium income trend card" --tone "premium, calm, not financial trading" --platform iOS --min-os 17.0
sf-symbol-mcp validate gearshape.fill fake.symbol --platform iOS --min-os 17.0
sf-symbol-mcp scan ./MyApp
sf-symbol-mcp validate-project ./MyApp --platform iOS --min-os 17.0
sf-symbol-mcp serve
```

## MCP 工具

- `health_check`：报告服务器健康状态、数据来源、生成索引状态和符号数量。
- `search_symbols`：按名称、关键词、类别和轻量语义扩展搜索符号。
- `get_symbol`：检查精确符号是否存在，并返回使用代码片段。
- `suggest_symbols`：根据产品意图推荐符号，并阻止 Logo 或 App 图标用途。
- `validate_symbols`：验证符号名称和目标平台兼容性。
- `usage_snippet`：为符号生成 SwiftUI 或 UIKit 代码片段。

## 环境变量

- `SF_SYMBOLS_APP_PATH`：自定义 `SF Symbols.app` 路径。
- `SF_SYMBOLS_INDEX_PATH`：自定义生成的本地 JSON 索引路径。

## 故障排查

### 找不到 `SF Symbols.app`

从 Apple Developer 安装 SF Symbols，或设置：

```bash
export SF_SYMBOLS_APP_PATH="/path/to/SF Symbols.app"
```

### 找不到索引

运行：

```bash
sf-symbol-mcp build-index
```

如果默认缓存目录不可写，请使用 `--output` 或 `SF_SYMBOLS_INDEX_PATH`。

### MCP 服务器输出了意外内容

`sf-symbol-mcp serve` 会把 stdout 保留给 MCP 协议消息。日志和诊断信息必须输出到 stderr。不要用会向 stdout 打印 banner 或 debug 输出的脚本包装该命令。

### 可用性判断看起来是近似值

SF Symbols 元数据暴露的是 SF Symbols 发布版本，而不是完美的平台矩阵。本项目会将发布年份映射到可能的 Apple 平台最低版本，作为实用的防护规则。边缘情况请以 SF Symbols 应用或 Apple 文档为准。

## 发布说明

npm 包会刻意排除本地 SF Symbols 数据。发布前请检查：

```bash
npm run build
npm test
npm pack --dry-run
```

tarball 中不应包含 `SF Symbols Names`、`data/generated/*`、Apple plist 文件、`.DS_Store`、编辑器 swap 文件或本地索引。
