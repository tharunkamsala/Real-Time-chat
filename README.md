# 💬 WhisperWeb

<div align="center">

![WhisperWeb Logo](https://img.shields.io/badge/💬-WhisperWeb-25D366?style=for-the-badge&logoColor=white)

**A production-ready WhatsApp Web clone built with modern 2025 technologies**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/whisperweb&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_LIVEKIT_URL,LIVEKIT_API_KEY,LIVEKIT_API_SECRET,NEXT_PUBLIC_GIPHY_API_KEY,TOTP_ENCRYPTION_KEY&project-name=whisperweb)

[Demo](https://whisperweb.vercel.app) • [Documentation](#features) • [Screenshots](#screenshots)

</div>

---

## ✨ Features

### 🔐 Authentication & Security
- ✅ Email/password authentication with Supabase Auth
- ✅ **Mandatory 2FA** with TOTP (Google Authenticator compatible)
- ✅ QR code setup for authenticator apps
- ✅ Secure session management with middleware

### 💬 Real-time Messaging
- ✅ One-on-one and group chats
- ✅ **Real-time message delivery** with Supabase Realtime
- ✅ Typing indicators
- ✅ Read receipts (✓✓ double blue tick)
- ✅ Message timestamps on hover
- ✅ Online/offline status

### 📎 Rich Media Support
- ✅ Send images with preview
- ✅ Send videos with player
- ✅ Send documents (PDF, DOC, XLS, etc.)
- ✅ **Voice messages** with waveform recording
- ✅ **GIF search** with Giphy integration
- ✅ Emoji picker

### 🎯 Message Features
- ✅ Reply to messages
- ✅ Forward messages
- ✅ Star/favorite messages
- ✅ Delete for everyone / Delete for me
- ✅ **Emoji reactions** popup
- ✅ Edit sent messages

### 👥 Group Chats
- ✅ Create groups with name and avatar
- ✅ Add/remove members
- ✅ Admin role management
- ✅ Group video/voice calls (up to 8 participants)

### 📞 Video & Voice Calls
- ✅ 1-on-1 video calls with LiveKit
- ✅ 1-on-1 voice calls
- ✅ Group calls (up to 8 participants)
- ✅ **Screen sharing**
- ✅ Incoming call ringing screen
- ✅ Mute/unmute controls

### 🔧 Advanced Features
- ✅ **Disappearing messages** (24h / 7 days / 90 days)
- ✅ Pinned chats (max 3)
- ✅ Archived chats
- ✅ **Global message search**
- ✅ Dark/light mode toggle
- ✅ Fully responsive (mobile + desktop)

### 🔒 End-to-End Encryption
- ✅ Fake E2E encryption (with detailed comments explaining real implementation)

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| **Next.js 14+** | React framework with App Router |
| **TypeScript** | Type safety |
| **Supabase** | Auth, PostgreSQL, Realtime, Storage |
| **LiveKit** | Video/voice calls |
| **Tailwind CSS** | Styling |
| **shadcn/ui** | UI components |
| **Zustand** | State management |
| **Framer Motion** | Animations |
| **Lucide React** | Icons |

---

## 📸 Screenshots

<div align="center">

### Login Page
![Login](/screenshots/login.png)

### Chat Interface
![Chat](/screenshots/chat.png)

### Video Call
![Video Call](/screenshots/video-call.png)

### Dark Mode
![Dark Mode](/screenshots/dark-mode.png)

</div>

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or pnpm
- Supabase account
- LiveKit Cloud account
- Giphy API key (optional)

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/whisperweb.git
cd whisperweb
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the contents of `supabase/schema.sql`
3. Create storage buckets:
   - `avatars` (public)
   - `chat-media` (public)
   - `voice-messages` (public)

### 4. Set up LiveKit

1. Sign up at [livekit.io](https://livekit.io)
2. Create a new project
3. Copy your API key and secret

### 5. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in your credentials:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

# LiveKit
NEXT_PUBLIC_LIVEKIT_URL=wss://your-app.livekit.cloud
LIVEKIT_API_KEY=APIxxxxxxxx
LIVEKIT_API_SECRET=xxxxxxxxxxxxxxxx

# Giphy (optional)
NEXT_PUBLIC_GIPHY_API_KEY=xxxxxxxxxxxxxxxx

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
TOTP_ENCRYPTION_KEY=your-32-char-encryption-key
```

### 6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Project Structure

```
whisperweb/
├── src/
│   ├── app/
│   │   ├── (auth)/           # Auth pages (login, signup, 2fa)
│   │   ├── (main)/           # Main app pages
│   │   ├── api/              # API routes
│   │   └── layout.tsx        # Root layout
│   ├── components/
│   │   ├── chat/             # Chat components
│   │   ├── call/             # Call components
│   │   ├── group/            # Group components
│   │   └── ui/               # shadcn/ui components
│   ├── lib/
│   │   ├── supabase/         # Supabase clients
│   │   ├── encryption.ts     # E2E encryption (fake)
│   │   └── utils.ts          # Utilities
│   ├── stores/               # Zustand stores
│   └── types/                # TypeScript types
├── supabase/
│   └── schema.sql            # Database schema
├── public/                   # Static assets
└── package.json
```

---

## 🗄️ Database Schema

Key tables in the Supabase database:

- `profiles` - User profiles and settings
- `chats` - Chat metadata (direct + groups)
- `chat_members` - Chat participants
- `messages` - All messages
- `message_reactions` - Emoji reactions
- `message_reads` - Read receipts
- `starred_messages` - Starred messages
- `pinned_chats` - Pinned chats (max 3)
- `archived_chats` - Archived chats
- `calls` - Call history
- `call_participants` - Call participants

---

## 🔐 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server only) | ✅ |
| `NEXT_PUBLIC_LIVEKIT_URL` | LiveKit server URL | ✅ |
| `LIVEKIT_API_KEY` | LiveKit API key | ✅ |
| `LIVEKIT_API_SECRET` | LiveKit API secret | ✅ |
| `NEXT_PUBLIC_GIPHY_API_KEY` | Giphy API key for GIF search | ❌ |
| `NEXT_PUBLIC_APP_URL` | Your app's URL | ✅ |
| `TOTP_ENCRYPTION_KEY` | Key for encrypting 2FA secrets | ✅ |

---

## 🚢 Deployment

### Vercel (Recommended)

1. Click the "Deploy with Vercel" button above
2. Add all required environment variables
3. Deploy!

### Operations

- For periodic cleanup (stale link previews/drafts, retry failed scheduled messages), see `docs/maintenance.md` and set `CRON_SECRET` + `SUPABASE_SERVICE_ROLE_KEY`.

### Manual Deployment

```bash
npm run build
npm start
```

---

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) first.

---

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

---

## 👤 Author

Built with ❤️ for portfolio/resume demonstration.

**Features that make this production-ready:**
- 🎨 Beautiful, responsive UI matching WhatsApp Web 2025
- 🔐 Secure authentication with mandatory 2FA
- ⚡ Real-time messaging with typing indicators
- 📞 HD video/voice calls with screen sharing
- 🌙 Perfect dark mode implementation
- 🎭 Smooth animations throughout
- 📱 Mobile-first responsive design

---

<div align="center">

**[⬆ Back to Top](#-whisperweb)**

</div>
