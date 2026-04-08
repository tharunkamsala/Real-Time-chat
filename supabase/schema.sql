-- ===========================================
-- WHISPERWEB DATABASE SCHEMA
-- ===========================================
-- Run this in your Supabase SQL Editor

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- PROFILES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS profiles (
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

-- ===========================================
-- CHATS TABLE (1-on-1 and Groups)
-- ===========================================
CREATE TABLE IF NOT EXISTS chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL DEFAULT 'direct' CHECK (type IN ('direct', 'group')),
  -- Group-specific fields
  name TEXT,
  description TEXT,
  avatar_url TEXT,
  -- Disappearing messages setting
  disappearing_messages TEXT CHECK (disappearing_messages IN ('off', '24h', '7d', '90d')),
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- CHAT MEMBERS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS chat_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  -- Chat-specific settings per user
  is_muted BOOLEAN DEFAULT false,
  muted_until TIMESTAMPTZ,
  -- Timestamps
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  left_at TIMESTAMPTZ,
  -- Ensure unique membership
  UNIQUE(chat_id, user_id)
);

-- ===========================================
-- MESSAGES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  -- Message content
  content TEXT,
  type TEXT NOT NULL DEFAULT 'text' CHECK (type IN ('text', 'image', 'video', 'audio', 'document', 'gif', 'voice', 'system')),
  -- Media fields
  media_url TEXT,
  media_type TEXT,
  media_name TEXT,
  media_size INTEGER,
  media_duration INTEGER, -- For audio/video in seconds
  -- Reply reference
  reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  -- Forwarded from
  forwarded_from_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  is_forwarded BOOLEAN DEFAULT false,
  -- Status
  is_edited BOOLEAN DEFAULT false,
  is_deleted BOOLEAN DEFAULT false,
  deleted_for_everyone BOOLEAN DEFAULT false,
  -- Disappearing
  expires_at TIMESTAMPTZ,
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  -- Fake E2E encryption flag (for demo purposes)
  is_encrypted BOOLEAN DEFAULT true
);

-- Create index for faster message queries
CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);

-- ===========================================
-- MESSAGE REACTIONS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS message_reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  -- One reaction per user per message
  UNIQUE(message_id, user_id)
);

-- ===========================================
-- MESSAGE READS TABLE (Read Receipts)
-- ===========================================
CREATE TABLE IF NOT EXISTS message_reads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ DEFAULT NOW(),
  -- One read per user per message
  UNIQUE(message_id, user_id)
);

-- ===========================================
-- STARRED MESSAGES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS starred_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  starred_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id, user_id)
);

-- ===========================================
-- ARCHIVED CHATS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS archived_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  archived_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);

-- ===========================================
-- PINNED CHATS TABLE (Max 3 per user)
-- ===========================================
CREATE TABLE IF NOT EXISTS pinned_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pin_order INTEGER NOT NULL DEFAULT 0,
  pinned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);

-- ===========================================
-- TYPING INDICATORS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS typing_indicators (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);

-- ===========================================
-- MESSAGE DRAFTS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS message_drafts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);

-- ===========================================
-- MESSAGE FORMATTING TABLE (for rich text)
-- ===========================================
CREATE TABLE IF NOT EXISTS message_formats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  start_offset INTEGER NOT NULL,
  end_offset INTEGER NOT NULL,
  format_type TEXT NOT NULL CHECK (format_type IN ('bold', 'italic', 'strikethrough', 'code', 'quote')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- LINK PREVIEWS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS link_previews (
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

-- ===========================================
-- MESSAGE THREADS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS message_threads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_message_id, message_id)
);

-- ===========================================
-- MESSAGE POLLS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS message_polls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  allow_multiple BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(message_id)
);

