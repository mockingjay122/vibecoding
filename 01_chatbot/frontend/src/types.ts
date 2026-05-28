export type ChatMode = 'chat' | 'reasoner'
export type Role = 'user' | 'assistant'

export interface Message {
  id: string
  role: Role
  content: string
  createdAt: string
  mode: ChatMode
  reasoning?: string
}

export interface Conversation {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: Message[]
}

export interface SendMessageRequest {
  conversationId: string
  mode: ChatMode
  message: string
}

export interface SendMessageResponse {
  assistantMessage: string
  reasoning?: string
  mode: ChatMode
}
