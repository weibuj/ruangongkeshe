# 砺声远航 — 基于大模型RAG与LoRA微调的新闻传播垂类智能体助学平台

面向国际传播专业教学的新传垂类 AI 助学平台。前端 React + TypeScript，后端由 `server.mjs` 中转对接**讯飞星辰 Agent 工作流 API**，实现「案例拆解 / 表达改写 / 合规检查 / 受众适配 / 脚手架写作 / 范文对标 / 智能答疑 / 学情分析」八大功能，覆盖学、练、评、改全流程。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端框架 | React 18 + TypeScript |
| 构建 | Vite 5 |
| 样式 | Tailwind CSS |
| 路由 | React Router v6 |
| 状态 | zustand（persist 持久化历史记录） |
| 请求 | axios |
| 图表 | Recharts（学情雷达图） |
| 图标 | lucide-react |
| 后端网关 | Node.js（`server.mjs`，零依赖，仅用内置模块） |

## 架构

```
浏览器（前端：只发「功能名」func，无密钥、无 flow_id）
   │  POST /api/workflow/v1/chat/completions
   ▼
server.mjs（服务端网关）
   │  ① func → 真实 flow_id 映射
   │  ② 注入 Authorization: Bearer {API_KEY}:{API_SECRET}
   ▼
讯飞星辰 Workflow API（xingchen-api.xf-yun.com）
```

密钥和 8 个 flow_id 只存在于服务端 `server.mjs` + `.env`，前端代码不含任何敏感信息。

## 项目结构

```
├── server.mjs            # 后端网关：静态托管 + 接口转发 + 鉴权注入
├── .env.example          # 环境变量模板（复制成 .env 填真实密钥）
├── vite.config.ts        # Vite 配置（/api 代理到 3000）
└── src/
    ├── App.tsx           # 路由与登录门禁
    ├── auth.ts           # 演示账号（前端登录门禁）
    ├── services/api.ts   # API 服务层（8 个功能方法）
    ├── store/appStore.ts # zustand 全局状态 + 历史记录持久化
    ├── components/       # Layout（侧边栏布局）、HistoryPanel（历史记录）
    ├── pages/            # 各功能页
    │   ├── HomePage.tsx            # 首页
    │   ├── WorkshopPage.tsx        # 习作工坊（四项功能入口）
    │   ├── CaseAnalysisPage.tsx    # 案例拆解
    │   ├── ExpressionRewritePage.tsx # 表达改写
    │   ├── CompliancePage.tsx      # 合规检查
    │   ├── AudienceAdaptationPage.tsx # 受众适配
    │   ├── ScaffoldWritingPage.tsx # 脚手架写作
    │   ├── CasesPage.tsx           # 范文对标 / 案例研学
    │   ├── QaPage.tsx              # 智能答疑
    │   ├── ProfilePage.tsx         # 学情分析
    │   └── LoginPage.tsx
    ├── data/             # 71 篇获奖范文库、国家/语言数据、Mock 兜底数据
    └── types/            # TypeScript 类型定义
```

## 快速开始

### 环境要求

- Node.js 18+（`server.mjs` 只用内置模块，无需额外依赖）

### 1. 配置密钥

复制模板并填入讯飞星辰平台的真实密钥：

```bash
cp .env.example .env
```

编辑 `.env`：

```bash
XINGCHEN_API_KEY=你的_API_Key
XINGCHEN_API_SECRET=你的_API_Secret
```

> `.env` 已被 `.gitignore` 忽略，不会被提交。

### 2. 安装依赖

```bash
npm install
```

### 3. 启动（需要两个终端）

```bash
# 终端 1：启动后端网关（读 .env，默认 3000 端口）
node server.mjs

# 终端 2：启动前端开发服务器（5173，/api 自动代理到 3000）
npm run dev
```

访问 http://localhost:5173 ，演示账号：`admin` / `123456`。

### 4. 构建生产版本

```bash
npm run build
```

生产环境由 `server.mjs` 同时托管 `dist/` 静态文件并转发 `/api`，构建后执行 `node server.mjs` 即可上线。

## 密钥安全说明

- API Key / Secret 只存在于服务端 `.env`，前端与浏览器「查看源代码」均不可见。
- 8 个功能共用的 flow_id 只在 `server.mjs` 内做映射，前端只传功能名 `func`。
- 提交代码 / 打包时务必确认 `.env` 未被包含；如需演示，请使用 `.env.example` 中的占位符 + 说明。

## 讯飞星辰 Agent 应用 ID（可复现凭据）

本项目基于讯飞星辰 Agent 平台构建，未自训模型权重文件。所有功能均通过平台工作流（Workflow）实现，每个功能对应一个 **flow_id**（即工作流发布为 API 后的服务标识）。由于多入参工作流仅支持发布为 API 调用，评审验证时需检查服务端代码中的 flow_id 映射与鉴权注入逻辑，而非在控制台界面直接交互。

- **平台 AppID**：`9b8836b4`（登录讯飞星辰控制台 → 我的应用 → 可凭此 ID 定位到本项目的应用）

| 功能名称（func） | 对应的 flow_id（API 工作流 ID） |
|---|---|
| 案例拆解 | `7490177430078754816` |
| 表达改写 | `7490178991853469696` |
| 合规检查 | `7490499420847378432` |
| 受众适配 | `7490504053720104960` |
| 脚手架写作 | `7490902933834719232` |
| 智能答疑 | `7490905454006964224` |
| 案例研学 | `7493402908631797760` |
| 学情分析 | `7494100008653574144` |

**验证方式**：
- 评审可凭 AppID `9b8836b4` 在讯飞星辰控制台检索到本项目的应用。
- 评审可检查 `server.mjs` 中 `flowMap` 对象是否完整包含上述 8 个 func → flow_id 映射。
- 评审可检查 `.env.example` 是否仅包含变量名（无真实密钥），以及 `server.mjs` 是否通过 `process.env.XINGCHEN_API_KEY` 和 `process.env.XINGCHEN_API_SECRET` 从环境变量读取密钥并注入请求头。
- 如有讯飞星辰平台 API 密钥，评审可自行使用上述 flow_id 调用 API 接口验证工作流返回结果。

> 注：以上 flow_id 已在 `server.mjs` 中硬编码（非敏感信息），前端仅传递 `func` 名称，不暴露 ID。项目不包含任何真实密钥，所有敏感信息需通过 `.env` 配置。

## 功能一览

| 功能 | 说明 |
|---|---|
| 案例拆解 | 分层启发式拆解（表层→叙事框架→跨文化策略→理论溯源） |
| 表达改写 | 逐句对比改写方案，支持多体裁切换 |
| 合规检查 | 三层校验 + 风险分级 + 改写建议 |
| 受众适配 | 目标国家 / 语言 / 受众层级 / 难度自适应 |
| 脚手架写作 | 五步分步引导（选题→框架→素材→初稿→润色） |
| 案例研学 | 71 篇获奖范文库语义检索 |
| 智能答疑 | 启发式多轮对话，追问不直接给答案 |
| 学情分析 | 能力雷达图 + 掌握/薄弱知识点 + 个性化反馈 |

## 关于 Mock 数据

`src/data/mockData.ts` 为早期开发期的兜底假数据，由 `src/services/api.ts` 顶部的 `USE_MOCK` 开关控制（当前为 `false`，走真实接口）。仅当后端接口不可用时，可临时置为 `true` 进行纯前端演示。