-- ===========================================
-- POLL OPTIONS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS poll_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poll_id UUID NOT NULL REFERENCES message_polls(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- POLL VOTES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS poll_votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poll_id UUID NOT NULL REFERENCES message_polls(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(poll_id, user_id, option_id)
);

-- ===========================================
-- SCHEDULED MESSAGES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS scheduled_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT,
  type TEXT DEFAULT 'text' CHECK (type IN ('text', 'image', 'video', 'audio', 'document', 'gif', 'voice')),
  media_url TEXT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- STATUS UPDATES (STORIES) TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS status_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT,
  media_url TEXT,
  media_type TEXT CHECK (media_type IN ('image', 'video')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours'),
  is_deleted BOOLEAN DEFAULT false
);

-- ===========================================
-- STATUS REACTIONS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS status_reactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  status_id UUID NOT NULL REFERENCES status_updates(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  reacted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(status_id, user_id)
);

-- ===========================================
-- STATUS VIEWS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS status_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  status_id UUID NOT NULL REFERENCES status_updates(id) ON DELETE CASCADE,
  viewed_by_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(status_id, viewed_by_user_id)
);

-- ===========================================
-- CHAT CATEGORIES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS chat_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, name)
);

-- ===========================================
-- CHAT CATEGORY MAPPINGS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS chat_category_mappings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES chat_categories(id) ON DELETE CASCADE,
  UNIQUE(chat_id, category_id)
);

-- ===========================================
-- STICKERS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS stickers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  pack_id TEXT NOT NULL,
  pack_name TEXT NOT NULL,
  sticker_url TEXT NOT NULL,
  emoji TEXT,
  position INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- USER STICKER PACKS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS user_sticker_packs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  pack_id TEXT NOT NULL,
  is_favorite BOOLEAN DEFAULT false,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, pack_id)
);

-- ===========================================
-- BLOCKED USERS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS blocked_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(blocker_id, blocked_id)
);

-- ===========================================
-- USER REPORTS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS user_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reported_by_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reported_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- BACKUP RECORDS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS backup_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  backup_file_url TEXT NOT NULL,
  file_size INTEGER,
  message_count INTEGER,
  chat_count INTEGER,
  backup_type TEXT DEFAULT 'full' CHECK (backup_type IN ('full', 'incremental')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- CHAT STATISTICS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS chat_statistics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_messages INTEGER DEFAULT 0,
  total_media_sent INTEGER DEFAULT 0,
  total_words INTEGER DEFAULT 0,
  last_calculated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(chat_id, user_id)
);

-- ===========================================
-- CALLS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS calls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  initiator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('voice', 'video')),
  status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'ongoing', 'ended', 'missed', 'declined')),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration INTEGER, -- in seconds
  -- LiveKit room info
  room_name TEXT NOT NULL,
  recording_url TEXT, -- For recorded calls
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===========================================
-- CALL PARTICIPANTS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS call_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  call_id UUID NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ,
  left_at TIMESTAMPTZ,
  status TEXT DEFAULT 'invited' CHECK (status IN ('invited', 'joined', 'left', 'declined')),
  UNIQUE(call_id, user_id)
);

-- ===========================================
-- FUNCTIONS & TRIGGERS
-- ===========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to chats
CREATE TRIGGER update_chats_updated_at
  BEFORE UPDATE ON chats
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to messages
CREATE TRIGGER update_messages_updated_at
  BEFORE UPDATE ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to update chat's last_message_at
CREATE OR REPLACE FUNCTION update_chat_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE chats SET last_message_at = NOW() WHERE id = NEW.chat_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_chat_last_message_trigger
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_chat_last_message();

-- Function to create profile on user signup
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

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Function to enforce max 3 pinned chats per user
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
  FOR EACH ROW
  EXECUTE FUNCTION enforce_max_pinned_chats();

-- Function to calculate message expiry based on disappearing setting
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

CREATE TRIGGER set_message_expiry_trigger
  BEFORE INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION set_message_expiry();

-- ===========================================
-- ROW LEVEL SECURITY (RLS)
-- ===========================================

