import type { Conversation, SendMessageRequest, SendMessageResponse } from './types'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const mockKnowledge = [
  '你可以先用 React + Vite + TypeScript 搭好前端骨架。',
  '建议把模式切换和对话输入区域独立成组件，便于后续联调。',
  '如果是复杂问题，优先走 reasoner 模式，普通问答走 chat 模式。',
]

const fakeCode = `\n\n\`\`\`ts\nfunction hello(name: string) {\n  return \`Hello, ${'${name}'}!\`\n}\n\`\`\``

export async function mockSendMessage(
  req: SendMessageRequest,
  history: Conversation,
): Promise<SendMessageResponse> {
  await wait(700)

  if (req.message.toLowerCase().includes('error')) {
    throw new Error('模拟异常：请稍后重试')
  }

  const pick = mockKnowledge[Math.floor(Math.random() * mockKnowledge.length)]
  const assistantMessage = `收到你的问题：**${req.message}**。\n\n${pick}${fakeCode}`

  const reasoning =
    req.mode === 'reasoner'
      ? `1. 读取当前会话消息数量：${history.messages.length}。\n2. 识别用户意图并生成结构化回复。\n3. 附加可执行代码片段。`
      : undefined

  return {
    assistantMessage,
    reasoning,
    mode: req.mode,
  }
}
