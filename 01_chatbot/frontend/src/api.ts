import type { ChatMode, Conversation, Message, SendMessageResponse } from './types'

const API_BASE = 'http://localhost:3001'

export async function apiCreateConversation(title?: string): Promise<Conversation> {
  const res = await fetch(`${API_BASE}/conversations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  })
  if (!res.ok) throw new Error('创建会话失败')
  const c = await res.json()
  return { ...c, messages: [] }
}

export async function apiGetConversations(): Promise<Conversation[]> {
  const res = await fetch(`${API_BASE}/conversations`)
  if (!res.ok) throw new Error('获取会话列表失败')
  const list = await res.json()
  return list.map((c: Omit<Conversation, 'messages'>) => ({ ...c, messages: [] }))
}

export async function apiGetMessages(conversationId: string): Promise<Message[]> {
  const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages`)
  if (!res.ok) throw new Error('获取消息失败')
  return res.json()
}

export async function apiSendMessage(params: {
  conversationId: string
  mode: ChatMode
  message: string
}): Promise<SendMessageResponse & { usage?: unknown }> {
  const res = await fetch(`${API_BASE}/conversations/${params.conversationId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.detail || data?.error || '发送失败')
  return data
}