-- Enable RLS on all tables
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

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Chat members policies
CREATE POLICY "Users can view chats they are members of" ON chat_members
  FOR SELECT USING (user_id = auth.uid() OR chat_id IN (
    SELECT chat_id FROM chat_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert chat members" ON chat_members
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update chat members" ON chat_members
  FOR UPDATE USING (
    chat_id IN (
      SELECT chat_id FROM chat_members WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can delete chat members" ON chat_members
  FOR DELETE USING (
    user_id = auth.uid() OR
    chat_id IN (
      SELECT chat_id FROM chat_members WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Chats policies
CREATE POLICY "Users can view chats they are members of" ON chats
  FOR SELECT USING (
    id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can create chats" ON chats
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update group chats" ON chats
  FOR UPDATE USING (
    type = 'direct' OR
    id IN (
      SELECT chat_id FROM chat_members WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Messages policies
CREATE POLICY "Users can view messages in their chats" ON messages
  FOR SELECT USING (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can insert messages in their chats" ON messages
  FOR INSERT WITH CHECK (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update own messages" ON messages
  FOR UPDATE USING (sender_id = auth.uid());

CREATE POLICY "Users can delete own messages" ON messages
  FOR DELETE USING (sender_id = auth.uid());

-- Message reactions policies
CREATE POLICY "Users can view reactions in their chats" ON message_reactions
  FOR SELECT USING (
    message_id IN (
      SELECT id FROM messages WHERE chat_id IN (
        SELECT chat_id FROM chat_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can add reactions" ON message_reactions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can remove own reactions" ON message_reactions
  FOR DELETE USING (user_id = auth.uid());

-- Message reads policies
CREATE POLICY "Users can view read receipts in their chats" ON message_reads
  FOR SELECT USING (
    message_id IN (
      SELECT id FROM messages WHERE chat_id IN (
        SELECT chat_id FROM chat_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can mark messages as read" ON message_reads
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Starred messages policies
CREATE POLICY "Users can view own starred messages" ON starred_messages
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can star messages" ON starred_messages
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can unstar messages" ON starred_messages
  FOR DELETE USING (user_id = auth.uid());

-- Archived chats policies
CREATE POLICY "Users can view own archived chats" ON archived_chats
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can archive chats" ON archived_chats
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can unarchive chats" ON archived_chats
  FOR DELETE USING (user_id = auth.uid());

-- Pinned chats policies
CREATE POLICY "Users can view own pinned chats" ON pinned_chats
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can pin chats" ON pinned_chats
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can unpin chats" ON pinned_chats
  FOR DELETE USING (user_id = auth.uid());

-- Typing indicators policies
CREATE POLICY "Users can view typing in their chats" ON typing_indicators
  FOR SELECT USING (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can set typing status" ON typing_indicators
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own typing status" ON typing_indicators
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can remove own typing status" ON typing_indicators
  FOR DELETE USING (user_id = auth.uid());

-- Calls policies
CREATE POLICY "Users can view calls in their chats" ON calls
  FOR SELECT USING (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can create calls" ON calls
  FOR INSERT WITH CHECK (initiator_id = auth.uid());

CREATE POLICY "Users can update calls" ON calls
  FOR UPDATE USING (
    chat_id IN (SELECT chat_id FROM chat_members WHERE user_id = auth.uid())
  );

-- Call participants policies
CREATE POLICY "Users can view call participants" ON call_participants
  FOR SELECT USING (
    call_id IN (
      SELECT id FROM calls WHERE chat_id IN (
        SELECT chat_id FROM chat_members WHERE user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can join calls" ON call_participants
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own participation" ON call_participants
  FOR UPDATE USING (user_id = auth.uid());

-- ===========================================
-- REALTIME SUBSCRIPTIONS
-- ===========================================

-- Enable realtime for required tables
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reads;
ALTER PUBLICATION supabase_realtime ADD TABLE typing_indicators;
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE calls;
ALTER PUBLICATION supabase_realtime ADD TABLE call_participants;

-- ===========================================
-- STORAGE BUCKETS
-- ===========================================

-- Create storage buckets (run these separately if needed)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('chat-media', 'chat-media', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('voice-messages', 'voice-messages', true);

-- Storage policies would go here (enable public access for avatars and chat-media)
