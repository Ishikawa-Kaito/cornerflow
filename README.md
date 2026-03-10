<p align="center">
  <img src="src/assets/logo.svg" width="120" alt="CornerFlow Logo" />
</p>

<h1 align="center">CornerFlow</h1>

<p align="center">
  <strong>鼠标移至屏幕角落，即刻唤出你的快捷操作面板</strong>
</p>

<p align="center">
  <a href="#功能特性">功能特性</a> &bull;
  <a href="#截图预览">截图预览</a> &bull;
  <a href="#安装">安装</a> &bull;
  <a href="#插件系统">插件系统</a> &bull;
  <a href="#开发">开发</a> &bull;
  <a href="#架构">架构</a> &bull;
  <a href="#参与贡献">参与贡献</a> &bull;
  <a href="#许可证">许可证</a>
</p>

<p align="center">
  <img src="https://img.shields.io/github/v/release/Ishikawa-Kaito/CornerFlow?style=flat-square" alt="GitHub release" />
  <img src="https://img.shields.io/github/license/Ishikawa-Kaito/CornerFlow?style=flat-square" alt="License" />
  <img src="https://img.shields.io/github/stars/Ishikawa-Kaito/CornerFlow?style=flat-square" alt="Stars" />
</p>

---

<p align="center">
  <img src="docs/assets/trigger.gif" width="600" alt="CornerFlow 演示" />
</p>

## 功能特性

- **角落触发** — 鼠标移至屏幕任意角落即可唤出面板，支持自定义触发角落和停留延迟
- **快捷按钮** — 创建按钮来打开网址、启动程序或执行命令，可从 5000+ 图标中选择并自定义颜色
- **拖拽排序** — 直观的拖拽操作，轻松调整快捷方式顺序
- **插件系统** — 通过 `.cfp` 插件扩展功能，内置 Home Assistant 插件用于智能家居控制
- **小组件支持** — 插件可提供实时更新的小组件显示在面板上
- **有状态操作** — 支持开关式操作，实时显示状态指示器

## 截图预览

| 快捷面板 | 设置界面 | 添加小组件 |
|:---:|:---:|:---:|
| <img src="docs/assets/MainPanel.png" width="280" alt="快捷面板" /> | <img src="docs/assets/Settings.png" width="280" alt="设置界面" /> | <img src="docs/assets/AddWidget.png" width="280" alt="添加小组件" /> |

## 安装

### 下载

从 [Releases](https://github.com/Ishikawa-Kaito/CornerFlow/releases) 页面下载最新安装包。

### 从源码构建

**前置要求：**

- [Node.js](https://nodejs.org/) >= 18
- [Rust](https://rustup.rs/) >= 1.70
- [Tauri v2 环境要求](https://v2.tauri.app/start/prerequisites/)（Windows 需要 WebView2）

```bash
git clone https://github.com/Ishikawa-Kaito/CornerFlow.git
cd CornerFlow

npm install

# 开发模式运行
npm run tauri dev

# 生产环境构建
npm run tauri build
```

构建产物位于 `src-tauri/target/release/bundle/`。

## 插件系统

CornerFlow 支持通过 `.cfp` 插件扩展功能。插件可提供自定义操作、实时小组件和独立配置界面。内置 **Home Assistant** 插件，支持直接在面板上切换智能家居设备和查看传感器数据。

通过设置 > 插件导入 `.cfp` 文件即可安装。插件开发文档详见 [插件开发指南](docs/plugin-development.md)。

## 开发

```bash
npm install

# 启动开发模式（前端热更新 + Rust 自动重编译）
npm run tauri dev

# 前端类型检查
npm run build

# 构建生产安装包
npm run tauri build
```

### 开发环境要求

- **Node.js** >= 18
- **Rust** >= 1.70（通过 [rustup](https://rustup.rs/) 安装）
- **Tauri v2 CLI**：`npm install -g @tauri-apps/cli`
- **Windows**：WebView2 运行时（Windows 10/11 已预装）

## 架构

```
CornerFlow
├── src-tauri/           # Rust 后端（Tauri v2）
│   └── src/
│       ├── main.rs          # 应用入口
│       ├── lib.rs           # Tauri 构建器与初始化
│       ├── commands.rs      # IPC 命令处理
│       ├── tray.rs          # 系统托盘
│       ├── config/          # 数据模型与原子化 JSON 持久化
│       ├── mouse/           # 全局鼠标钩子与角落检测
│       ├── window/          # 面板与设置窗口管理
│       └── plugin/          # 插件管理器与 API
│
├── src/                 # React/TypeScript 前端
│   ├── pages/               # PanelPage, SettingsPage
│   ├── components/          # UI 组件（panel/, settings/, ui/）
│   ├── stores/              # Zustand 状态管理
│   ├── plugins/             # 前端插件管理器
│   ├── lib/                 # 工具函数与 Tauri 调用封装
│   └── types/               # TypeScript 类型定义
│
└── plugins/             # 内置插件
    └── cornerflow-ha/       # Home Assistant 集成
```

### 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | [Tauri v2](https://v2.tauri.app/) |
| 后端 | Rust, tokio, rdev, reqwest |
| 前端 | React, TypeScript, Vite |
| 样式 | Tailwind CSS|
| 状态管理 | Zustand|
| 拖拽 | @dnd-kit |
| 图标 | Lucide + Tabler Icons |

## 路线图

- [ ] 多显示器支持
- [ ] macOS / Linux 支持
- [ ] 插件市场 / 注册中心
- [ ] 自定义面板主题
- [ ] 键盘快捷键触发
- [ ] 插件小组件布局自定义

## 参与贡献

欢迎贡献代码！请随时提交 Pull Request。

1. Fork 本仓库
2. 创建功能分支（`git checkout -b feature/amazing-feature`）
3. 提交更改（`git commit -m 'Add some amazing feature'`）
4. 推送到分支（`git push origin feature/amazing-feature`）
5. 发起 Pull Request

## 许可证

[MIT](LICENSE)

---

<p align="center">
  基于 Tauri + React + Rust 构建
</p>
