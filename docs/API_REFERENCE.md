# WhisperWeb API Reference

Complete HTTP API documentation with request/response schemas, authentication, and error handling.

---

## Base URL

```
Development: http://localhost:3000/api
Production:  https://your-domain.com/api
```

---

## Authentication

All API endpoints require authentication via Supabase session cookies, except where noted.

### Session Management
Sessions are managed automatically via Supabase SSR package. The middleware validates sessions on each request.

---

## API Endpoints

### 1. TOTP (Two-Factor Authentication)

#### 1.1 Generate TOTP Secret

Generate a new TOTP secret and QR code for 2FA setup.

```http
POST /api/totp/generate
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com"
}
```

**Validation:**
- `userId`: Valid UUID v1-v5 format
- `email`: Valid email format

**Success Response (200):**
```json
{
  "qrCode": "data:image/png;base64,iVBORw0KGgo...",
  "secret": "JBSWY3DPEHPK3PXP"
}
```

**Error Responses:**

| Status | Body | Cause |
|--------|------|-------|
| 400 | `{"error": "Invalid request"}` | Missing or invalid userId/email |
| 500 | `{"error": "Failed to save TOTP secret"}` | Database error |
| 500 | `{"error": "Failed to generate TOTP"}` | Server error |

---

#### 1.2 Verify TOTP Code

Verify a 6-digit TOTP code and optionally enable 2FA.

```http
POST /api/totp/verify
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "code": "123456",
  "enableTOTP": true
}
```

**Validation:**
- `userId`: Valid UUID format
- `code`: Exactly 6 digits

**Success Response (200):**
```json
{
  "valid": true
}
```

**Error Responses:**

| Status | Body | Cause |
|--------|------|-------|
| 400 | `{"error": "Invalid request"}` | Missing or invalid parameters |
| 400 | `{"error": "TOTP not configured for this user"}` | No TOTP secret found |
| 500 | `{"error": "Failed to verify TOTP"}` | Server error |

---

### 2. LiveKit (Video/Voice Calls)

#### 2.1 Generate Room Token

Generate a JWT token for LiveKit room access.

```http
POST /api/livekit/token
Content-Type: application/json
```

**Request Body:**
```json
{
  "roomName": "call-550e8400-e29b-41d4-a716-446655440000",
  "participantName": "John Doe"
}
```

**Validation:**
- `roomName`: Non-empty string
- `participantName`: Non-empty string

**Success Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Token Grants:**
```json
{
  "room": "call-uuid",
  "roomJoin": true,
  "canPublish": true,
  "canSubscribe": true,
  "canPublishData": true
}
```

**Error Responses:**

| Status | Body | Cause |
|--------|------|-------|
| 400 | `{"error": "Invalid request"}` | Missing roomName or participantName |
| 500 | `{"error": "LiveKit not configured"}` | Missing API credentials |
| 500 | `{"error": "Failed to generate token"}` | Token generation error |

---

### 3. Link Preview

#### 3.1 Fetch URL Metadata

Fetch Open Graph metadata for a URL with caching.

```http
POST /api/link-preview
Content-Type: application/json
```

**Request Body:**
```json
{
  "url": "https://github.com/example/repository"
}
```

**Allowed Domains:**
- youtube.com, youtu.be
- github.com, github.io
- twitter.com, x.com
- linkedin.com
- medium.com
- dev.to
- stackoverflow.com
- npm.com, npmjs.com

**Success Response (200):**
```json
{
  "url": "https://github.com/example/repository",
  "title": "Example Repository",
  "description": "A sample GitHub repository",
  "image": "https://opengraph.githubassets.com/...",
  "domain": "github.com",
  "cached": false
}
```

**Cached Response:**
```json
{
  "url": "https://github.com/example/repository",
  "title": "Example Repository",
  "description": "A sample GitHub repository",
  "image": "https://opengraph.githubassets.com/...",
  "domain": "github.com",
  "cached": true
}
```

**Stale Fallback Response:**
```json
{
  "url": "https://github.com/example/repository",
  "title": "Example Repository",
  "description": "...",
  "image": "...",
  "domain": "github.com",
  "cached": true,
  "stale": true
}
```

**Error Responses:**

| Status | Body | Cause |
|--------|------|-------|
| 400 | `{"error": "Invalid URL"}` | Missing or non-string URL |
| 400 | `{"error": "Invalid URL format"}` | Malformed URL |
| 400 | `{"error": "Not an HTML page"}` | Non-HTML content |
| 403 | `{"error": "Domain not allowed"}` | Domain not whitelisted |
| 500 | `{"error": "Failed to fetch preview"}` | Fetch timeout or error |

**Implementation Notes:**
- 5-second fetch timeout
- 24-hour cache duration
- User-Agent spoofing for compatibility
- Stale cache fallback on fetch failure

---

### 4. Message Search

#### 4.1 Search Messages

Search messages with advanced filters and pagination.

```http
POST /api/messages/search
Content-Type: application/json
```

