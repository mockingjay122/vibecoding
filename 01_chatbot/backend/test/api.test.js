import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import fs from 'node:fs'
import path from 'node:path'
import { createApp } from '../server.js'

const testDbPath = path.resolve('f:/ai_learn/vibecoding/my_project/chatbot/backend/data.test.json')

function mockClientSuccess() {
  return {
    chat: {
      completions: {
        create: vi.fn(async () => ({
          choices: [
            {
              message: {
                content: 'mock answer',
                reasoning_content: 'mock reasoning',
              },
              finish_reason: 'stop',
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 },
        })),
      },
    },
  }
}

describe('backend api', () => {
  beforeEach(() => {
    fs.writeFileSync(testDbPath, JSON.stringify({ conversations: [], messages: [] }), 'utf-8')
  })

  afterEach(() => {
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath)
  })

  it('creates conversation and sends message successfully', async () => {
    const app = createApp({ dbPath: testDbPath, client: mockClientSuccess() })

    const convRes = await request(app).post('/conversations').send({ title: 'test' })
    expect(convRes.status).toBe(201)

    const convId = convRes.body.id
    const sendRes = await request(app)
      .post(`/conversations/${convId}/messages`)
      .send({ mode: 'reasoner', message: 'hello' })

    expect(sendRes.status).toBe(200)
    expect(sendRes.body.assistantMessage).toBe('mock answer')
    expect(sendRes.body.reasoning).toBe('mock reasoning')
  })

  it('returns 400 when message is empty', async () => {
    const app = createApp({ dbPath: testDbPath, client: mockClientSuccess() })
    const convRes = await request(app).post('/conversations').send({ title: 'test' })
    const convId = convRes.body.id

    const sendRes = await request(app)
      .post(`/conversations/${convId}/messages`)
      .send({ mode: 'chat', message: '' })

    expect(sendRes.status).toBe(400)
  })

  it('returns 429 when upstream rate limit', async () => {
    const client = {
      chat: {
        completions: {
          create: vi.fn(async () => {
            throw new Error('429 rate limit exceeded')
          }),
        },
      },
    }
    const app = createApp({ dbPath: testDbPath, client })
    const convRes = await request(app).post('/conversations').send({ title: 'test' })
    const convId = convRes.body.id

    const sendRes = await request(app)
      .post(`/conversations/${convId}/messages`)
      .send({ mode: 'chat', message: 'hello' })

    expect(sendRes.status).toBe(429)
  })

  it('returns 504 when upstream timeout', async () => {
    const client = {
      chat: {
        completions: {
          create: vi.fn(async () => {
            throw new Error('request timeout')
          }),
        },
      },
    }
    const app = createApp({ dbPath: testDbPath, client })
    const convRes = await request(app).post('/conversations').send({ title: 'test' })
    const convId = convRes.body.id

    const sendRes = await request(app)
      .post(`/conversations/${convId}/messages`)
      .send({ mode: 'chat', message: 'hello' })

    expect(sendRes.status).toBe(504)
  })
})
