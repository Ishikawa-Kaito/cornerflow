# CornerFlow 插件开发指南

> 版本：适用于 CornerFlow v1.1+

CornerFlow 提供了一套插件系统，允许开发者通过 JavaScript 模块扩展面板的功能。插件可以添加**自定义按钮动作**和**面板小组件（Widget）**，并通过内置 API 访问持久化存储、HTTP 请求等能力。

---

## 目录

- [快速开始](#快速开始)
- [插件结构](#插件结构)
- [清单文件 (package.json)](#清单文件)
- [入口模块 (index.js)](#入口模块)
- [插件 API 参考](#插件-api-参考)
  - [存储 (Storage)](#存储-storage)
  - [HTTP 请求](#http-请求)
  - [状态推送 (State)](#状态推送-state)
- [动作 (Actions)](#动作-actions)
  - [无状态动作](#无状态动作)
  - [有状态动作](#有状态动作)
- [小组件 (Widgets)](#小组件-widgets)
- [生命周期钩子](#生命周期钩子)
- [插件设置](#插件设置)
- [打包与分发](#打包与分发)
- [完整示例](#完整示例)

---

## 快速开始

用 3 个文件创建一个最小可用的插件：

```
my-plugin/
├── package.json
└── index.js
```

**package.json**

```json
{
  "name": "cornerflow-hello",
  "version": "1.0.0",
  "main": "index.js",
  "cornerflow": {
    "displayName": "Hello World",
    "description": "一个最简单的示例插件",
    "actions": [
      {
        "id": "greet",
        "label": "打招呼"
      }
    ]
  }
}
```

**index.js**

```js
export async function onLoad(api) {
  console.log("[Hello] 插件已加载");
}

export const actions = {
  greet: async (params, api) => {
    console.log("Hello from CornerFlow plugin!");
  },
};
```

将目录打包为 `.cfp` 文件（实质是 ZIP 格式），然后在 CornerFlow 设置中导入即可。

---

## 插件结构

```
my-plugin/
├── package.json          # 必需 - 清单文件，声明插件元信息和能力
├── index.js              # 必需 - 入口模块，导出生命周期钩子和处理函数
└── lib/                  # 可选 - 辅助模块
    └── utils.js
```

> **注意：** 插件运行在浏览器环境（WebView2）中，可以使用标准 Web API（如 `WebSocket`、`console`、`URL` 等），但无法访问 Node.js 内置模块。

---

## 清单文件

插件信息声明在 `package.json` 的 `cornerflow` 字段中。CornerFlow 读取该字段来注册插件的动作、小组件和设置项。

### 完整字段说明

```jsonc
{
  // ---- 标准 npm 字段 ----
  "name": "cornerflow-my-plugin",   // 插件 ID，全局唯一，建议以 cornerflow- 为前缀
  "version": "1.0.0",               // 语义化版本号
  "main": "index.js",               // 入口文件路径（默认 index.js）

  // ---- CornerFlow 专用字段 ----
  "cornerflow": {
    "displayName": "我的插件",        // 在 UI 中显示的名称
    "description": "插件的简要描述",   // 显示在插件列表中

    "actions": [                      // 可选 - 定义按钮动作
      {
        "id": "my-action",           // 动作 ID，插件内唯一
        "label": "执行操作",          // 用户添加按钮时看到的标签
        "stateful": false,           // 是否有状态（默认 false）
        "paramFields": [             // 可选 - 用户配置该动作时需要填写的参数
          {
            "key": "target",         // 参数键名
            "label": "目标地址",      // 参数标签
            "type": "string",        // 字段类型：string | password
            "placeholder": "示例值"   // 输入框占位文本
          }
        ]
      }
    ],

    "widgets": [                      // 可选 - 定义面板小组件
      {
        "id": "my-widget",           // 小组件类型 ID，插件内唯一
        "label": "数据展示",          // 用户添加小组件时看到的标签
        "paramFields": [             // 可选 - 用户配置该小组件时需要填写的参数
          {
            "key": "source",
            "label": "数据源",
            "type": "string",
            "placeholder": "sensor.xxx"
          }
        ]
      }
    ],

    "settings": [                     // 可选 - 插件全局设置项
      {
        "key": "server_url",
        "label": "服务器地址",
        "type": "string",
        "placeholder": "http://example.com"
      },
      {
        "key": "token",
        "label": "访问令牌",
        "type": "password",
        "placeholder": "your-secret-token"
      }
    ]
  }
}
```

### 字段类型

| 类型 | 说明 | 适用场景 |
|------|------|---------|
| `string` | 普通文本输入 | URL、ID、名称等 |
| `password` | 密码输入（隐藏显示） | Token、密钥等敏感信息 |

---

## 入口模块

入口文件（默认 `index.js`）使用 ES Module 语法导出以下成员：

```js
// ---- 生命周期钩子 ----

/**
 * 插件加载时调用（仅一次）
 * 适合做初始化工作：建立连接、读取配置等
 */
export async function onLoad(api) {}

/**
 * 面板显示时调用
 * 适合刷新数据、恢复连接等
 */
export async function onPanelShow(api) {}

/**
 * 面板隐藏时调用
 * 适合暂停轮询、释放资源等
 */
export async function onPanelHide(api) {}

// ---- 动作处理 ----

/**
 * 动作执行函数的映射表
 * 键名必须与 package.json 中 actions[].id 一致
 */
export const actions = {
  "my-action": async (params, api) => {
    // params: Record<string, string> - 用户配置的参数
    // api: PluginAPI - 插件 API 实例
  },
};

// ---- 状态查询 ----

/**
 * 返回有状态动作的当前状态（可选）
 * 仅对 stateful: true 的动作有意义
 */
export async function getActionState(actionId, params, api) {
  // 返回值: { active: boolean, label?: string }
  return { active: false };
}

/**
 * 返回小组件的展示数据（可选）
 */
export async function getWidgetData(widgetType, params, api) {
  // 返回值: { value: string, unit?: string, icon?: string, label?: string }
  return { value: "42", unit: "°C", label: "温度" };
}
```

---

## 插件 API 参考

每个导出函数都会收到一个 `api` 对象，包含以下命名空间：

### 存储 (Storage)

基于键值对的持久化存储，每个插件拥有独立的存储空间，数据保存在 `<config_dir>/plugin-data/<plugin_id>/storage.json`。

```js
// 读取
const value = await api.storage.get("my_key");
// value: any（未设置时返回 null）

// 写入
await api.storage.set("my_key", { count: 1, items: ["a", "b"] });
// value 可以是任意可 JSON 序列化的值
```

**典型用途：** 保存用户的服务器地址、令牌、偏好设置等。

### HTTP 请求

通过 Rust 后端代理发送 HTTP 请求，不受浏览器 CORS 限制。

```js
// GET
const res = await api.http.get("https://api.example.com/data", {
  headers: { Authorization: "Bearer xxx" },
});
// res: { status: number, body: any }

// POST
const res = await api.http.post("https://api.example.com/action", {
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ key: "value" }),
});

// PUT
await api.http.put(url, { headers, body });

// DELETE
await api.http.delete(url, { headers });
```

**返回值格式：**

```ts
{
  status: number;  // HTTP 状态码
  body: any;       // 响应体（自动尝试 JSON 解析，失败则返回原始字符串）
}
```

### 状态推送 (State)

允许插件主动推送状态更新到面板 UI，无需等待轮询。适用于 WebSocket 等实时数据源。

```js
// 推送按钮状态
api.state.pushButtonState(actionId, params, {
  active: true,       // 是否激活（决定按钮高亮显示）
  label: "已开启",    // 可选 - 覆盖按钮上的标签文字
});

// 推送小组件数据
api.state.pushWidgetData(widgetType, params, {
  value: "23.5",
  unit: "°C",
  label: "客厅温度",
});

// 获取当前订阅列表（查看哪些按钮/小组件正在使用本插件）
const subs = api.state.getSubscriptions();
// subs.actions: Array<{ actionId: string, params: Record<string, string> }>
// subs.widgets: Array<{ widgetType: string, params: Record<string, string> }>
```

> **提示：** `getSubscriptions()` 返回的是用户当前配置的、属于本插件的按钮和小组件列表。利用它可以只推送用户关心的数据，避免不必要的计算。

---

## 动作 (Actions)

动作是插件最核心的扩展点。用户在设置中添加按钮时，可以选择插件提供的动作类型。

### 无状态动作

执行一次性操作，执行后面板自动关闭。

```jsonc
// package.json
{
  "id": "send-notify",
  "label": "发送通知",
  "paramFields": [
    { "key": "message", "label": "消息内容", "type": "string", "placeholder": "Hello!" }
  ]
}
```

```js
// index.js
export const actions = {
  "send-notify": async (params, api) => {
    await api.http.post("https://notify.example.com/send", {
      body: JSON.stringify({ text: params.message }),
    });
  },
};
```

### 有状态动作

具有开/关等二元状态的动作。执行后面板不会关闭，按钮上会显示状态指示器（绿色圆环）。

```jsonc
// package.json
{
  "id": "toggle-light",
  "label": "灯光开关",
  "stateful": true,
  "paramFields": [
    { "key": "entity_id", "label": "设备ID", "type": "string", "placeholder": "light.bedroom" }
  ]
}
```

```js
// index.js
export const actions = {
  "toggle-light": async (params, api) => {
    await api.http.post(`${serverUrl}/api/toggle`, {
      body: JSON.stringify({ entity_id: params.entity_id }),
    });
  },
};

export async function getActionState(actionId, params, api) {
  if (actionId !== "toggle-light") return null;
  const res = await api.http.get(`${serverUrl}/api/state/${params.entity_id}`);
  return { active: res.body?.state === "on" };
}
```

**状态轮询机制：** 面板可见时，CornerFlow 每 5 秒调用一次 `getActionState` 来刷新按钮状态。如果你的数据源支持实时推送（如 WebSocket），可以通过 `api.state.pushButtonState()` 主动推送，获得更好的响应速度。

---

## 小组件 (Widgets)

小组件显示在面板的快捷按钮网格下方，用于展示实时数据（如传感器读数、系统状态等）。

```jsonc
// package.json
{
  "widgets": [
    {
      "id": "sensor-display",
      "label": "传感器",
      "paramFields": [
        { "key": "entity_id", "label": "传感器ID", "type": "string", "placeholder": "sensor.temperature" }
      ]
    }
  ]
}
```

```js
// index.js
export async function getWidgetData(widgetType, params, api) {
  if (widgetType !== "sensor-display") return null;

  const res = await api.http.get(`${serverUrl}/api/state/${params.entity_id}`);

  return {
    value: res.body?.state ?? "--",        // 必需 - 主要展示值
    unit: res.body?.unit || "",            // 可选 - 单位（如 °C、%）
    label: res.body?.name || "传感器",      // 可选 - 标签
    icon: "thermometer",                    // 可选 - 图标名称
  };
}
```

**WidgetData 返回值：**

| 字段 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `value` | `string` | 是 | 显示的主要值 |
| `unit` | `string` | 否 | 值的单位 |
| `label` | `string` | 否 | 小组件标签 |
| `icon` | `string` | 否 | 图标名称 |

---

## 生命周期钩子

```
插件安装并启用
       │
       ▼
   onLoad(api)          ← 应用启动 / 插件首次加载
       │
       ▼
  ┌──────────┐
  │ 等待触发  │◄─────────────────┐
  └────┬─────┘                   │
       │ 用户触发角落             │
       ▼                         │
  onPanelShow(api)               │
       │                         │
       │  面板可见期间:            │
       │  - getActionState 轮询   │
       │  - getWidgetData 轮询    │
       │  - pushState 实时推送     │
       │                         │
       ▼                         │
  onPanelHide(api) ──────────────┘
```

| 钩子 | 调用时机 | 典型用途 |
|------|---------|---------|
| `onLoad` | 插件被加载时（一次） | 初始化连接、读取配置 |
| `onPanelShow` | 面板每次显示时 | 刷新数据、恢复轮询 |
| `onPanelHide` | 面板每次隐藏时 | 暂停轮询、节省资源 |

---

## 插件设置

`settings` 字段定义插件的全局配置项。用户在设置界面中填写后，值通过 `api.storage` 读取。

```jsonc
// package.json
"settings": [
  {
    "key": "server_url",
    "label": "服务器地址",
    "type": "string",
    "placeholder": "http://192.168.1.100:8123"
  },
  {
    "key": "token",
    "label": "访问令牌",
    "type": "password",
    "placeholder": "长期访问令牌"
  }
]
```

```js
// index.js - 读取设置
export async function onLoad(api) {
  const serverUrl = await api.storage.get("server_url");
  const token = await api.storage.get("token");

  if (!serverUrl || !token) {
    console.log("插件未配置，请在设置中填写服务器信息");
    return;
  }

  // 使用配置初始化...
}
```

---

## 打包与分发

### .cfp 格式

CornerFlow 插件包使用 `.cfp` 扩展名，实质上是一个标准的 ZIP 压缩包。

**打包方式：**

```bash
# 进入插件目录
cd my-plugin

# 方式一：直接压缩当前目录内容
zip -r ../my-plugin.cfp .

# 方式二：从外部压缩（包含一层目录）
cd ..
zip -r my-plugin.cfp my-plugin/

# 两种方式都支持，CornerFlow 会自动识别
```

**限制条件：**

| 限制项 | 值 |
|--------|-----|
| 最大文件数 | 200 个 |
| 解压后最大体积 | 50 MB |
| 必须包含 | `package.json` 和入口文件 |

### 安装方式

1. **通过 .cfp 文件安装：** 在设置 > 插件页面中点击「安装插件」，选择 `.cfp` 文件
2. **通过目录安装（开发模式）：** 选择插件的目录路径直接安装，方便开发调试

### 安装目录

插件安装后存放在：

```
<config_dir>/plugins/<plugin_id>/
```

插件数据存放在：

```
<config_dir>/plugin-data/<plugin_id>/storage.json
```

---

## 完整示例
请参考/plugins/*

---


## API 类型速查

```ts
interface PluginAPI {
  storage: {
    get(key: string): Promise<any>;
    set(key: string, value: any): Promise<void>;
  };
  http: {
    get(url: string, opts?: { headers?: Record<string, string> }): Promise<HttpResponse>;
    post(url: string, opts?: { headers?: Record<string, string>; body?: string }): Promise<HttpResponse>;
    put(url: string, opts?: { headers?: Record<string, string>; body?: string }): Promise<HttpResponse>;
    delete(url: string, opts?: { headers?: Record<string, string> }): Promise<HttpResponse>;
  };
  state: {
    pushButtonState(actionId: string, params: Record<string, string>, state: ButtonState): void;
    pushWidgetData(widgetType: string, params: Record<string, string>, data: WidgetData): void;
    getSubscriptions(): {
      actions: Array<{ actionId: string; params: Record<string, string> }>;
      widgets: Array<{ widgetType: string; params: Record<string, string> }>;
    };
  };
}

interface HttpResponse {
  status: number;
  body: any;
}

interface ButtonState {
  active: boolean;
  label?: string;
}

interface WidgetData {
  value: string;
  unit?: string;
  icon?: string;
  label?: string;
}
```

---

## License

CornerFlow 使用 MIT 许可证。我们鼓励社区开发和分享插件。
