// ===========================================
// WHISPERWEB TYPE DEFINITIONS
// ===========================================

export interface Profile {
    id: string;
    email: string;
    full_name: string | null;
    username: string | null;
    avatar_url: string | null;
    status_message: string | null;
    phone: string | null;
    is_online: boolean;
    last_seen: string;
    totp_enabled: boolean;
    totp_verified: boolean;
    theme: 'light' | 'dark' | 'system';
    notification_enabled: boolean;
    read_receipts_enabled: boolean;
    created_at: string;
    updated_at: string;
}

export interface Chat {
    id: string;
    type: 'direct' | 'group';
    name: string | null;
    description: string | null;
    avatar_url: string | null;
    disappearing_messages: 'off' | '24h' | '7d' | '90d' | null;
    created_at: string;
    updated_at: string;
    last_message_at: string;
    // Joined data
    members?: ChatMember[];
    last_message?: Message | null;
    unread_count?: number;
    is_pinned?: boolean;
    is_archived?: boolean;
    // For direct chats, the other participant
    other_user?: Profile;
}

export interface ChatMember {
    id: string;
    chat_id: string;
    user_id: string;
    role: 'admin' | 'member';
    is_muted: boolean;
    muted_until: string | null;
    joined_at: string;
    left_at: string | null;
    // Joined data
    profile?: Profile;
}

export interface Message {
    id: string;
    chat_id: string;
    sender_id: string;
    content: string | null;
    type: 'text' | 'image' | 'video' | 'audio' | 'document' | 'gif' | 'voice' | 'system';
    media_url: string | null;
    media_type: string | null;
    media_name: string | null;
    media_size: number | null;
    media_duration: number | null;
    reply_to_id: string | null;
    forwarded_from_id: string | null;
    is_forwarded: boolean;
    is_edited: boolean;
    is_deleted: boolean;
    deleted_for_everyone: boolean;
    expires_at: string | null;
    created_at: string;
    updated_at: string;
    is_encrypted: boolean;
    // Joined data
    sender?: Profile;
    reply_to?: Message | null;
    chat?: Chat;
    reactions?: MessageReaction[];
    reads?: MessageRead[];
    is_starred?: boolean;
}

export interface MessageReaction {
    id: string;
    message_id: string;
    user_id: string;
    emoji: string;
    created_at: string;
    // Joined data
    user?: Profile;
}

export interface MessageRead {
    id: string;
    message_id: string;
    user_id: string;
    read_at: string;
}

export interface StarredMessage {
    id: string;
    message_id: string;
    user_id: string;
    starred_at: string;
    message?: Message;
}

export interface ArchivedChat {
    id: string;
    chat_id: string;
    user_id: string;
    archived_at: string;
}

export interface PinnedChat {
    id: string;
    chat_id: string;
    user_id: string;
    pin_order: number;
    pinned_at: string;
}

export interface TypingIndicator {
    id: string;
    chat_id: string;
    user_id: string;
    started_at: string;
    profile?: Profile;
}

export interface Call {
    id: string;
    chat_id: string;
    initiator_id: string;
    type: 'voice' | 'video';
    status: 'ringing' | 'ongoing' | 'ended' | 'missed' | 'declined';
    started_at: string | null;
    ended_at: string | null;
    duration: number | null;
    room_name: string;
    recording_url?: string | null;
    created_at: string;
    // Joined data
    initiator?: Profile;
    participants?: CallParticipant[];
    chat?: Chat;
}

// ===========================================
// MESSAGE FORMATTING & RICH TEXT TYPES
// ===========================================

export interface MessageFormat {
    id: string;
    message_id: string;
    start_offset: number;
    end_offset: number;
    format_type: 'bold' | 'italic' | 'strikethrough' | 'code' | 'quote';
    created_at: string;
}

export interface MessageWithFormatting extends Message {
    formats?: MessageFormat[];
}

// ===========================================
// LINK PREVIEW TYPES
// ===========================================

export interface LinkPreview {
    id: string;
    message_id: string;
    url: string;
    title?: string;
    description?: string;
    image_url?: string;
    domain?: string;
    created_at: string;
}

// ===========================================
// MESSAGE THREAD TYPES
// ===========================================

export interface MessageThread {
    id: string;
    parent_message_id: string;
    message_id: string;
    chat_id: string;
    created_at: string;
}

// ===========================================
// POLL TYPES
// ===========================================

export interface PollOption {
    id: string;
    poll_id: string;
    option_text: string;
    position: number;
    created_at: string;
    vote_count?: number;
    user_voted?: boolean;
}

export interface Poll {
    id: string;
    message_id: string;
    question: string;
    allow_multiple: boolean;
    created_at: string;
    options?: PollOption[];
    total_votes?: number;
}

export interface PollVote {
    id: string;
    poll_id: string;
    option_id: string;
    user_id: string;
    voted_at: string;
}

// ===========================================
// SCHEDULED MESSAGE TYPES
// ===========================================

