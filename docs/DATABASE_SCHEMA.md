# WhisperWeb Database Schema Documentation

Complete PostgreSQL database schema with tables, relationships, indexes, triggers, and Row-Level Security policies.

---

## Table of Contents

1. [Schema Overview](#schema-overview)
2. [Core Tables](#core-tables)
3. [Messaging Tables](#messaging-tables)
4. [Communication Tables](#communication-tables)
5. [Feature Tables](#feature-tables)
6. [Indexes & Performance](#indexes--performance)
7. [Triggers & Functions](#triggers--functions)
8. [Row-Level Security](#row-level-security)
9. [Realtime Configuration](#realtime-configuration)

---

## Schema Overview

### Entity Count
- **Core Tables:** 5
- **Messaging Tables:** 8
- **Communication Tables:** 2
- **Feature Tables:** 16
- **Total Tables:** 31

### Database Engine
- PostgreSQL 15+ (via Supabase)
- Extension: `uuid-ossp` for UUID generation

---

## Core Tables

### 1. profiles

User accounts synchronized with Supabase Auth.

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
  -- 2FA fields
  totp_secret TEXT,
  totp_enabled BOOLEAN DEFAULT false,
  totp_verified BOOLEAN DEFAULT false,
  -- Settings
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  notification_enabled BOOLEAN DEFAULT true,
  read_receipts_enabled BOOLEAN DEFAULT true,
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, FK → auth.users | User identifier |
| email | TEXT | NOT NULL | User email |
| full_name | TEXT | - | Display name |
| username | TEXT | UNIQUE | Unique username |
| avatar_url | TEXT | - | Profile picture URL |
| status_message | TEXT | DEFAULT | User status |
| phone | TEXT | - | Phone number |
| is_online | BOOLEAN | DEFAULT false | Online status |
| last_seen | TIMESTAMPTZ | DEFAULT NOW() | Last activity |
| totp_secret | TEXT | - | Encrypted 2FA secret |
| totp_enabled | BOOLEAN | DEFAULT false | 2FA enabled flag |
| totp_verified | BOOLEAN | DEFAULT false | 2FA verified flag |
| theme | TEXT | CHECK constraint | UI theme preference |
| notification_enabled | BOOLEAN | DEFAULT true | Push notifications |
| read_receipts_enabled | BOOLEAN | DEFAULT true | Show read receipts |

---

### 2. chats

Chat rooms for both direct messages and groups.

```sql
CREATE TABLE chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL DEFAULT 'direct' CHECK (type IN ('direct', 'group')),
  name TEXT,
  description TEXT,
  avatar_url TEXT,
  disappearing_messages TEXT CHECK (disappearing_messages IN ('off', '24h', '7d', '90d')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ DEFAULT NOW()
);
```

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Chat identifier |
| type | TEXT | CHECK, DEFAULT 'direct' | Chat type |
| name | TEXT | - | Group name (null for direct) |
| description | TEXT | - | Group description |
| avatar_url | TEXT | - | Group avatar URL |
| disappearing_messages | TEXT | CHECK | Auto-delete setting |
| last_message_at | TIMESTAMPTZ | DEFAULT NOW() | Last activity timestamp |

---

### 3. chat_members

Junction table for chat membership.

```sql
CREATE TABLE chat_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  is_muted BOOLEAN DEFAULT false,
  muted_until TIMESTAMPTZ,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  left_at TIMESTAMPTZ,
  UNIQUE(chat_id, user_id)
);
```

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK | Record identifier |
| chat_id | UUID | FK, NOT NULL | Reference to chat |
| user_id | UUID | FK, NOT NULL | Reference to user |
| role | TEXT | CHECK, DEFAULT 'member' | User role in chat |
| is_muted | BOOLEAN | DEFAULT false | Mute notifications |
| muted_until | TIMESTAMPTZ | - | Mute expiry time |
| joined_at | TIMESTAMPTZ | DEFAULT NOW() | Join timestamp |
| left_at | TIMESTAMPTZ | - | Leave timestamp |

---

### 4. pinned_chats

User's pinned conversations (maximum 3).

```sql
CREATE TABLE pinned_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pin_order INTEGER NOT NULL DEFAULT 0,
  pinned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);
```

---

### 5. archived_chats

User's archived conversations.

```sql
CREATE TABLE archived_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  archived_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);
```

---

## Messaging Tables

### 6. messages

All message content and metadata.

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
```

| Column | Type | Description |
|--------|------|-------------|
| content | TEXT | Message text content |
| type | TEXT | Message type (text, image, video, etc.) |
| media_url | TEXT | URL for media attachments |
| media_type | TEXT | MIME type of attachment |
| media_name | TEXT | Original filename |
| media_size | INTEGER | File size in bytes |
| media_duration | INTEGER | Audio/video duration in seconds |
| reply_to_id | UUID | Reference to replied message |
| forwarded_from_id | UUID | Original message for forwards |
| is_forwarded | BOOLEAN | Forwarded message flag |
| is_edited | BOOLEAN | Message edited flag |
| is_deleted | BOOLEAN | Soft delete flag |
| deleted_for_everyone | BOOLEAN | Global deletion flag |
| expires_at | TIMESTAMPTZ | Auto-delete timestamp |
| is_encrypted | BOOLEAN | E2E encryption flag |

---

### 7. message_reactions

Emoji reactions on messages.

```sql
CREATE TABLE message_reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);
```

---

### 8. message_reads

Read receipts for messages.

```sql
CREATE TABLE message_reads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);
```

---

### 9. starred_messages

User's starred/favorite messages.

```sql
CREATE TABLE starred_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  starred_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);
```

---

### 10. typing_indicators

Real-time typing status tracking.

```sql
CREATE TABLE typing_indicators (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);
```

---

### 11. message_drafts

Unsent message drafts.

```sql
CREATE TABLE message_drafts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);
```

---

### 12. message_formats

Rich text formatting metadata.

```sql
CREATE TABLE message_formats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  start_offset INTEGER NOT NULL,
  end_offset INTEGER NOT NULL,
  format_type TEXT NOT NULL 
    CHECK (format_type IN ('bold', 'italic', 'strikethrough', 'code', 'quote')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 13. link_previews

Cached URL metadata for link previews.

```sql
CREATE TABLE link_previews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT,
  description TEXT,
  image_url TEXT,
  domain TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, url)
);
```

---

## Communication Tables

### 14. calls

Voice/video call history.

```sql
CREATE TABLE calls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  initiator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('voice', 'video')),
  status TEXT NOT NULL DEFAULT 'ringing' 
    CHECK (status IN ('ringing', 'ongoing', 'ended', 'missed', 'declined')),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration INTEGER,
  room_name TEXT NOT NULL,
  recording_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

| Column | Type | Description |
|--------|------|-------------|
| type | TEXT | 'voice' or 'video' |
| status | TEXT | Call lifecycle state |
| duration | INTEGER | Call length in seconds |
| room_name | TEXT | LiveKit room identifier |
| recording_url | TEXT | Recorded call URL |

---

### 15. call_participants

Per-user call participation tracking.

```sql
CREATE TABLE call_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  call_id UUID NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ,
  left_at TIMESTAMPTZ,
  status TEXT DEFAULT 'invited' 
    CHECK (status IN ('invited', 'joined', 'left', 'declined')),
  UNIQUE(call_id, user_id)
);
```

---

## Feature Tables

### 16. scheduled_messages

Messages scheduled for future delivery.

```sql
CREATE TABLE scheduled_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT,
  type TEXT DEFAULT 'text' 
    CHECK (type IN ('text', 'image', 'video', 'audio', 'document', 'gif', 'voice')),
  media_url TEXT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'pending' 
    CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 17-19. Poll Tables

```sql
-- Poll metadata
CREATE TABLE message_polls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  allow_multiple BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id)
);

-- Poll options
CREATE TABLE poll_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poll_id UUID NOT NULL REFERENCES message_polls(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Poll votes
CREATE TABLE poll_votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poll_id UUID NOT NULL REFERENCES message_polls(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(poll_id, user_id, option_id)
);
```

---

### 20. message_threads

Threaded message conversations.

```sql
CREATE TABLE message_threads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_message_id, message_id)
);
```

---

### 21-23. Status/Stories Tables

```sql
-- Stories/status updates
CREATE TABLE status_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT,
  media_url TEXT,
  media_type TEXT CHECK (media_type IN ('image', 'video')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours'),
  is_deleted BOOLEAN DEFAULT false
);

-- Status reactions
CREATE TABLE status_reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  status_id UUID NOT NULL REFERENCES status_updates(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  reacted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(status_id, user_id)
);

-- Status views
CREATE TABLE status_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  status_id UUID NOT NULL REFERENCES status_updates(id) ON DELETE CASCADE,
  viewed_by_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(status_id, viewed_by_user_id)
);
```

---

### 24-25. Chat Categories

```sql
-- Category definitions
CREATE TABLE chat_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, name)
);

-- Category assignments
CREATE TABLE chat_category_mappings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES chat_categories(id) ON DELETE CASCADE,
  UNIQUE(chat_id, category_id)
);
```

---

### 26-27. Sticker System

```sql
-- Sticker data
CREATE TABLE stickers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pack_id TEXT NOT NULL,
  pack_name TEXT NOT NULL,
  sticker_url TEXT NOT NULL,
  emoji TEXT,
  position INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User sticker packs
CREATE TABLE user_sticker_packs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pack_id TEXT NOT NULL,
  is_favorite BOOLEAN DEFAULT false,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, pack_id)
);
```

---

### 28-29. Safety Tables

```sql
-- Blocked users
CREATE TABLE blocked_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(blocker_id, blocked_id)
);

-- User reports
CREATE TABLE user_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reported_by_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reported_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' 
    CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 30-31. Backup & Statistics

```sql
-- Backup records
CREATE TABLE backup_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  backup_file_url TEXT NOT NULL,
  file_size INTEGER,
  message_count INTEGER,
  chat_count INTEGER,
  backup_type TEXT DEFAULT 'full' CHECK (backup_type IN ('full', 'incremental')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat statistics
CREATE TABLE chat_statistics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_messages INTEGER DEFAULT 0,
  total_media_sent INTEGER DEFAULT 0,
  total_words INTEGER DEFAULT 0,
  last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);
```

---

## Indexes & Performance

### Message Indexes

```sql
-- Fast message lookup by chat
CREATE INDEX idx_messages_chat_id ON messages(chat_id);

-- Chronological ordering
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);

-- Sender lookup
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
```

### Recommended Additional Indexes

```sql
-- Full-text search on message content
CREATE INDEX idx_messages_content_fts 
  ON messages USING gin(to_tsvector('english', content));

-- Composite index for chat message queries
CREATE INDEX idx_messages_chat_created 
  ON messages(chat_id, created_at DESC);

-- Scheduled messages by time
CREATE INDEX idx_scheduled_messages_time 
  ON scheduled_messages(scheduled_for, status);

-- Status expiry lookup
CREATE INDEX idx_status_expires 
  ON status_updates(expires_at) WHERE NOT is_deleted;
```

---

## Triggers & Functions

### Auto-Update Timestamps

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chats_updated_at
  BEFORE UPDATE ON chats
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
  BEFORE UPDATE ON messages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### Update Chat Last Message

```sql
CREATE OR REPLACE FUNCTION update_chat_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE chats SET last_message_at = NOW() WHERE id = NEW.chat_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_chat_last_message_trigger
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION update_chat_last_message();
```

### Auto-Create Profile on Signup

```sql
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

### Enforce Max Pinned Chats

```sql
CREATE OR REPLACE FUNCTION enforce_max_pinned_chats()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM pinned_chats WHERE user_id = NEW.user_id) >= 3 THEN
    RAISE EXCEPTION 'Maximum of 3 pinned chats allowed';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_max_pinned_chats_trigger
  BEFORE INSERT ON pinned_chats
  FOR EACH ROW EXECUTE FUNCTION enforce_max_pinned_chats();
```

### Set Message Expiry

```sql
CREATE OR REPLACE FUNCTION set_message_expiry()
RETURNS TRIGGER AS $$
DECLARE
  chat_disappearing TEXT;
BEGIN
  SELECT disappearing_messages INTO chat_disappearing 
  FROM chats WHERE id = NEW.chat_id;
  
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

CREATE TRIGGER set_message_expiry_trigger
  BEFORE INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION set_message_expiry();
```

---

## Row-Level Security

### Enable RLS on All Tables

```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE starred_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE archived_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE pinned_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE typing_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_participants ENABLE ROW LEVEL SECURITY;
```

### Policy Definitions

#### Profiles
```sql
-- Public read access
CREATE POLICY "Users can view all profiles" ON profiles
  FOR SELECT USING (true);

-- Self-update only
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);
```

#### Chats
```sql
-- View only member chats
CREATE POLICY "Users can view chats they are members of" ON chats
  FOR SELECT USING (
    id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

-- Anyone can create chats
CREATE POLICY "Users can create chats" ON chats
  FOR INSERT WITH CHECK (true);

-- Admins can update groups
CREATE POLICY "Admins can update group chats" ON chats
  FOR UPDATE USING (
    type = 'direct' OR
    id IN (SELECT chat_id FROM chat_members 
           WHERE user_id = auth.uid() AND role = 'admin')
  );
```

#### Messages
```sql
-- View messages in member chats
CREATE POLICY "Users can view messages in their chats" ON messages
  FOR SELECT USING (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

-- Insert in member chats
CREATE POLICY "Users can insert messages in their chats" ON messages
  FOR INSERT WITH CHECK (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

-- Update own messages
CREATE POLICY "Users can update own messages" ON messages
  FOR UPDATE USING (sender_id = auth.uid());

-- Delete own messages
CREATE POLICY "Users can delete own messages" ON messages
  FOR DELETE USING (sender_id = auth.uid());
```

#### Calls
```sql
-- View calls in member chats
CREATE POLICY "Users can view calls in their chats" ON calls
  FOR SELECT USING (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

-- Initiate calls as self
CREATE POLICY "Users can create calls" ON calls
  FOR INSERT WITH CHECK (initiator_id = auth.uid());

-- Update calls in member chats
CREATE POLICY "Users can update calls" ON calls
  FOR UPDATE USING (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );
```

---

## Realtime Configuration

### Enable Realtime on Tables

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reads;
ALTER PUBLICATION supabase_realtime ADD TABLE typing_indicators;
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE calls;
ALTER PUBLICATION supabase_realtime ADD TABLE call_participants;
```

### Storage Buckets

```sql
-- Create buckets (run separately)
INSERT INTO storage.buckets (id, name, public) 
VALUES 
  ('avatars', 'avatars', true),
  ('chat-media', 'chat-media', true),
  ('voice-messages', 'voice-messages', true);
```

---

*Last Updated: January 29, 2026*
