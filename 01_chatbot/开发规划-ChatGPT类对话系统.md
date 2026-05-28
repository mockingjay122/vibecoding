# 类 ChatGPT 对话问答系统实施规划（四阶段）

## 1. 项目目标与范围

本项目目标是开发一个类 ChatGPT 的 Web 对话系统，首版（MVP）聚焦以下能力：

1. 基础用户问答功能（单轮/多轮）
2. 历史聊天保存与回放功能
3. Markdown 渲染与代码高亮展示
4. 现代化前端 UI（聊天布局、侧边历史、模式切换、状态反馈）
5. DeepSeek 双服务接口集成：
   - 对话模型接口（Chat）
   - 推理模式接口（Reasoner）
6. 模型思考过程展示区域 UI（若接口提供可展示字段则实时呈现）

> 说明：
> - 思考过程展示能力依赖模型与接口返回内容，需遵循平台安全与合规要求。
> - API Key 必须保存在后端，不允许前端直连模型服务。

---

## 2. 推荐技术栈（MVP）

### 前端
- React + Vite + TypeScript
- UI：Tailwind CSS + 组件库（可选：shadcn/ui）
- Markdown：react-markdown
- 代码高亮：rehype-highlight 或 Prism.js
- 状态管理：React Context/Zustand（二选一）

### 后端
- Node.js + NestJS（或 Express + TypeScript）
- ORM：Prisma
- 数据库：PostgreSQL（开发环境可先 SQLite，后迁移）
- 接口风格：REST（后续可扩展 WebSocket/SSE 流式）

### 测试与工程化
- 前端：Vitest + React Testing Library
- 后端：Jest + Supertest
- E2E：Playwright
- 代码规范：ESLint + Prettier

---

## 3. 系统模块拆分

1. `ui-web`：前端应用
2. `api-server`：后端服务
3. `db`：数据库模型（Prisma schema + migration）

核心业务实体：
- `User`（MVP 可简化为匿名访客）
- `Conversation`（会话）
- `Message`（消息，包含角色、内容、模式、时间戳）
- `ModelLog`（可选，记录调用模型元信息）

---

## 4. 四阶段实施计划（按你要求的顺序）

## 阶段一：项目创建与前端 UI 优先（先做 UI）

### 目标
在不依赖真实后端的情况下，先把页面和交互框架做完整，建立“可演示”的前端原型。

### 任务清单
1. 初始化前端项目（React + Vite + TS）
2. 搭建页面结构：
   - 左侧：历史会话列表
   - 右侧：当前对话区
   - 顶部：模型模式切换（对话 / 推理）
   - 底部：输入框 + 发送按钮
3. 聊天气泡渲染（user/assistant 区分样式）
4. Markdown 渲染 + 代码高亮
5. “思考过程”展示面板（可折叠区域）
6. 接入 Mock 数据与 Mock API（本地 JSON）
7. 基础交互：新建会话、切换会话、发送消息（本地临时状态）

### 阶段产出
- 高保真前端 UI
- 本地可演示聊天交互闭环
- 明确后端接口契约草案（由前端倒推）

### 验收标准
- 可以在浏览器完成完整聊天流程演示
- Markdown 与代码块显示正确
- 思考过程区可显示 Mock 内容并可开关
- 支持“对话模式/推理模式”切换按钮

---

## 阶段二：后端与数据库开发（再做后端与存储）

### 目标
实现会话持久化与模型调用能力，打通 DeepSeek 双接口。

### 任务清单
1. 初始化后端项目（NestJS/Express + TS）
2. 设计并实现数据库模型（Prisma）：
   - Conversation
   - Message
   - （可选）ModelLog
3. 完成 CRUD 接口：
   - `POST /conversations`
   - `GET /conversations`
   - `GET /conversations/:id/messages`
   - `POST /conversations/:id/messages`
4. 集成 DeepSeek：
   - Chat 接口（普通对话）
   - Reasoner 接口（推理模式）
5. 统一封装 `LLMService`：按模式路由到不同模型接口
6. 处理思考过程字段：
   - 若返回 reasoning 字段，入库并返回前端
   - 若无该字段，返回空并保持 UI 兼容
7. 安全与配置：
   - `.env` 管理 `DEEPSEEK_API_KEY`
   - 后端代理模型请求，前端不暴露密钥

### 阶段产出
- 可用数据库与迁移脚本
- 完整后端 API
- DeepSeek 双模式可调用
- 历史聊天真实保存与读取