export interface ScheduledMessage {
    id: string;
    chat_id: string;
    sender_id: string;
    content?: string;
    type: Message['type'];
    media_url?: string;
    scheduled_for: string;
    status: 'pending' | 'sent' | 'failed' | 'cancelled';
    created_at: string;
}

// ===========================================
// STATUS UPDATE (STORIES) TYPES
// ===========================================

export interface StatusUpdate {
    id: string;
    user_id: string;
    content?: string;
    media_url?: string;
    media_type?: 'image' | 'video';
    created_at: string;
    expires_at: string;
    is_deleted: boolean;
    // Joined data
    user?: Profile;
    reactions?: StatusReaction[];
    views?: StatusView[];
    view_count?: number;
}

export interface StatusReaction {
    id: string;
    status_id: string;
    user_id: string;
    emoji: string;
    reacted_at: string;
    user?: Profile;
}

export interface StatusView {
    id: string;
    status_id: string;
    viewed_by_user_id: string;
    viewed_at: string;
    user?: Profile;
}

// ===========================================
// CHAT CATEGORY TYPES
// ===========================================

export interface ChatCategory {
    id: string;
    user_id: string;
    name: string;
    color?: string;
    icon?: string;
    created_at: string;
    chat_count?: number;
}

export interface ChatWithCategory extends Chat {
    categories?: ChatCategory[];
}

// ===========================================
// STICKER TYPES
// ===========================================

export interface StickerPack {
    id: string;
    pack_id: string;
    pack_name: string;
    sticker_url: string;
    emoji?: string;
    position?: number;
    created_at: string;
}

export interface UserStickerPack {
    id: string;
    user_id: string;
    pack_id: string;
    is_favorite: boolean;
    added_at: string;
    stickers?: StickerPack[];
}

// ===========================================
// BLOCKING & REPORTING TYPES
// ===========================================

export interface BlockedUser {
    id: string;
    blocker_id: string;
    blocked_id: string;
    blocked_at: string;
    blocked_user?: Profile;
}

export interface UserReport {
    id: string;
    reported_by_id: string;
    reported_user_id: string;
    reason: string;
    message_id?: string;
    status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
    created_at: string;
    reported_user?: Profile;
}

// ===========================================
// BACKUP & EXPORT TYPES
// ===========================================

export interface BackupRecord {
    id: string;
    user_id: string;
    backup_file_url: string;
    file_size?: number;
    message_count?: number;
    chat_count?: number;
    backup_type: 'full' | 'incremental';
    created_at: string;
}

// ===========================================
// MESSAGE DRAFT TYPES
// ===========================================

export interface MessageDraft {
    id: string;
    chat_id: string;
    user_id: string;
    content: string;
    created_at: string;
    updated_at: string;
}

// ===========================================
// CHAT STATISTICS TYPES
// ===========================================

export interface ChatStatistics {
    id: string;
    chat_id: string;
    user_id: string;
    total_messages: number;
    total_media_sent: number;
    total_words: number;
    last_calculated_at: string;
}

export interface UserStatistics {
    chats_count: number;
    total_messages: number;
    total_calls: number;
    total_media_sent: number;
    last_active: string;
}

export interface CallParticipant {
    id: string;
    call_id: string;
    user_id: string;
    joined_at: string | null;
    left_at: string | null;
    status: 'invited' | 'joined' | 'left' | 'declined';
    // Joined data
    user?: Profile;
}

// ===========================================
// API REQUEST/RESPONSE TYPES
// ===========================================

export interface CreateChatRequest {
    type: 'direct' | 'group';
    member_ids: string[];
    name?: string;
    avatar_url?: string;
}

export interface SendMessageRequest {
    chat_id: string;
    content?: string;
    type: Message['type'];
    media_url?: string;
    media_type?: string;
    media_name?: string;
    media_size?: number;
    media_duration?: number;
    reply_to_id?: string;
}

export interface CreateGroupRequest {
    name: string;
    member_ids: string[];
    avatar_url?: string;
    description?: string;
}

export interface UpdateGroupRequest {
    name?: string;
    avatar_url?: string;
    description?: string;
    disappearing_messages?: Chat['disappearing_messages'];
}

export interface InitiateCallRequest {
    chat_id: string;
    type: 'voice' | 'video';
}

// ===========================================
// REALTIME EVENT TYPES
// ===========================================

export interface RealtimeMessage {
    eventType: 'INSERT' | 'UPDATE' | 'DELETE';
    new: Message;
    old: Message | null;
}

export interface RealtimeTyping {
    eventType: 'INSERT' | 'DELETE';
    new: TypingIndicator;
    old: TypingIndicator | null;
}

export interface RealtimeCall {
    eventType: 'INSERT' | 'UPDATE';
    new: Call;
    old: Call | null;
}

// ===========================================
// UI STATE TYPES
// ===========================================

export interface ChatState {
    chats: Chat[];
    currentChat: Chat | null;
    messages: Message[];
    isLoading: boolean;
    error: string | null;
}

export interface CallState {
    currentCall: Call | null;
    isIncoming: boolean;
    isMuted: boolean;
    isVideoEnabled: boolean;
    isScreenSharing: boolean;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
