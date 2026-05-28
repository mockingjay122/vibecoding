import { useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import { apiCreateConversation, apiGetConversations, apiGetMessages, apiSendMessage } from './api'
import type { ChatMode, Conversation, Message } from './types'

function CodeBlock({ children }: { children: React.ReactNode }) {
  const text = String(children ?? '')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // ignore copy failure silently
    }
  }

  return (
    <div className="relative">
      <button
        onClick={handleCopy}
        className="absolute right-2 top-2 rounded-md bg-black/40 px-2 py-1 text-xs text-white hover:bg-black/60"
        type="button"
      >
        Copy
      </button>
      <pre>{children}</pre>
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`markdown max-w-[820px] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-[#10a37f] text-white shadow-sm'
            : 'border border-gray-200 bg-white text-gray-800 shadow-sm'
        }`}
      >
        <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-wide opacity-70">
          <span>{isUser ? 'You' : 'Assistant'}</span>
          <span>•</span>
          <span>{message.mode}</span>
        </div>

        <ReactMarkdown
          rehypePlugins={[rehypeHighlight]}
          components={{
            pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
          }}
        >
          {message.content}
        </ReactMarkdown>

        {!isUser && (
          <details className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
            <summary className="cursor-pointer text-xs font-medium text-gray-600">
              思考过程
            </summary>
            <div className="mt-2 text-sm text-gray-700">
              {message.reasoning ? (
                <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                  {message.reasoning}
                </ReactMarkdown>
              ) : (
                <p>当前模型未返回思考过程。</p>
              )}
            </div>
          </details>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [mode, setMode] = useState<ChatMode>('chat')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [retryPayload, setRetryPayload] = useState<
    { conversationId: string; mode: ChatMode; message: string } | undefined
  >()

  const listEndRef = useRef<HTMLDivElement | null>(null)

  const currentId = activeId || conversations[0]?.id

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === currentId),
    [conversations, currentId],
  )

  useEffect(() => {
    const init = async () => {
      try {
        const list = await apiGetConversations()
        if (list.length === 0) {
          const created = await apiCreateConversation('New chat')
          setConversations([created])
          setActiveId(created.id)
          return
        }

        const withMessages = await Promise.all(
          list.map(async (c) => ({
            ...c,
            messages: await apiGetMessages(c.id),
          })),
        )
        setConversations(withMessages)
        setActiveId(withMessages[0].id)
      } catch (e) {
        setError(e instanceof Error ? e.message : '初始化失败，请检查后端是否启动')
      }
    }

    void init()
  }, [])

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [activeConversation?.messages.length, loading])

  const createConversation = async () => {
    setError('')
    try {
      const created = await apiCreateConversation('New chat')
      setConversations((prev) => [{ ...created, messages: [] }, ...prev])
      setActiveId(created.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建会话失败')
    }
  }

  const selectConversation = async (id: string) => {
    setActiveId(id)
    const target = conversations.find((c) => c.id === id)
    if (!target || target.messages.length > 0) return

    try {
      const msgs = await apiGetMessages(id)
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, messages: msgs } : c)),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载消息失败')
    }
  }

  const doSend = async (conversationId: string, sendMode: ChatMode, text: string) => {
    const res = await apiSendMessage({ conversationId, mode: sendMode, message: text })
    const assistantMsg: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: res.assistantMessage,
      reasoning: res.reasoning,
      createdAt: new Date().toISOString(),
      mode: res.mode,
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, updatedAt: new Date().toISOString(), messages: [...c.messages, assistantMsg] }
          : c,
      ),
    )
  }

  const handleSend = async (forced?: { conversationId: string; mode: ChatMode; message: string }) => {
    const payload = forced || {
      conversationId: activeConversation?.id || '',
      mode,
      message: input.trim(),
    }

    if (!payload.message || !payload.conversationId || loading) return

    setError('')
    setLoading(true)
    if (!forced) setInput('')

    if (!forced) {
      const optimisticUser: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: payload.message,
        createdAt: new Date().toISOString(),
        mode: payload.mode,
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.id === payload.conversationId
            ? {
                ...c,
                title: c.messages.length === 0 ? payload.message.slice(0, 26) || c.title : c.title,
                updatedAt: new Date().toISOString(),
                messages: [...c.messages, optimisticUser],
              }
            : c,
        ),
      )
    }

    try {
      await doSend(payload.conversationId, payload.mode, payload.message)
      setRetryPayload(undefined)
    } catch (e) {
      setRetryPayload(payload)
      setError(e instanceof Error ? e.message : '发送失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const hasMessages = (activeConversation?.messages.length || 0) > 0

  return (
    <div className="h-screen w-full bg-[#f7f7f8] text-gray-900">
      <div className="mx-auto flex h-full max-w-[1600px] overflow-hidden border-x border-gray-200 bg-white">
        <aside
          className={`hidden h-full flex-col border-r border-gray-200 bg-[#f9f9fb] transition-all duration-200 md:flex ${
            sidebarCollapsed ? 'w-16' : 'w-72'
          }`}
        >
          <div className="flex items-center gap-2 p-3">
            <button
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
              title={sidebarCollapsed ? '展开侧边栏' : '收起侧边栏'}
            >
              {sidebarCollapsed ? '☰' : '⟨'}
            </button>

            {!sidebarCollapsed && (
              <button
                onClick={() => void createConversation()}
                className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                + New chat
              </button>
            )}
          </div>

          <div className="chat-scrollbar flex-1 space-y-1 overflow-auto px-2 pb-3">
            {conversations.map((c, index) => (
              <button
                key={c.id}
                onClick={() => void selectConversation(c.id)}
                className={`w-full rounded-lg transition ${
                  sidebarCollapsed ? 'px-2 py-2 text-center' : 'px-3 py-2 text-left'
                } ${
                  c.id === currentId
                    ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200'
                    : 'text-gray-600 hover:bg-white hover:text-gray-900'
                }`}
                title={c.title}
              >
                {sidebarCollapsed ? (
                  <span className="text-xs font-semibold">#{Math.max(1, index + 1)}</span>
                ) : (
                  <>
                    <div className="truncate text-sm font-medium">{c.title}</div>
                    <div className="mt-1 truncate text-xs text-gray-400">
                      {new Date(c.updatedAt).toLocaleString()}
                    </div>
                  </>
                )}
              </button>
            ))}
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col bg-[#fbfbfc]">
          <header className="flex items-center justify-end border-b border-gray-200 bg-white px-5 py-3">
            <div className="rounded-xl bg-gray-100 p-1">
              <button
                onClick={() => setMode('chat')}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  mode === 'chat'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Chat
              </button>
              <button
                onClick={() => setMode('reasoner')}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  mode === 'reasoner'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Reasoner
              </button>
            </div>
          </header>

          <section className="chat-scrollbar flex-1 overflow-auto px-4 py-6 md:px-8">
            {hasMessages ? (
              <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
                {activeConversation?.messages.map((m) => (
                  <MessageBubble key={m.id} message={m} />
                ))}

                {loading && (
                  <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500 shadow-sm">
                    Assistant 正在思考中...
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <div>{error}</div>
                    {retryPayload && (
                      <button
                        onClick={() => void handleSend(retryPayload)}
                        className="mt-2 rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        重试
                      </button>
                    )}
                  </div>
                )}
                <div ref={listEndRef} />
              </div>
            ) : (
              <div className="flex h-full items-center justify-center">
                <h1 className="text-5xl font-semibold tracking-tight text-gray-300 md:text-6xl">
                  chatbot
                </h1>
              </div>
            )}
          </section>

          <footer className="border-t border-gray-200 bg-white px-4 py-4 md:px-8">
            <div className="mx-auto flex w-full max-w-4xl items-end gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="给 chatbot 发送消息"
                className="min-h-[88px] flex-1 resize-none border-0 bg-transparent px-2 py-1 text-sm text-gray-800 outline-none placeholder:text-gray-400"
              />
              <button
                onClick={() => void handleSend()}
                disabled={loading || !input.trim()}
                className="rounded-xl bg-[#10a37f] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0e8f70] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send'}
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  )
}
