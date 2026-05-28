# API Contract v1 (Phase 1 Mock)

## Send Message

### Request
`POST /conversations/:id/messages`

```json
{
  "conversationId": "string",
  "mode": "chat | reasoner",
  "message": "string"
}
```

### Response

```json
{
  "assistantMessage": "string",
  "reasoning": "string | undefined",
  "mode": "chat | reasoner"
}
```

## Conversation DTO

```json
{
  "id": "string",
  "title": "string",
  "createdAt": "ISO date string",
  "updatedAt": "ISO date string",
  "messages": [
    {
      "id": "string",
      "role": "user | assistant",
      "content": "string",
      "createdAt": "ISO date string",
      "mode": "chat | reasoner",
      "reasoning": "string | undefined"
    }
  ]
}
```
