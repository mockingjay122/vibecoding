# Phase 1：项目初始化与前端 UI 实施（先做 UI）

## 阶段目标
在不依赖真实后端的前提下，完成可演示的前端聊天系统原型，覆盖：
- 聊天主界面
- 历史会话侧边栏
- 模型模式切换（chat/reasoner）
- Markdown + 代码高亮
- 思考过程展示区（可折叠）

---

## 范围（In Scope）
1. 前端项目初始化（React + Vite + TypeScript）
2. UI 页面骨架与组件拆分
3. 本地状态管理与 Mock 数据
4. 聊天交互闭环（仅前端）
5. API 契约草案（供 Phase 2 对接）

## 非范围（Out of Scope）
- 真实数据库
- 真实 DeepSeek 调用
- 后端鉴权与部署

---

## 执行任务清单（可直接打勾）
- [x] 初始化项目与基础依赖（Tailwind、react-markdown、rehype-highlight）
- [x] 创建页面布局：Sidebar / Header / MessageList / Composer
- [x] 实现会话列表 UI（新建会话、切换会话）
- [x] 实现消息气泡 UI（user / assistant 区分）
- [x] 接入 Markdown 渲染与代码高亮
- [x] 增加“思考过程”折叠面板组件
- [x] 实现模式切换控件（chat / reasoner）
- [x] 接入 Mock 消息发送流程（本地延时返回）
- [x] 统一 loading/error 空态样式
- [x] 输出 API 契约草案（请求/响应字段）

---

## 交付物
1. 可运行的前端应用原型
2. 组件结构文档
3. Mock API 与示例数据
4. `API Contract v1` 草案

---

## 验收标准（DoD）
- 可完整演示：新建会话 → 发送消息 → 接收 Mock 回答
- Markdown 与代码块高亮显示正确
- 可切换 chat/reasoner，并在消息中显示当前模式
- 思考过程面板可展开/收起，空值有兼容提示
- 页面在常见桌面分辨率下布局稳定

---

## 风险与应对
- **组件耦合过高**：先定义组件职责与 props 接口
- **后端字段不一致**：在阶段末冻结 `API Contract v1`
- **高亮样式冲突**：统一主题并锁定一套高亮方案

---

## 进入下一阶段条件
满足验收标准后，冻结前端接口契约，进入 Phase 2 后端与数据库开发。
