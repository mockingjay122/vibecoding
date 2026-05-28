# 部署与环境变量清单（Phase 4）

## Backend 环境变量
文件：`backend/.env`

- `DEEPSEEK_API_KEY`：DeepSeek API Key（必填）
- `DEEPSEEK_BASE_URL`：默认 `https://api.deepseek.com`
- `PORT`：后端端口，默认 `3001`

## 启动命令

### 后端
```bash
cd backend
npm install
npm run dev
```

### 前端
```bash
cd frontend
npm install
npm run dev
```

## 生产部署建议
- 使用进程管理器（pm2/systemd）托管后端
- 前端使用静态托管（Nginx/Vercel）
- 通过反向代理把 `/api` 转发到后端服务

## 回滚策略（演练）
1. 保留最近两个稳定版本构建产物。
2. 发布失败时回切到上一个稳定版本。
3. 后端配置变更通过环境变量回滚，不在代码硬编码。
4. 回滚后执行健康检查 `/health` 及一条消息发送冒烟测试。