**Request Body:**
```json
{
  "query": "hello world",
  "chatId": "550e8400-e29b-41d4-a716-446655440000",
  "messageType": "text",
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-12-31T23:59:59Z",
  "senderId": "660e8400-e29b-41d4-a716-446655440000",
  "page": 1,
  "pageSize": 30
}
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| query | string | ✅ | Search term |
| chatId | UUID | ❌ | Filter by chat |
| messageType | string | ❌ | Filter by type (text, image, video, etc.) |
| startDate | ISO date | ❌ | Filter from date |
| endDate | ISO date | ❌ | Filter to date |
| senderId | UUID | ❌ | Filter by sender |
| page | number | ❌ | Page number (default: 1) |
| pageSize | number | ❌ | Results per page (1-100, default: 30) |

**Success Response (200):**
```json
{
  "results": [
    {
      "id": "msg-uuid",
      "content": "Hello world!",
      "type": "text",
      "created_at": "2024-06-15T10:30:00Z",
      "chat_id": "chat-uuid",
      "sender_id": "user-uuid",
      "sender": {
        "id": "user-uuid",
        "full_name": "John Doe",
        "avatar_url": "https://..."
      },
      "chat": {
        "id": "chat-uuid",
        "name": "Group Chat",
        "type": "group"
      }
    }
  ],
  "total": 150,
  "page": 1,
  "pageSize": 30,
  "hasMore": true
}
```

**Error Responses:**

| Status | Body | Cause |
|--------|------|-------|
| 400 | `{"error": "Query is required"}` | Missing query |
| 400 | `{"error": "Invalid chatId"}` | Malformed UUID |
| 400 | `{"error": "Invalid senderId"}` | Malformed UUID |
| 400 | `{"error": "Invalid date range"}` | Unparseable dates |
| 400 | `{"error": "Invalid page"}` | Page < 1 |
| 400 | `{"error": "Invalid pageSize"}` | pageSize < 1 or > 100 |
| 401 | `{"error": "Unauthorized"}` | Not authenticated |
| 403 | `{"error": "Forbidden"}` | User not member of requested chat |
| 500 | `{"error": "Search failed"}` | Database error |

---

### 5. Backup

#### 5.1 Create Backup

Download a complete backup of user data.

```http
POST /api/backup
Content-Type: application/json
```

**Request Body:**
```json
{
  "type": "full"
}
```

**Parameters:**

| Parameter | Type | Required | Values |
|-----------|------|----------|--------|
| type | string | ❌ | "full" (default), "incremental" |

**Success Response (200):**
```
Content-Type: application/json
Content-Disposition: attachment; filename="whisperweb_backup_2024-06-15.json"
```

**Response Body (JSON file):**
```json
{
  "messages": [...],
  "message_count": 1500,
  "chats": [...],
  "chat_count": 25,
  "reactions": [...],
  "starred": [...],
  "backup_type": "full",
  "backup_date": "2024-06-15T10:30:00.000Z",
  "user_id": "user-uuid"
}
```

**Error Responses:**

| Status | Body | Cause |
|--------|------|-------|
| 401 | `{"error": "Unauthorized"}` | Not authenticated |
| 500 | `{"error": "Backup creation failed"}` | Database error |

---

### 6. Maintenance

#### 6.1 Cleanup Task

Run scheduled maintenance tasks. **Cron-protected endpoint.**

```http
POST /api/maintenance/cleanup
Content-Type: application/json
X-Cron-Secret: your-secret-key
```

**Required Headers:**
```
X-Cron-Secret: <CRON_SECRET environment variable>
```

**Success Response (200):**
```json
{
  "deletedPreviews": 150,
  "deletedDrafts": 45,
  "resentMessages": 3,
  "errors": []
}
```

**Tasks Performed:**
1. Delete link previews older than 7 days
2. Delete message drafts older than 30 days
3. Retry failed scheduled messages from last 7 days

**Error Responses:**

| Status | Body | Cause |
|--------|------|-------|
| 401 | `{"error": "Unauthorized"}` | Missing or invalid cron secret |
| 500 | `{"error": "Maintenance failed"}` | Task execution error |

---

## Error Handling

### Standard Error Response Format
```json
{
  "error": "Error message description"
}
```

### HTTP Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful request |
| 400 | Bad Request | Invalid input/validation error |
| 401 | Unauthorized | Missing/invalid authentication |
| 403 | Forbidden | Authenticated but not authorized |
| 404 | Not Found | Resource doesn't exist |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server-side error |

---

## Rate Limiting

All API endpoints are rate-limited:

- **Limit:** 100 requests per IP per minute
- **Window:** 60 seconds (sliding)

**Rate Limit Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1718451234
```

**When exceeded:**
```http
HTTP/1.1 429 Too Many Requests
Retry-After: 45
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1718451234
```

---

## Supabase Direct Operations

Many operations use Supabase client directly rather than API routes:

### Messages
```typescript
// Send message
await supabase.from('messages').insert({...})

// Edit message
await supabase.from('messages').update({content}).eq('id', messageId)

// Delete message
await supabase.from('messages').update({is_deleted: true}).eq('id', messageId)
```

### Chat Operations
```typescript
// Create chat
await supabase.from('chats').insert({...})

// Add member
await supabase.from('chat_members').insert({...})

// Pin chat
await supabase.from('pinned_chats').insert({...})
```

### Real-time Subscriptions
```typescript
// Subscribe to messages
supabase.channel('messages:chatId')
  .on('postgres_changes', {...})
  .subscribe()
```

---

## WebSocket Events

### Message Events
| Event | Payload | Description |
|-------|---------|-------------|
| INSERT | `{new: Message}` | New message |
| UPDATE | `{new: Message, old: Message}` | Message edited |
| DELETE | `{old: Message}` | Message deleted |

### Typing Events
| Event | Payload | Description |
|-------|---------|-------------|
| INSERT | `{new: TypingIndicator}` | User started typing |
| DELETE | `{old: TypingIndicator}` | User stopped typing |

### Call Events
| Event | Payload | Description |
|-------|---------|-------------|
| INSERT | `{new: Call}` | Incoming call |
| UPDATE | `{new: Call, old: Call}` | Call status changed |

---

*Last Updated: January 29, 2026*
