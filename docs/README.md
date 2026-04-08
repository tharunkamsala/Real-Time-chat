# 📚 WhisperWeb Documentation

Welcome to the WhisperWeb documentation. This folder contains comprehensive technical documentation for the WhisperWeb messaging application.

---

## 📑 Documentation Index

| Document | Description |
|----------|-------------|
| [**TECHNICAL_DOCUMENTATION.md**](./TECHNICAL_DOCUMENTATION.md) | Complete technical overview including architecture, technologies, and deployment |
| [**API_REFERENCE.md**](./API_REFERENCE.md) | Detailed HTTP API documentation with request/response schemas |
| [**DATABASE_SCHEMA.md**](./DATABASE_SCHEMA.md) | PostgreSQL schema, tables, triggers, RLS policies |
| [**REALTIME_WEBSOCKET.md**](./REALTIME_WEBSOCKET.md) | WebSocket, Supabase Realtime, and LiveKit integration |
| [**maintenance.md**](./maintenance.md) | Maintenance tasks and scheduled jobs |

---

## 🚀 Quick Links

### For Developers
- [System Architecture](./TECHNICAL_DOCUMENTATION.md#2-system-architecture)
- [Technology Stack](./TECHNICAL_DOCUMENTATION.md#3-technology-stack)
- [Component Architecture](./TECHNICAL_DOCUMENTATION.md#8-component-architecture)
- [State Management](./TECHNICAL_DOCUMENTATION.md#9-state-management)

### For Backend/API
- [API Endpoints](./API_REFERENCE.md#api-endpoints)
- [Authentication APIs](./API_REFERENCE.md#1-totp-two-factor-authentication)
- [Error Handling](./API_REFERENCE.md#error-handling)
- [Rate Limiting](./API_REFERENCE.md#rate-limiting)

### For Database
- [Schema Overview](./DATABASE_SCHEMA.md#schema-overview)
- [Core Tables](./DATABASE_SCHEMA.md#core-tables)
- [Row-Level Security](./DATABASE_SCHEMA.md#row-level-security)
- [Triggers & Functions](./DATABASE_SCHEMA.md#triggers--functions)

### For Real-Time Features
- [Supabase Realtime](./REALTIME_WEBSOCKET.md#supabase-realtime)
- [Channel Subscriptions](./REALTIME_WEBSOCKET.md#channel-subscriptions)
- [WebRTC Calling](./REALTIME_WEBSOCKET.md#webrtc-calling-system)
- [Event Payloads](./REALTIME_WEBSOCKET.md#event-types--payloads)

---

## 📋 Related Documents

Also see these documents in the project root:

| Document | Description |
|----------|-------------|
| [**README.md**](../README.md) | Project overview and quick start |
| [**FEATURES.md**](../FEATURES.md) | Feature documentation and usage examples |
| [**INTEGRATION_GUIDE.md**](../INTEGRATION_GUIDE.md) | Integration and setup guide |

---

## 🔧 Environment Setup

Required environment variables:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# LiveKit
NEXT_PUBLIC_LIVEKIT_URL=
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=

# App
NEXT_PUBLIC_APP_URL=
TOTP_ENCRYPTION_KEY=
CRON_SECRET=

# Optional
NEXT_PUBLIC_GIPHY_API_KEY=
```

---

## 📊 Architecture at a Glance

```
┌─────────────────────────────────────────────────────────┐
│                    WhisperWeb                            │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Frontend          Backend           Services           │
│  ─────────         ───────           ────────           │
│  • Next.js 14      • API Routes      • Supabase         │
│  • React 18        • Middleware      • LiveKit          │
│  • TypeScript      • RLS Policies    • Giphy            │
│  • Tailwind CSS                                         │
│  • Zustand                                              │
│  • shadcn/ui                                            │
│                                                         │
│  Real-Time         Database          Storage            │
│  ─────────         ────────          ───────            │
│  • WebSocket       • PostgreSQL      • Avatars          │
│  • Supabase RT     • 31 Tables       • Chat Media       │
│  • LiveKit RTC     • RLS Policies    • Voice Messages   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 📝 Documentation Conventions

### Code Examples
- All code examples are TypeScript
- File paths are relative to project root (`src/`)
- SQL examples target PostgreSQL

### API Examples
- Request/response bodies are JSON
- Required fields are marked with ✅
- Optional fields are marked with ❌

---

*Documentation Version: 1.0.0*  
*Last Updated: January 29, 2026*
