# WhisperWeb - Complete Technical Documentation

<div align="center">

![WhisperWeb](https://img.shields.io/badge/💬-WhisperWeb-25D366?style=for-the-badge)
![Version](https://img.shields.io/badge/version-1.0.0-blue?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)

**Production-Ready Real-Time Messaging Platform**

*Enterprise-grade WhatsApp Web Clone with Modern 2025 Technologies*

</div>

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Database Design](#4-database-design)
5. [API Reference](#5-api-reference)
6. [Real-Time Communication](#6-real-time-communication)
7. [Authentication & Security](#7-authentication--security)
8. [Component Architecture](#8-component-architecture)
9. [State Management](#9-state-management)
10. [Deployment Guide](#10-deployment-guide)

---

## 1. Executive Summary

### 1.1 Project Overview

WhisperWeb is a production-ready, real-time messaging application built as a comprehensive WhatsApp Web clone. It demonstrates enterprise-level architecture patterns, real-time data synchronization, video/voice calling, and secure authentication mechanisms.

### 1.2 Key Capabilities

| Category | Features |
|----------|----------|
| **Messaging** | Text, images, videos, documents, voice messages, GIFs |
| **Communication** | 1-on-1 calls, group calls (up to 8), screen sharing |
| **Security** | Mandatory 2FA (TOTP), session management, RLS policies |
| **Real-Time** | Live message delivery, typing indicators, presence |
| **Organization** | Chat categories, pinned/archived chats, starred messages |

### 1.3 Architecture Principles

- **Serverless-First**: Leveraging Supabase for backend infrastructure
- **Real-Time Native**: Built around WebSocket-based live updates
- **Type-Safe**: Full TypeScript coverage across frontend and API
- **Component-Based**: Modular React components with shadcn/ui
- **Security-First**: Row-Level Security, CSP headers, rate limiting

---

## 2. System Architecture

### 2.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                     Next.js 14 Application                          │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │    │
│  │  │   Pages/     │  │  Components  │  │      State Management    │  │    │
│  │  │   Routes     │  │  (React)     │  │       (Zustand)          │  │    │
│  │  └──────────────┘  └──────────────┘  └──────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
┌──────────────────────┐  ┌─────────────────┐  ┌─────────────────────┐
│   Next.js API        │  │   Supabase      │  │    LiveKit          │
│   Routes             │  │   Realtime      │  │    WebRTC           │
│   (/api/*)           │  │   (WebSocket)   │  │    (wss://)         │
└──────────────────────┘  └─────────────────┘  └─────────────────────┘
          │                       │                      │
          ▼                       ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           BACKEND SERVICES                                   │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                         Supabase Platform                           │    │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐   │    │
│  │  │PostgreSQL  │  │   Auth     │  │  Storage   │  │  Realtime  │   │    │
│  │  │ Database   │  │  (GoTrue)  │  │  (S3-like) │  │  (Phoenix) │   │    │
│  │  └────────────┘  └────────────┘  └────────────┘  └────────────┘   │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                       LiveKit Cloud                                  │    │
│  │           WebRTC SFU for Video/Voice Calls                          │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Request Flow Architecture

```
┌────────────┐     ┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Client   │────▶│  Middleware │────▶│  API Route   │────▶│  Supabase   │
│  (Browser) │     │  (Rate Limit│     │  (Next.js)   │     │  (Database) │
└────────────┘     │   + Auth)   │     └──────────────┘     └─────────────┘
                   └─────────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │  Security Headers   │
              │  - CSP              │
              │  - HSTS             │
              │  - X-Frame-Options  │
              └─────────────────────┘
```

### 2.3 Real-Time Data Flow

```
┌─────────────┐                              ┌─────────────┐
│   User A    │                              │   User B    │
│  (Sender)   │                              │ (Receiver)  │
└──────┬──────┘                              └──────┬──────┘
       │                                            │
       │ 1. Send Message                            │
       ▼                                            │
┌─────────────┐                                     │
│  Supabase   │                                     │
│   Insert    │                                     │
└──────┬──────┘                                     │
       │                                            │
       │ 2. Trigger Realtime                        │
       ▼                                            │
┌─────────────────────────────────────────────────┐│
│              Supabase Realtime                  ││
│         (PostgreSQL NOTIFY/LISTEN)              ││
└──────────────────────┬──────────────────────────┘│
                       │                            │
                       │ 3. Broadcast via WebSocket │
                       ▼                            ▼
              ┌─────────────────────────────────────┐
              │     WebSocket Channel Subscription  │
              │     (messages:chat_id=xxx)          │
              └─────────────────────────────────────┘
```

---

## 3. Technology Stack

### 3.1 Frontend Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 14.2.18 | React framework with App Router |
| **React** | 18.3.1 | UI component library |
| **TypeScript** | 5.6.3 | Static type checking |
| **Tailwind CSS** | 3.4.14 | Utility-first CSS framework |
| **Framer Motion** | 11.11.17 | Animation library |
| **Zustand** | 5.0.1 | Lightweight state management |

### 3.2 UI Component Libraries

| Library | Purpose |
|---------|---------|
| **shadcn/ui** | Accessible, customizable components |
| **Radix UI** | Unstyled, accessible primitives |
| **Lucide React** | Icon library |
| **emoji-picker-react** | Emoji selection |

### 3.3 Backend & Infrastructure

| Service | Purpose |
|---------|---------|
| **Supabase** | PostgreSQL, Auth, Storage, Realtime |
| **LiveKit** | WebRTC video/voice infrastructure |
| **Giphy API** | GIF search and integration |

### 3.4 Security Libraries

| Library | Purpose |
|---------|---------|
| **otplib** | TOTP 2FA generation/verification |
| **qrcode** | QR code generation for 2FA setup |
| **zod** | Runtime schema validation |

### 3.5 Package Dependencies

```json
{
  "dependencies": {
    "@giphy/js-fetch-api": "^5.4.0",
    "@giphy/react-components": "^9.4.1",
    "@livekit/components-react": "^2.6.0",
    "@livekit/components-styles": "^1.1.3",
    "@supabase/ssr": "^0.5.2",
    "@supabase/supabase-js": "^2.46.1",
    "class-variance-authority": "^0.7.0",
    "date-fns": "^4.1.0",
    "emoji-picker-react": "^4.12.0",
    "framer-motion": "^11.11.17",
    "livekit-client": "^2.5.7",
    "livekit-server-sdk": "^2.7.1",
    "next": "14.2.18",
    "next-themes": "^0.4.3",
    "otplib": "^12.0.1",
    "qrcode": "^1.5.4",
    "react": "^18.3.1",
    "react-hot-toast": "^2.4.1",
    "tailwind-merge": "^2.5.4",
    "zustand": "^5.0.1"
  }
}
```

---

## 4. Database Design

### 4.1 Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│    profiles     │       │     chats       │       │    messages     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK, FK)     │       │ id (PK)         │       │ id (PK)         │
│ email           │       │ type            │       │ chat_id (FK)    │
│ full_name       │       │ name            │       │ sender_id (FK)  │
│ avatar_url      │       │ description     │       │ content         │
│ is_online       │       │ avatar_url      │       │ type            │
│ totp_secret     │       │ disappearing_   │       │ media_url       │
│ totp_enabled    │       │   messages      │       │ reply_to_id     │
└────────┬────────┘       └────────┬────────┘       │ is_forwarded    │
         │                         │                │ is_deleted      │
         │                         │                │ expires_at      │
         │                         │                └────────┬────────┘
         │                         │                         │
         ▼                         ▼                         ▼
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  chat_members   │       │ message_reads   │       │message_reactions│
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ id (PK)         │
│ chat_id (FK)    │       │ message_id (FK) │       │ message_id (FK) │
│ user_id (FK)    │       │ user_id (FK)    │       │ user_id (FK)    │
│ role            │       │ read_at         │       │ emoji           │
│ is_muted        │       └─────────────────┘       └─────────────────┘
└─────────────────┘

┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     calls       │       │call_participants│       │ pinned_chats    │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │       │ id (PK)         │       │ id (PK)         │
│ chat_id (FK)    │       │ call_id (FK)    │       │ chat_id (FK)    │
│ initiator_id    │       │ user_id (FK)    │       │ user_id (FK)    │
│ type            │       │ status          │       │ pin_order       │
│ status          │       │ joined_at       │       └─────────────────┘
│ room_name       │       │ left_at         │
│ duration        │       └─────────────────┘
└─────────────────┘
```

### 4.2 Core Tables Schema

#### 4.2.1 Profiles Table
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  username TEXT UNIQUE,
  avatar_url TEXT,
  status_message TEXT DEFAULT 'Hey there! I am using WhisperWeb',
  phone TEXT,
  is_online BOOLEAN DEFAULT false,
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  totp_secret TEXT,
  totp_enabled BOOLEAN DEFAULT false,
  totp_verified BOOLEAN DEFAULT false,
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  notification_enabled BOOLEAN DEFAULT true,
  read_receipts_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### 4.2.2 Messages Table
```sql
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT,
  type TEXT NOT NULL DEFAULT 'text' 
    CHECK (type IN ('text', 'image', 'video', 'audio', 'document', 'gif', 'voice', 'system')),
  media_url TEXT,
  media_type TEXT,
  media_name TEXT,
  media_size INTEGER,
  media_duration INTEGER,
  reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  forwarded_from_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  is_forwarded BOOLEAN DEFAULT false,
  is_edited BOOLEAN DEFAULT false,
  is_deleted BOOLEAN DEFAULT false,
  deleted_for_everyone BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_encrypted BOOLEAN DEFAULT true
);

-- Performance Indexes
CREATE INDEX idx_messages_chat_id ON messages(chat_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
```

### 4.3 Complete Table Reference

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `profiles` | User accounts and settings | id, email, totp_enabled |
| `chats` | Chat rooms (direct + group) | id, type, name |
| `chat_members` | Chat membership | chat_id, user_id, role |
| `messages` | All messages | id, chat_id, content, type |
| `message_reactions` | Emoji reactions | message_id, user_id, emoji |
| `message_reads` | Read receipts | message_id, user_id, read_at |
| `starred_messages` | Starred messages | message_id, user_id |
| `pinned_chats` | Pinned conversations (max 3) | chat_id, user_id |
| `archived_chats` | Archived conversations | chat_id, user_id |
| `typing_indicators` | Real-time typing status | chat_id, user_id |
| `calls` | Call history | chat_id, type, status |
| `call_participants` | Call participant tracking | call_id, user_id, status |
| `message_drafts` | Unsent message drafts | chat_id, user_id, content |
| `link_previews` | Cached URL metadata | message_id, url, title |
| `scheduled_messages` | Delayed message delivery | chat_id, scheduled_for |
| `status_updates` | 24-hour stories | user_id, media_url, expires_at |
| `message_polls` | Poll metadata | message_id, question |
| `poll_options` | Poll choices | poll_id, option_text |
| `poll_votes` | Poll vote tracking | poll_id, option_id, user_id |
| `chat_categories` | Custom chat folders | user_id, name, color |
| `blocked_users` | Block list | blocker_id, blocked_id |
| `backup_records` | Backup history | user_id, backup_file_url |

### 4.4 Row-Level Security (RLS) Policies

All tables implement RLS for data isolation:

```sql
-- Users can only view chats they belong to
CREATE POLICY "Users can view chats they are members of" ON chats
  FOR SELECT USING (
    id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

-- Users can only send messages to their chats
CREATE POLICY "Users can insert messages in their chats" ON messages
  FOR INSERT WITH CHECK (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

-- Users can only edit their own messages
CREATE POLICY "Users can update own messages" ON messages
  FOR UPDATE USING (sender_id = auth.uid());
```

### 4.5 Database Triggers

```sql
-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Set message expiry for disappearing messages
CREATE OR REPLACE FUNCTION set_message_expiry()
RETURNS TRIGGER AS $$
DECLARE
  chat_disappearing TEXT;
BEGIN
  SELECT disappearing_messages INTO chat_disappearing FROM chats WHERE id = NEW.chat_id;
  
  IF chat_disappearing = '24h' THEN
    NEW.expires_at = NOW() + INTERVAL '24 hours';
  ELSIF chat_disappearing = '7d' THEN
    NEW.expires_at = NOW() + INTERVAL '7 days';
  ELSIF chat_disappearing = '90d' THEN
    NEW.expires_at = NOW() + INTERVAL '90 days';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

## 5. API Reference

### 5.1 API Architecture Overview

```
/api
├── /totp
│   ├── /generate    POST  - Generate 2FA secret + QR code
│   └── /verify      POST  - Verify TOTP code
├── /livekit
│   └── /token       POST  - Generate LiveKit room token
├── /link-preview    POST  - Fetch URL metadata
├── /messages
│   └── /search      POST  - Search messages with filters
├── /backup          POST  - Create data backup
└── /maintenance
    └── /cleanup     POST  - Scheduled maintenance tasks
```

### 5.2 Authentication APIs

#### POST `/api/totp/generate`
Generates a new TOTP secret and QR code for 2FA setup.

**Request:**
```json
{
  "userId": "uuid-string",
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "qrCode": "data:image/png;base64,...",
  "secret": "JBSWY3DPEHPK3PXP"
}
```

**Implementation Details:**
- Uses `otplib` for TOTP generation
- Generates QR code compatible with Google Authenticator
- Stores secret in `profiles.totp_secret`

#### POST `/api/totp/verify`
Verifies a 6-digit TOTP code.

**Request:**
```json
{
  "userId": "uuid-string",
  "code": "123456",
  "enableTOTP": true
}
```

**Response:**
```json
{
  "valid": true
}
```

### 5.3 Communication APIs

#### POST `/api/livekit/token`
Generates a JWT token for LiveKit room access.

**Request:**
```json
{
  "roomName": "call-uuid",
  "participantName": "John Doe"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Token Permissions:**
- `roomJoin`: true
- `canPublish`: true
- `canSubscribe`: true
- `canPublishData`: true

### 5.4 Feature APIs

#### POST `/api/link-preview`
Fetches Open Graph metadata for URLs.

**Request:**
```json
{
  "url": "https://github.com/example/repo"
}
```

**Response:**
```json
{
  "url": "https://github.com/example/repo",
  "title": "Example Repository",
  "description": "A sample repository",
  "image": "https://opengraph.github.com/...",
  "domain": "github.com",
  "cached": false
}
```

**Security Features:**
- Domain whitelist enforcement
- 5-second fetch timeout
- 24-hour cache with stale fallback

#### POST `/api/messages/search`
Advanced message search with filters.

**Request:**
```json
{
  "query": "hello",
  "chatId": "uuid (optional)",
  "messageType": "text (optional)",
  "startDate": "2024-01-01 (optional)",
  "endDate": "2024-12-31 (optional)",
  "senderId": "uuid (optional)",
  "page": 1,
  "pageSize": 30
}
```

**Response:**
```json
{
  "results": [...],
  "total": 150,
  "page": 1,
  "pageSize": 30,
  "hasMore": true
}
```

#### POST `/api/backup`
Creates a complete data backup.

**Request:**
```json
{
  "type": "full"
}
```

**Response:** JSON file download containing:
- All messages
- Chat metadata
- Reactions
- Starred messages

### 5.5 Maintenance APIs

#### POST `/api/maintenance/cleanup`
Scheduled maintenance tasks (cron-protected).

**Headers Required:**
```
x-cron-secret: <CRON_SECRET>
```

**Operations:**
- Delete stale link previews (>7 days)
- Delete old drafts (>30 days)
- Retry failed scheduled messages

---

## 6. Real-Time Communication

### 6.1 Supabase Realtime Architecture

WhisperWeb uses Supabase Realtime for live data synchronization:

```typescript
// Realtime Configuration
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reads;
ALTER PUBLICATION supabase_realtime ADD TABLE typing_indicators;
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE calls;
ALTER PUBLICATION supabase_realtime ADD TABLE call_participants;
```

### 6.2 WebSocket Channel Subscriptions

#### Message Channel
```typescript
const channel = supabase
  .channel(`messages:${chatId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'messages',
    filter: `chat_id=eq.${chatId}`
  }, (payload) => {
    if (payload.eventType === 'INSERT') {
      // Add new message to UI
    } else if (payload.eventType === 'UPDATE') {
      // Update existing message
    } else if (payload.eventType === 'DELETE') {
      // Remove message from UI
    }
  })
  .subscribe();
```

#### Typing Indicators
```typescript
const typingChannel = supabase
  .channel(`typing:${chatId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'typing_indicators',
    filter: `chat_id=eq.${chatId}`
  }, (payload) => {
    // Update typing indicator UI
  })
  .subscribe();
```

#### Call Status
```typescript
const callChannel = supabase
  .channel(`calls:${callId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'calls',
    filter: `id=eq.${callId}`
  }, (payload) => {
    // Handle call state changes
    if (payload.new.status === 'ended') {
      // Clean up call UI
    }
  })
  .subscribe();
```

### 6.3 LiveKit WebRTC Integration

#### Call Flow Sequence
```
┌─────────┐          ┌─────────┐          ┌─────────┐
│ Caller  │          │ Server  │          │ Callee  │
└────┬────┘          └────┬────┘          └────┬────┘
     │                    │                    │
     │ 1. Initiate Call   │                    │
     │───────────────────▶│                    │
     │                    │                    │
     │                    │ 2. Create DB Record│
     │                    │◀──────────────────▶│
     │                    │                    │
     │                    │ 3. Realtime Push   │
     │                    │───────────────────▶│
     │                    │                    │
     │ 4. Get Token       │                    │
     │───────────────────▶│                    │
     │                    │                    │
     │ 5. JWT Token       │                    │
     │◀───────────────────│                    │
     │                    │                    │
     │                    │   6. Accept Call   │
     │                    │◀───────────────────│
     │                    │                    │
     │                    │   7. Get Token     │
     │                    │◀───────────────────│
     │                    │                    │
     │ 8. Connect to Room │                    │
     │═══════════════════════════════════════▶│
     │       (WebRTC P2P via LiveKit SFU)     │
     │                    │                    │
```

#### Token Generation
```typescript
import { AccessToken } from 'livekit-server-sdk';

const at = new AccessToken(apiKey, apiSecret, {
  identity: participantName,
  name: participantName,
});

at.addGrant({
  room: roomName,
  roomJoin: true,
  canPublish: true,
  canSubscribe: true,
  canPublishData: true,
});

const token = await at.toJwt();
```

---

## 7. Authentication & Security

### 7.1 Authentication Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    Authentication Flow                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────┐    ┌──────────────┐    ┌──────────────────────┐   │
│  │ Sign Up │───▶│ Email/Pass   │───▶│ Store in auth.users  │   │
│  └─────────┘    │ Validation   │    │ + Create Profile     │   │
│                 └──────────────┘    └──────────────────────┘   │
│                                              │                  │
│                                              ▼                  │
│                              ┌──────────────────────────┐       │
│                              │   Mandatory 2FA Setup    │       │
│                              │   (TOTP QR Code)         │       │
│                              └──────────────────────────┘       │
│                                              │                  │
│                                              ▼                  │
│  ┌─────────┐                 ┌──────────────────────────┐       │
│  │  Login  │────────────────▶│  Verify 2FA Code         │       │
│  └─────────┘                 │  (6-digit TOTP)          │       │
│                              └──────────────────────────┘       │
│                                              │                  │
│                                              ▼                  │
│                              ┌──────────────────────────┐       │
│                              │  Session Cookie Set      │       │
│                              │  (Supabase Auth)         │       │
│                              └──────────────────────────┘       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 7.2 Middleware Security Stack

```typescript
// Security Headers Applied Globally
const securityHeaders = {
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload'
};

// Content Security Policy
const cspHeader = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' https: wss:",
  "media-src 'self' data: blob: https:",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "base-uri 'self'"
].join('; ');
```

### 7.3 Rate Limiting

```typescript
// In-memory rate limiter (per-instance)
const RATE_LIMIT = 100;        // requests per window
const RATE_WINDOW_MS = 60_000; // 1 minute

function rateLimit(request: NextRequest): NextResponse | null {
  if (!request.nextUrl.pathname.startsWith('/api')) return null;

  const ip = getClientIp(request);
  const bucket = rateBucket.get(ip);

  if (bucket && bucket.count >= RATE_LIMIT) {
    return new NextResponse('Too Many Requests', {
      status: 429,
      headers: {
        'Retry-After': retryAfter.toString(),
        'X-RateLimit-Limit': RATE_LIMIT.toString(),
        'X-RateLimit-Remaining': '0',
      },
    });
  }
  
  return null;
}
```

### 7.4 Session Management

```typescript
// Middleware session refresh (src/lib/supabase/middleware.ts)
export async function updateSession(request: NextRequest) {
  const supabase = createServerClient(/*...*/);
  
  const { data: { user } } = await supabase.auth.getUser();

  const publicRoutes = ['/login', '/signup', '/auth/callback'];
  const isPublicRoute = publicRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  );

  if (!user && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (user && isPublicRoute) {
    return NextResponse.redirect(new URL('/chat', request.url));
  }

  return supabaseResponse;
}
```

---

## 8. Component Architecture

### 8.1 Directory Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth route group
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── 2fa-setup/page.tsx
│   ├── (main)/                   # Protected routes
│   │   ├── chat/[id]/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── starred/page.tsx
│   │   └── features/page.tsx
│   ├── api/                      # API routes
│   │   ├── totp/
│   │   ├── livekit/
│   │   ├── link-preview/
│   │   ├── messages/
│   │   ├── backup/
│   │   └── maintenance/
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── chat/                     # Chat components
│   │   ├── ChatList.tsx
│   │   ├── ChatWindow.tsx
│   │   ├── ChatHeader.tsx
│   │   ├── Message.tsx
│   │   ├── MessageInput.tsx
│   │   ├── VoiceRecorder.tsx
│   │   ├── GiphyPicker.tsx
│   │   ├── LinkPreview.tsx
│   │   ├── EmojiReactions.tsx
│   │   ├── PollComponent.tsx
│   │   ├── SearchDialog.tsx
│   │   ├── NewChatDialog.tsx
│   │   └── ChatCategoriesManager.tsx
│   ├── call/                     # Call components
│   │   ├── VideoCall.tsx
│   │   └── CallRinging.tsx
│   ├── group/                    # Group management
│   ├── status/                   # Stories/status
│   ├── ui/                       # shadcn/ui components
│   ├── Sidebar.tsx
│   ├── ThemeToggle.tsx
│   └── AuthProvider.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser client
│   │   ├── server.ts             # Server client
│   │   └── middleware.ts         # Auth middleware
│   ├── encryption.ts             # E2E encryption (demo)
│   ├── linkPreview.ts            # URL metadata
│   ├── messageFeatures.ts        # Feature utilities
│   ├── messageFormatting.ts      # Rich text
│   └── utils.ts                  # Common utilities
├── stores/
│   ├── authStore.ts              # Authentication state
│   ├── chatStore.ts              # Chat/messaging state
│   ├── callStore.ts              # Call state
│   └── featuresStore.ts          # Feature state
├── hooks/                        # Custom React hooks
├── types/
│   └── index.ts                  # TypeScript definitions
└── middleware.ts                 # Next.js middleware
```

### 8.2 Component Hierarchy

```
App Layout
├── AuthProvider
│   └── ThemeProvider
│       └── Main Layout
│           ├── Sidebar
│           │   ├── ChatList
│           │   ├── SearchDialog
│           │   └── NewChatDialog
│           └── Content Area
│               ├── ChatWindow
│               │   ├── ChatHeader
│               │   ├── MessageList
│               │   │   └── Message (×n)
│               │   │       ├── MessageContent
│               │   │       ├── LinkPreview
│               │   │       ├── EmojiReactions
│               │   │       └── PollComponent
│               │   └── MessageInput
│               │       ├── VoiceRecorder
│               │       ├── GiphyPicker
│               │       └── EmojiPicker
│               ├── VideoCall (overlay)
│               └── CallRinging (overlay)
```

### 8.3 Key Component Specifications

#### Message Component (`Message.tsx`)
**Purpose:** Renders individual messages with all media types and interactions.

**Props:**
```typescript
interface MessageProps {
  message: MessageType;
  isOwn: boolean;
  isFirstInGroup: boolean;
}
```

**Features:**
- Text, image, video, audio, document, GIF, voice message rendering
- Reply-to message preview
- Emoji reactions display
- Read receipt indicators (✓, ✓✓, blue ✓✓)
- Context menu (reply, forward, star, delete, react)
- Link preview integration
- Voice message playback with waveform

#### MessageInput Component (`MessageInput.tsx`)
**Purpose:** Message composition with rich media support.

**Features:**
- Text input with formatting support
- File attachments (image, video, document)
- Voice recording with duration
- GIF picker (Giphy integration)
- Emoji picker
- Reply-to preview
- Draft auto-save

#### VideoCall Component (`VideoCall.tsx`)
**Purpose:** LiveKit-powered video/voice calls.

**Features:**
- Video conference grid
- Mute/unmute controls
- Camera on/off toggle
- Screen sharing
- Call duration timer
- Fullscreen mode
- Participant count

---

## 9. State Management

### 9.1 Zustand Store Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Zustand Stores                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐ │
│  │  authStore  │  │  chatStore  │  │  featuresStore  │ │
│  ├─────────────┤  ├─────────────┤  ├─────────────────┤ │
│  │ user        │  │ chats       │  │ statusUpdates   │ │
│  │ isLoading   │  │ currentChat │  │ chatCategories  │ │
│  │ requires2FA │  │ messages    │  │ messageDrafts   │ │
│  │ fetchUser() │  │ typingUsers │  │ scheduledMsgs   │ │
│  │ logout()    │  │ pinnedChats │  │ polls           │ │
│  └─────────────┘  │ archivedChat│  │ linkPreviews    │ │
│                   │ sendMessage │  └─────────────────┘ │
│  ┌─────────────┐  │ reactToMsg  │                      │
│  │  callStore  │  │ starMessage │                      │
│  ├─────────────┤  │ pinChat     │                      │
│  │ currentCall │  └─────────────┘                      │
│  │ incomingCall│                                       │
│  │ isMuted     │                                       │
│  │ isVideoOn   │                                       │
│  │ isScreenShr │                                       │
│  │ initiateCall│                                       │
│  │ acceptCall  │                                       │
│  │ endCall     │                                       │
│  └─────────────┘                                       │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 9.2 Chat Store (`chatStore.ts`)

**State:**
```typescript
interface ChatState {
  chats: Chat[];
  currentChat: Chat | null;
  messages: Message[];
  hasMoreMessages: boolean;
  messagesPage: number;
  pageSize: number;
  typingUsers: TypingIndicator[];
  pinnedChats: string[];
  archivedChats: string[];
  isLoading: boolean;
  searchQuery: string;
  searchResults: Message[];
  replyingTo: Message | null;
  forwardingMessage: Message | null;
}
```

**Actions (35 total):**
| Action | Description |
|--------|-------------|
| `fetchChats(userId)` | Load all user's chats with last message |
| `fetchMessages(chatId)` | Load paginated messages |
| `loadMoreMessages()` | Load next page of messages |
| `sendMessage(message)` | Send new message |
| `editMessage(id, content)` | Edit existing message |
| `deleteMessage(id, forEveryone)` | Delete message |
| `reactToMessage(id, emoji)` | Add emoji reaction |
| `starMessage(id, userId)` | Star/unstar message |
| `markAsRead(id, userId)` | Mark as read |
| `forwardMessage(msg, chatId)` | Forward message |
| `pinChat(chatId, userId)` | Pin conversation |
| `archiveChat(chatId, userId)` | Archive conversation |
| `startTyping(chatId, userId)` | Set typing indicator |
| `subscribeToChat(chatId)` | Subscribe to realtime |

### 9.3 Call Store (`callStore.ts`)

**State:**
```typescript
interface CallState {
  currentCall: Call | null;
  incomingCall: Call | null;
  isIncoming: boolean;
  isMuted: boolean;
  isVideoEnabled: boolean;
  isScreenSharing: boolean;
  participants: CallParticipant[];
  livekitToken: string | null;
}
```

**Actions:**
| Action | Description |
|--------|-------------|
| `initiateCall(chatId, type, initiatorId)` | Start new call |
| `acceptCall(callId, userId)` | Accept incoming call |
| `declineCall(callId, userId)` | Decline incoming call |
| `endCall(callId)` | End ongoing call |
| `toggleMute()` | Toggle microphone |
| `toggleVideo()` | Toggle camera |
| `toggleScreenShare()` | Toggle screen sharing |
| `fetchCallToken(room, name)` | Get LiveKit JWT |
| `subscribeToCall(callId)` | Subscribe to call updates |

### 9.4 Features Store (`featuresStore.ts`)

**State:**
```typescript
interface FeaturesState {
  statusUpdates: StatusUpdate[];
  userStatuses: Record<string, StatusUpdate[]>;
  viewedStatuses: Set<string>;
  chatCategories: ChatCategory[];
  categoryMappings: Record<string, string[]>;
  messageDrafts: Record<string, MessageDraft>;
  scheduledMessages: ScheduledMessage[];
  polls: Record<string, Poll>;
  linkPreviews: Record<string, LinkPreview>;
}
```

---

## 10. Deployment Guide

### 10.1 Environment Variables

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

# LiveKit Configuration
NEXT_PUBLIC_LIVEKIT_URL=wss://your-app.livekit.cloud
LIVEKIT_API_KEY=APIxxxxxxxx
LIVEKIT_API_SECRET=xxxxxxxxxxxxxxxx

# Giphy Configuration (Optional)
NEXT_PUBLIC_GIPHY_API_KEY=xxxxxxxxxxxxxxxx

# Application Configuration
NEXT_PUBLIC_APP_URL=https://your-domain.com
TOTP_ENCRYPTION_KEY=your-32-character-encryption-key

# Maintenance (Optional)
CRON_SECRET=your-cron-secret-key
```

### 10.2 Supabase Setup

1. **Create Project:**
   - Go to [supabase.com](https://supabase.com)
   - Create new project
   - Copy URL and keys

2. **Run Schema:**
   ```bash
   # Copy supabase/schema.sql to SQL Editor and execute
   ```

3. **Create Storage Buckets:**
   - `avatars` (public)
   - `chat-media` (public)
   - `voice-messages` (public)

4. **Enable Realtime:**
   ```sql
   ALTER PUBLICATION supabase_realtime ADD TABLE messages;
   ALTER PUBLICATION supabase_realtime ADD TABLE typing_indicators;
   -- etc.
   ```

### 10.3 LiveKit Setup

1. **Create Account:**
   - Sign up at [livekit.io](https://livekit.io)
   - Create new project

2. **Configure:**
   - Copy API Key and Secret
   - Note WebSocket URL

### 10.4 Vercel Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
```

**Or use one-click deploy:**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/whisperweb)

### 10.5 Production Checklist

- [ ] All environment variables configured
- [ ] Database schema deployed
- [ ] RLS policies enabled on all tables
- [ ] Storage buckets created with correct policies
- [ ] Realtime enabled for required tables
- [ ] LiveKit credentials configured
- [ ] Domain whitelist updated for link previews
- [ ] CRON_SECRET set for maintenance tasks
- [ ] SSL/HTTPS enabled
- [ ] Rate limiting configured
- [ ] Error monitoring set up

---

## Appendix A: Type Definitions

See `src/types/index.ts` for complete TypeScript definitions including:
- `Profile`, `Chat`, `ChatMember`
- `Message`, `MessageReaction`, `MessageRead`
- `Call`, `CallParticipant`
- `StatusUpdate`, `Poll`, `ScheduledMessage`
- API request/response types
- Realtime event types

## Appendix B: Storage Bucket Policies

```sql
-- Public avatar access
CREATE POLICY "Public Access" ON storage.objects 
  FOR SELECT USING (bucket_id = 'avatars');

-- Authenticated upload
CREATE POLICY "Authenticated Upload" ON storage.objects 
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
```

---

**Document Version:** 1.0.0  
**Last Updated:** January 29, 2026  
**Author:** WhisperWeb Documentation Team