### 验收标准
- 新建会话、发送消息后可持久化
- 重启服务后历史记录仍可读取
- 模式切换可正确走不同模型接口
- 错误场景（超时/限流）有可读报错

---

## 阶段三：联调与功能完善

### 目标
前后端打通，完成 MVP 功能闭环与体验优化。

### 任务清单
1. 前端接入真实后端 API，移除 Mock
2. 会话列表与消息流同步数据库
3. 对话模式切换与后端参数联动
4. 思考过程 UI 与后端返回字段联调
5. 提升交互体验：
   - 发送中状态（loading）
   - 错误重试
   - 自动滚动到底部
   - 长消息与代码块样式优化
6. 基础性能优化：
   - 分页加载历史消息（可选）
   - 减少不必要渲染

### 阶段产出
- 可真实使用的类 ChatGPT MVP
- 核心功能稳定可演示

### 验收标准
- 前后端完整连通，无关键阻塞 bug
- 历史会话可创建、切换、查看
- Markdown 及代码高亮表现稳定
- 思考过程区与答案区显示逻辑清晰

---

## 阶段四：测试、发布与验收（最后测试）

### 目标
通过测试保证质量，并完成上线准备。

### 任务清单
1. 单元测试：
   - 后端服务层（会话、消息、LLM 路由）
   - 前端关键组件（消息渲染、模式切换）
2. 接口测试：
   - 会话与消息 API
   - DeepSeek 调用异常处理
3. E2E 测试：
   - 新建会话 → 发送问题 → 返回答案 → 刷新后历史仍在
4. 质量检查：
   - ESLint/Prettier
   - 构建产物检查
5. 发布准备：
   - 环境变量清单
   - 部署脚本
   - 回滚策略

### 阶段产出
- 测试报告
- 上线部署文档
- MVP 验收结论

### 验收标准
- 核心流程测试通过率 >= 95%
- 无阻断级缺陷
- 部署后可稳定完成完整对话闭环

---

## 5. DeepSeek 双接口设计建议

## 5.1 模式定义
- `chat`：普通对话模式（响应快，适合日常问答）
- `reasoner`：推理模式（适合复杂问题分析）

前端请求体建议：

```json
{
  "conversationId": "string",
  "mode": "chat | reasoner",
  "message": "用户输入"
}
```

后端响应体建议：

```json
{
  "assistantMessage": "最终回答",
  "reasoning": "思考过程（可选）",
  "mode": "chat | reasoner",
  "usage": {
    "promptTokens": 0,
    "completionTokens": 0,
    "totalTokens": 0
  }
}
```

## 5.2 UI 展示建议
- 默认显示“最终回答”
- “思考过程”区域默认折叠
- 当 `reasoning` 为空时，显示“当前模型未返回思考过程”
- 支持复制代码块、展开/收起长内容

---

## 6. 数据表草案（MVP）

### Conversation
- `id` (uuid)
- `title` (string)
- `createdAt`
- `updatedAt`

### Message
- `id` (uuid)
- `conversationId` (fk)
- `role` (`user` | `assistant` | `system`)
- `content` (text)
- `reasoning` (text, nullable)
- `mode` (`chat` | `reasoner`, nullable)
- `createdAt`

---

## 7. 风险与规避

1. **思考过程字段不稳定**
   - 规避：UI 与后端均做可选字段兼容，不阻断主流程。
2. **模型接口限流/超时**
   - 规避：设置重试机制、超时提示与降级文案。
3. **前后端接口反复改动**
   - 规避：阶段一结束先冻结 V1 接口契约。
4. **历史消息性能问题**
   - 规避：分页加载 + 按需渲染。

---

## 8. 里程碑（建议）

- Week 1：阶段一（前端 UI 完成）
- Week 2：阶段二（后端 + DB + DeepSeek 集成）
- Week 3：阶段三（联调与优化）
- Week 4：阶段四（测试与发布）

---

## 9. 下一步执行建议

建议你现在立刻进入 **阶段一**：
1. 创建前端项目脚手架
2. 完成聊天主界面与模式切换
3. 完成 Markdown + 代码高亮
4. 用 Mock 数据先跑通交互

等你确认后，我可以继续直接给你：
- 阶段一的项目目录结构
- 组件拆分清单
- 每个页面/组件的开发任务单（可直接开工）
