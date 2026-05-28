import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from '../App'

vi.mock('../api', () => ({
  apiGetConversations: vi.fn(async () => [
    {
      id: 'c1',
      title: 'New chat',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
    },
  ]),
  apiGetMessages: vi.fn(async () => []),
  apiCreateConversation: vi.fn(async () => ({
    id: 'c2',
    title: 'New chat',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [],
  })),
  apiSendMessage: vi.fn(async () => ({
    assistantMessage: '这是答案',
    reasoning: '这是思考过程',
    mode: 'reasoner',
  })),
}))

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders title when no messages', async () => {
    render(<App />)
    expect(await screen.findByText('chatbot')).toBeInTheDocument()
  })

  it('toggles mode and sends message', async () => {
    render(<App />)

    const reasonerBtn = await screen.findByRole('button', { name: 'Reasoner' })
    fireEvent.click(reasonerBtn)

    const textarea = screen.getByPlaceholderText('给 chatbot 发送消息')
    fireEvent.change(textarea, { target: { value: '你好' } })

    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => {
      expect(screen.getByText('这是答案')).toBeInTheDocument()
    })

    expect(screen.getByText('思考过程')).toBeInTheDocument()
  })
})
