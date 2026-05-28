import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import OpenAI from 'openai'

dotenv.config()

const defaultDbPath = path.resolve('f:/ai_learn/vibecoding/my_project/chatbot/backend/data.json')

function ensureDb(dbPath) {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ conversations: [], messages: [] }, null, 2), 'utf-8')
  }
}

function loadDb(dbPath) {
  ensureDb(dbPath)
  return JSON.parse(fs.readFileSync(dbPath, 'utf-8'))
}

function saveDb(dbPath, db) {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8')
}

function createId() {
  return randomUUID()
}

function buildOpenAIClient() {
  return new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  })
}

function buildRequestBody(mode, history) {
  const reqBody = {
    model: 'deepseek-chat',
    messages: history,
    stream: false,
    extra_body: { thinking: { type: mode === 'reasoner' ? 'enabled' : 'disabled' } },
  }
  if (mode === 'reasoner') reqBody.reasoning_effort = 'high'
  return reqBody
}

export function createApp(options = {}) {
  const app = express()
  const dbPath = options.dbPath || defaultDbPath
  const client = options.client || buildOpenAIClient()

  app.use(cors())
  app.use(express.json())

  app.get('/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.post('/conversations', (req, res) => {
    const db = loadDb(dbPath)
    const title = req.body?.title?.trim() || 'New chat'
    const now = new Date().toISOString()
    const conversation = { id: createId(), title, createdAt: now, updatedAt: now }
    db.conversations.unshift(conversation)
    saveDb(dbPath, db)
    res.status(201).json(conversation)
  })

  app.get('/conversations', (_req, res) => {
    const db = loadDb(dbPath)
    res.json(db.conversations)
  })

  app.get('/conversations/:id/messages', (req, res) => {
    const db = loadDb(dbPath)
    const messages = db.messages
      .filter((m) => m.conversationId === req.params.id)
      .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
    res.json(messages)
  })

  app.post('/conversations/:id/messages', async (req, res) => {
    try {
      const conversationId = req.params.id
      const mode = req.body?.mode === 'reasoner' ? 'reasoner' : 'chat'
      const userInput = String(req.body?.message || '').trim()

      if (!userInput) return res.status(400).json({ error: 'message is required' })

      const db = loadDb(dbPath)
      const conv = db.conversations.find((c) => c.id === conversationId)
      if (!conv) return res.status(404).json({ error: 'conversation not found' })

      const userMsg = {
        id: createId(),
        conversationId,
        role: 'user',
        content: userInput,
        reasoning: null,
        mode,
        createdAt: new Date().toISOString(),
      }
      db.messages.push(userMsg)

      const history = db.messages
        .filter((m) => m.conversationId === conversationId)
        .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
        .map((m) => ({ role: m.role, content: m.content }))

      const completion = await client.chat.completions.create(buildRequestBody(mode, history))
      const choice = completion.choices?.[0] || {}
      const message = choice.message || {}

      const assistantMsg = {
        id: createId(),
        conversationId,
        role: 'assistant',
        content: message.content || '',
        reasoning: message.reasoning_content || null,
        mode,
        createdAt: new Date().toISOString(),
      }

      db.messages.push(assistantMsg)
      conv.updatedAt = new Date().toISOString()
      if (!conv.title || conv.title === 'New chat') conv.title = userInput.slice(0, 26) || 'New chat'
      saveDb(dbPath, db)

      return res.json({
        assistantMessage: assistantMsg.content,
        reasoning: assistantMsg.reasoning,
        mode,
        usage: completion.usage || null,
        userMessage: userMsg,
        assistantStoredMessage: assistantMsg,
      })
    } catch (error) {
      const msg = error?.message || String(error)
      if (msg.toLowerCase().includes('timeout')) {
        return res.status(504).json({ error: 'upstream timeout', detail: msg })
      }
      if (msg.includes('429') || msg.toLowerCase().includes('rate limit')) {
        return res.status(429).json({ error: 'upstream rate limited', detail: msg })
      }
      return res.status(500).json({ error: 'deepseek request failed', detail: msg })
    }
  })

  return app
}

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT || 3001)
  const app = createApp()
  app.listen(port, () => {
    console.log(`Backend running at http://localhost:${port}`)
  })
}
