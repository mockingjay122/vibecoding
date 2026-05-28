# Phase 2：后端与数据库开发（DeepSeek 双接口）

## 阶段目标
实现可持久化的会话系统与消息系统，打通 DeepSeek 对话/推理双模式调用，提供前端可直接对接的 API。

---

## 范围（In Scope）
1. 后端服务初始化（NestJS/Express + TypeScript）
2. 数据库建模与迁移（Prisma）
3. 会话/消息 CRUD API
4. DeepSeek Chat + Reasoner 双接口集成
5. 思考过程字段兼容保存与返回

## 非范围（Out of Scope）
- 大规模性能压测
- 多用户权限体系（MVP 可匿名）

---

## 执行任务清单（可直接打勾）
- [ ] 初始化后端项目与基础中间件
- [ ] 配置 Prisma 与数据库连接
- [ ] 建立数据模型：Conversation / Message（可选 ModelLog）
- [ ] 执行 migration 并准备 seed（可选）
- [ ] 实现接口：
  - [ ] `POST /conversations`
  - [ ] `GET /conversations`
  - [ ] `GET /conversations/:id/messages`
  - [ ] `POST /conversations/:id/messages`
- [ ] 封装 `LLMService`（按 mode 路由到 chat/reasoner）
- [ ] 接入 DeepSeek SDK/HTTP 调用
- [ ] 兼容 reasoning 字段（可为空）
- [ ] 增加异常处理（超时、限流、上游错误）
- [ ] 配置 `.env`（`DEEPSEEK_API_KEY` 等）并校验

---

## 建议接口契约
请求体：

```json
{
  "conversationId": "string",
  "mode": "chat | reasoner",
  "message": "用户输入"
}
```

响应体：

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

---

## 交付物
1. 可运行后端 API 服务
2. 数据库 schema 与 migration
3. DeepSeek 双模式调用能力
4. Postman/Apifox 接口集合（可选）

---

## 验收标准（DoD）
- 会话与消息可写入数据库并稳定读取
- 服务重启后历史记录仍存在
- mode=chat 与 mode=reasoner 路由正确
- reasoning 字段可选返回且不影响主流程
- API 错误返回结构统一、可读

---

## 风险与应对
- **上游模型波动**：重试 + 超时 + 降级提示
- **字段兼容问题**：DTO + schema 校验严格约束
- **密钥泄露风险**：仅后端持有 Key，前端禁直连

---

## 进入下一阶段条件
后端 API 与数据库稳定运行，并通过基础接口测试后，进入 Phase 3 联调。
