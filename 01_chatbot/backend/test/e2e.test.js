import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import fs from 'node:fs'
import path from 'node:path'
import { createApp } from '../server.js'

const testDbPath = path.resolve('f:/ai_learn/vibecoding/my_project/chatbot/backend/data.e2e.test.json')

const client = {
  chat: {
    completions: {
      create: vi.fn(async () => ({
        choices: [
          {
            message: {
              content: 'E2E mock answer',
              reasoning_content: 'E2E reasoning',
            },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 8, completion_tokens: 16, total_tokens: 24 },
      })),
    },
  },
}

describe('e2e main flow', () => {
  beforeEach(() => {
    fs.writeFileSync(testDbPath, JSON.stringify({ conversations: [], messages: [] }), 'utf-8')
  })

  afterEach(() => {
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath)
  })

  it('new conversation -> send question -> answer -> refresh still exists', async () => {
    const app = createApp({ dbPath: testDbPath, client })

    const createRes = await request(app).post('/conversations').send({ title: 'E2E Chat' })
    expect(createRes.status).toBe(201)
    const conversationId = createRes.body.id

    const sendRes = await request(app)
      .post(`/conversations/${conversationId}/messages`)
      .send({ mode: 'reasoner', message: 'What is 1+1?' })

    expect(sendRes.status).toBe(200)
    expect(sendRes.body.assistantMessage).toBe('E2E mock answer')

    const messagesRes = await request(app).get(`/conversations/${conversationId}/messages`)
    expect(messagesRes.status).toBe(200)
    expect(messagesRes.body.length).toBe(2)

    const listRes = await request(app).get('/conversations')
    expect(listRes.status).toBe(200)
    expect(listRes.body.some((c) => c.id === conversationId)).toBe(true)
  })
})
