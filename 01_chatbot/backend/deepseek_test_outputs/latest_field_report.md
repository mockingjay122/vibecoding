# DeepSeek 输入输出字段测试报告（Phase 2 前置）

- 时间：2026-05-26T22:11:45.752343
- 模型：deepseek-chat
- Base URL：https://api.deepseek.com
- 原始结果文件：`deepseek_chat_test_1779804722.json`

## 请求规范（本次实测）
- 使用 `model=deepseek-chat`
- 思考模式开关通过 `extra_body={"thinking": {"type": "enabled/disabled"}}`
- 思考强度通过 `reasoning_effort=high/max`
- 流式输出 `stream=True`；非流式 `stream=False`

## 响应字段对接建议
### 非流式
- 主回答：`choices[0].message.content`
- 思考内容：`choices[0].message.reasoning_content`（可能为空）
- 结束原因：`choices[0].finish_reason`
- Token：`usage`

### 流式
- 主回答增量：`choices[0].delta.content`
- 思考增量：`choices[0].delta.reasoning_content`（可能为空）
- 完成标识：`choices[0].finish_reason`

## 分测试用例统计
### Case 1 - thinking=True, effort=high
- Non-stream latency(ms): 3169.35
- Non-stream reasoning length: 490
- Non-stream content length: 25
- Stream latency(ms): 3279.25
- Stream chunk count: 105
- Stream reasoning length: 257
- Stream content length: 41

### Case 2 - thinking=False, effort=None
- Non-stream latency(ms): 2375.22
- Non-stream reasoning length: 0
- Non-stream content length: 382
- Stream latency(ms): 1843.16
- Stream chunk count: 93
- Stream reasoning length: 0
- Stream content length: 244

### Case 3 - thinking=True, effort=max
- Non-stream latency(ms): 3202.25
- Non-stream reasoning length: 519
- Non-stream content length: 230
- Stream latency(ms): 2551.94
- Stream chunk count: 141
- Stream reasoning length: 369
- Stream content length: 96

## 前端接口映射建议（给 Phase 3 用）
- `assistantMessage` <= content 聚合结果
- `reasoning` <= reasoning_content 聚合结果（无则返回空字符串或 null）
- `mode` <= 前端请求 mode 原样回传