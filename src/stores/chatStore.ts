import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import type { Chat, Message, TypingIndicator, Profile } from '@/types';
import { RealtimeChannel } from '@supabase/supabase-js';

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
    isLoadingMessages: boolean;
    searchQuery: string;
    searchResults: Message[];
    replyingTo: Message | null;
    forwardingMessage: Message | null;

    // Channels for cleanup
    chatChannel: RealtimeChannel | null;
    messagesChannel: RealtimeChannel | null;
    typingChannel: RealtimeChannel | null;

    // Actions
    setCurrentChat: (chat: Chat | null) => void;
    setSearchQuery: (query: string) => void;
    setReplyingTo: (message: Message | null) => void;
    setForwardingMessage: (message: Message | null) => void;

    // Data fetching
    fetchChats: (userId: string) => Promise<void>;
    fetchMessages: (chatId: string, options?: { reset?: boolean }) => Promise<void>;
    loadMoreMessages: () => Promise<void>;
    searchMessages: (query: string) => Promise<void>;

    // Chat operations
    createDirectChat: (userId: string, otherUserId: string) => Promise<Chat | null>;
    createGroupChat: (userId: string, name: string, memberIds: string[], avatarUrl?: string) => Promise<Chat | null>;
    updateGroup: (chatId: string, updates: Partial<Chat>) => Promise<void>;
    addGroupMember: (chatId: string, userId: string) => Promise<void>;
    removeGroupMember: (chatId: string, userId: string) => Promise<void>;
    leaveGroup: (chatId: string, userId: string) => Promise<void>;

    // Message operations
    sendMessage: (message: Partial<Message>) => Promise<Message | null>;
    editMessage: (messageId: string, content: string) => Promise<void>;
    deleteMessage: (messageId: string, forEveryone: boolean) => Promise<void>;
    reactToMessage: (messageId: string, userId: string, emoji: string) => Promise<void>;
    removeReaction: (messageId: string, userId: string) => Promise<void>;
    starMessage: (messageId: string, userId: string) => Promise<void>;
    unstarMessage: (messageId: string, userId: string) => Promise<void>;
    markAsRead: (messageId: string, userId: string) => Promise<void>;
    forwardMessage: (message: Message, chatId: string) => Promise<void>;

    // Chat management
    pinChat: (chatId: string, userId: string) => Promise<void>;
    unpinChat: (chatId: string, userId: string) => Promise<void>;
    archiveChat: (chatId: string, userId: string) => Promise<void>;
    unarchiveChat: (chatId: string, userId: string) => Promise<void>;

    // Typing indicators
    startTyping: (chatId: string, userId: string) => Promise<void>;
    stopTyping: (chatId: string, userId: string) => Promise<void>;

    // Realtime subscriptions
    subscribeToChat: (chatId: string) => void;
    unsubscribeFromChat: () => void;
    subscribeToChats: (userId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
    chats: [],
    currentChat: null,
    messages: [],
    hasMoreMessages: true,
    messagesPage: 0,
    pageSize: 30,
    typingUsers: [],
    pinnedChats: [],
    archivedChats: [],
    isLoading: false,
    isLoadingMessages: false,
    searchQuery: '',
    searchResults: [],
    replyingTo: null,
    forwardingMessage: null,
    chatChannel: null,
    messagesChannel: null,
    typingChannel: null,

    setCurrentChat: (chat) =>
        set({
            currentChat: chat,
            messages: [],
            replyingTo: null,
            messagesPage: 0,
            hasMoreMessages: true,
        }),
    setSearchQuery: (searchQuery) => set({ searchQuery }),
    setReplyingTo: (replyingTo) => set({ replyingTo }),
    setForwardingMessage: (forwardingMessage) => set({ forwardingMessage }),

    fetchChats: async (userId) => {
        const supabase = createClient();
        set({ isLoading: true });

        try {
            // Get user's chat memberships
            const { data: memberships } = await supabase
                .from('chat_members')
                .select('chat_id')
                .eq('user_id', userId)
                .is('left_at', null);

            if (!memberships || memberships.length === 0) {
                set({ chats: [], isLoading: false });
                return;
            }

            const chatIds = memberships.map(m => m.chat_id);

            // Get chats with members and last message
            const { data: chats } = await supabase
                .from('chats')
                .select(`
          *,
          members:chat_members(
            *,
            profile:profiles(*)
          )
        `)
                .in('id', chatIds)
                .order('last_message_at', { ascending: false });

            if (!chats) {
                set({ chats: [], isLoading: false });
                return;
            }

            // Get last message for each chat
            const chatsWithLastMessage = await Promise.all(
                chats.map(async (chat) => {
                    const { data: messages } = await supabase
                        .from('messages')
                        .select('*, sender:profiles(*)')
                        .eq('chat_id', chat.id)
                        .order('created_at', { ascending: false })
                        .limit(1);

                    // For direct chats, find the other user
                    let otherUser: Profile | undefined;
                    if (chat.type === 'direct' && chat.members) {
                        const otherMember = chat.members.find(
                            (m: { user_id: string }) => m.user_id !== userId
                        );
                        otherUser = otherMember?.profile;
                    }

                    return {
                        ...chat,
                        last_message: messages?.[0] || null,
                        other_user: otherUser,
                    };
                })
            );

            // Get pinned and archived chats
            const { data: pinned } = await supabase
                .from('pinned_chats')
                .select('chat_id')
                .eq('user_id', userId);

            const { data: archived } = await supabase
                .from('archived_chats')
                .select('chat_id')
                .eq('user_id', userId);

            const pinnedIds = pinned?.map(p => p.chat_id) || [];
            const archivedIds = archived?.map(a => a.chat_id) || [];

            // Mark chats as pinned/archived
            const processedChats = chatsWithLastMessage.map(chat => ({
                ...chat,
                is_pinned: pinnedIds.includes(chat.id),
                is_archived: archivedIds.includes(chat.id),
            }));

            // Sort: pinned first, then by last_message_at
            processedChats.sort((a, b) => {
                if (a.is_pinned && !b.is_pinned) return -1;
                if (!a.is_pinned && b.is_pinned) return 1;
                return new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime();
            });

            set({
                chats: processedChats,
                pinnedChats: pinnedIds,
                archivedChats: archivedIds
            });
        } catch (error) {
            console.error('Error fetching chats:', error);
        } finally {
            set({ isLoading: false });
        }
    },

    fetchMessages: async (chatId, options = {}) => {
        const supabase = createClient();
        const { reset = false } = options;
        const { messagesPage, pageSize } = get();
        const pageToLoad = reset ? 0 : messagesPage;
        const rangeStart = pageToLoad * pageSize;
        const rangeEnd = rangeStart + pageSize - 1;

        set({ isLoadingMessages: true });

        try {
            const { data: messages } = await supabase
                .from('messages')
                .select(`
          *,
          sender:profiles(*),
          reply_to:messages!reply_to_id(
            id, content, sender:profiles(full_name)
          ),
          reactions:message_reactions(
            *,
            user:profiles(id, full_name)
          ),
          reads:message_reads(*)
        `)
                .eq('chat_id', chatId)
                .eq('is_deleted', false)
                .order('created_at', { ascending: false })
                .range(rangeStart, rangeEnd);

            // Get starred messages for current user
            const { data: { user } } = await supabase.auth.getUser();
            let starredIds: string[] = [];

            if (user) {
                const { data: starred } = await supabase
                    .from('starred_messages')
                    .select('message_id')
                    .eq('user_id', user.id);

                starredIds = starred?.map(s => s.message_id) || [];
            }

            const normalized = (messages || []).map(msg => ({
                ...msg,
                is_starred: starredIds.includes(msg.id),
            }));

            // Reverse to chronological ascending for UI
            const chunk = normalized.reverse();

            set(state => ({
                messages: reset || state.messagesPage === 0 ? chunk : [...chunk, ...state.messages],
                messagesPage: reset ? 1 : state.messagesPage + 1,
                hasMoreMessages: (messages || []).length === pageSize,
            }));
        } catch (error) {
            console.error('Error fetching messages:', error);
        } finally {
            set({ isLoadingMessages: false });
        }
    },

    loadMoreMessages: async () => {
        const { currentChat, hasMoreMessages, isLoadingMessages } = get();
        if (!currentChat || !hasMoreMessages || isLoadingMessages) return;
        await get().fetchMessages(currentChat.id, { reset: false });
    },

    searchMessages: async (query) => {
        if (!query.trim()) {
            set({ searchResults: [] });
            return;
        }

        const supabase = createClient();

        try {
            const { data } = await supabase
                .from('messages')
                .select(`
          *,
          sender:profiles(*),
          chat:chats(*)
        `)
                .ilike('content', `%${query}%`)
                .eq('is_deleted', false)
                .order('created_at', { ascending: false })
                .limit(50);

            set({ searchResults: data || [] });
        } catch (error) {
            console.error('Error searching messages:', error);
        }
    },

    createDirectChat: async (userId, otherUserId) => {
        const supabase = createClient();

        try {
            // Check if direct chat already exists
            const { data: existingChats } = await supabase
                .from('chat_members')
                .select('chat_id')
                .eq('user_id', userId);

            if (existingChats) {
                for (const membership of existingChats) {
                    const { data: chat } = await supabase
                        .from('chats')
                        .select('*, members:chat_members(user_id)')
                        .eq('id', membership.chat_id)
                        .eq('type', 'direct')
                        .single();

                    if (chat && chat.members) {
                        const memberIds = chat.members.map((m: { user_id: string }) => m.user_id);
                        if (memberIds.includes(otherUserId) && memberIds.length === 2) {
                            return chat;
                        }
                    }
                }
            }

            // Create new direct chat
            const { data: newChat, error: chatError } = await supabase
                .from('chats')
                .insert({ type: 'direct' })
                .select()
                .single();

            if (chatError || !newChat) throw chatError;

            // Add members
            await supabase.from('chat_members').insert([
                { chat_id: newChat.id, user_id: userId, role: 'admin' },
                { chat_id: newChat.id, user_id: otherUserId, role: 'admin' },
            ]);

            // Refresh chats
            await get().fetchChats(userId);
            return newChat;
        } catch (error) {
            console.error('Error creating direct chat:', error);
            return null;
        }
    },

    createGroupChat: async (userId, name, memberIds, avatarUrl) => {
        const supabase = createClient();

        try {
            const { data: newChat, error } = await supabase
                .from('chats')
                .insert({
                    type: 'group',
                    name,
                    avatar_url: avatarUrl
                })
                .select()
                .single();

            if (error || !newChat) throw error;

            // Add creator as admin
            const members = [
                { chat_id: newChat.id, user_id: userId, role: 'admin' as const },
                ...memberIds.map(id => ({
                    chat_id: newChat.id,
                    user_id: id,
                    role: 'member' as const
                })),
            ];

            await supabase.from('chat_members').insert(members);

            // Refresh chats
            await get().fetchChats(userId);
            return newChat;
        } catch (error) {
            console.error('Error creating group chat:', error);
            return null;
        }
    },

    updateGroup: async (chatId, updates) => {
        const supabase = createClient();

        try {
            await supabase
                .from('chats')
                .update(updates)
                .eq('id', chatId);

            set(state => ({
                chats: state.chats.map(c =>
                    c.id === chatId ? { ...c, ...updates } : c
                ),
                currentChat: state.currentChat?.id === chatId
                    ? { ...state.currentChat, ...updates }
                    : state.currentChat,
            }));
        } catch (error) {
            console.error('Error updating group:', error);
        }
    },

    addGroupMember: async (chatId, userId) => {
        const supabase = createClient();

        try {
            await supabase.from('chat_members').insert({
                chat_id: chatId,
                user_id: userId,
                role: 'member',
            });
        } catch (error) {
            console.error('Error adding member:', error);
        }
    },

    removeGroupMember: async (chatId, userId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('chat_members')
                .update({ left_at: new Date().toISOString() })
                .eq('chat_id', chatId)
                .eq('user_id', userId);
        } catch (error) {
            console.error('Error removing member:', error);
        }
    },

    leaveGroup: async (chatId, userId) => {
        await get().removeGroupMember(chatId, userId);
        set(state => ({
            chats: state.chats.filter(c => c.id !== chatId),
            currentChat: state.currentChat?.id === chatId ? null : state.currentChat,
        }));
    },

    sendMessage: async (message) => {
        const supabase = createClient();

        try {
            const { data, error } = await supabase
                .from('messages')
                .insert(message)
                .select(`
          *,
          sender:profiles(*)
        `)
                .single();

            if (error) throw error;

            // Update local state optimistically
            set(state => ({
                messages: [...state.messages, data],
            }));

            return data;
        } catch (error) {
            console.error('Error sending message:', error);
            return null;
        }
    },

    editMessage: async (messageId, content) => {
        const supabase = createClient();

        try {
            await supabase
                .from('messages')
                .update({ content, is_edited: true })
                .eq('id', messageId);

            set(state => ({
                messages: state.messages.map(m =>
                    m.id === messageId ? { ...m, content, is_edited: true } : m
                ),
            }));
        } catch (error) {
            console.error('Error editing message:', error);
        }
    },

    deleteMessage: async (messageId, forEveryone) => {
        const supabase = createClient();

        try {
            await supabase
                .from('messages')
                .update({
                    is_deleted: true,
                    deleted_for_everyone: forEveryone,
                    content: null,
                    media_url: null,
                })
                .eq('id', messageId);

            if (forEveryone) {
                set(state => ({
                    messages: state.messages.filter(m => m.id !== messageId),
                }));
            }
        } catch (error) {
            console.error('Error deleting message:', error);
        }
    },

    reactToMessage: async (messageId, userId, emoji) => {
        const supabase = createClient();

        try {
            // Remove existing reaction first
            await supabase
                .from('message_reactions')
                .delete()
                .eq('message_id', messageId)
                .eq('user_id', userId);

            // Add new reaction
            await supabase.from('message_reactions').insert({
                message_id: messageId,
                user_id: userId,
                emoji,
            });

            // Refresh messages to get updated reactions
            const { currentChat } = get();
            if (currentChat) {
                await get().fetchMessages(currentChat.id, { reset: true });
            }
        } catch (error) {
            console.error('Error reacting to message:', error);
        }
    },

    removeReaction: async (messageId, userId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('message_reactions')
                .delete()
                .eq('message_id', messageId)
                .eq('user_id', userId);

            const { currentChat } = get();
            if (currentChat) {
                await get().fetchMessages(currentChat.id, { reset: true });
            }
        } catch (error) {
            console.error('Error removing reaction:', error);
        }
    },

    starMessage: async (messageId, userId) => {
        const supabase = createClient();

        try {
            await supabase.from('starred_messages').insert({
                message_id: messageId,
                user_id: userId,
            });

            set(state => ({
                messages: state.messages.map(m =>
                    m.id === messageId ? { ...m, is_starred: true } : m
                ),
            }));
        } catch (error) {
            console.error('Error starring message:', error);
        }
    },

    unstarMessage: async (messageId, userId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('starred_messages')
                .delete()
                .eq('message_id', messageId)
                .eq('user_id', userId);

            set(state => ({
                messages: state.messages.map(m =>
                    m.id === messageId ? { ...m, is_starred: false } : m
                ),
            }));
        } catch (error) {
            console.error('Error unstarring message:', error);
        }
    },

    markAsRead: async (messageId, userId) => {
        const supabase = createClient();

        try {
            await supabase.from('message_reads').upsert({
                message_id: messageId,
                user_id: userId,
                read_at: new Date().toISOString(),
            });
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    },

    forwardMessage: async (message, chatId) => {
        await get().sendMessage({
            chat_id: chatId,
            sender_id: message.sender_id,
            content: message.content,
            type: message.type,
            media_url: message.media_url,
            media_type: message.media_type,
            media_name: message.media_name,
            media_size: message.media_size,
            is_forwarded: true,
            forwarded_from_id: message.id,
        });
    },

    pinChat: async (chatId, userId) => {
        const supabase = createClient();
        const { pinnedChats } = get();

        if (pinnedChats.length >= 3) {
            throw new Error('Maximum 3 pinned chats allowed');
        }

        try {
            await supabase.from('pinned_chats').insert({
                chat_id: chatId,
                user_id: userId,
                pin_order: pinnedChats.length,
            });

            set(state => ({
                pinnedChats: [...state.pinnedChats, chatId],
                chats: state.chats.map(c =>
                    c.id === chatId ? { ...c, is_pinned: true } : c
                ),
            }));
        } catch (error) {
            console.error('Error pinning chat:', error);
        }
    },

    unpinChat: async (chatId, userId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('pinned_chats')
                .delete()
                .eq('chat_id', chatId)
                .eq('user_id', userId);

            set(state => ({
                pinnedChats: state.pinnedChats.filter(id => id !== chatId),
                chats: state.chats.map(c =>
                    c.id === chatId ? { ...c, is_pinned: false } : c
                ),
            }));
        } catch (error) {
            console.error('Error unpinning chat:', error);
        }
    },

    archiveChat: async (chatId, userId) => {
        const supabase = createClient();

        try {
            await supabase.from('archived_chats').insert({
                chat_id: chatId,
                user_id: userId,
            });

            set(state => ({
                archivedChats: [...state.archivedChats, chatId],
                chats: state.chats.map(c =>
                    c.id === chatId ? { ...c, is_archived: true } : c
                ),
            }));
        } catch (error) {
            console.error('Error archiving chat:', error);
        }
    },

    unarchiveChat: async (chatId, userId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('archived_chats')
                .delete()
                .eq('chat_id', chatId)
                .eq('user_id', userId);

            set(state => ({
                archivedChats: state.archivedChats.filter(id => id !== chatId),
                chats: state.chats.map(c =>
                    c.id === chatId ? { ...c, is_archived: false } : c
                ),
            }));
        } catch (error) {
            console.error('Error unarchiving chat:', error);
        }
    },

    startTyping: async (chatId, userId) => {
        const supabase = createClient();

        try {
            await supabase.from('typing_indicators').upsert({
                chat_id: chatId,
                user_id: userId,
                started_at: new Date().toISOString(),
            });
        } catch (error) {
            console.error('Error starting typing:', error);
        }
    },

    stopTyping: async (chatId, userId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('typing_indicators')
                .delete()
                .eq('chat_id', chatId)
                .eq('user_id', userId);
        } catch (error) {
            console.error('Error stopping typing:', error);
        }
    },

    subscribeToChat: (chatId) => {
        const supabase = createClient();
        const { messagesChannel, typingChannel } = get();

        // Cleanup existing subscriptions
        if (messagesChannel) messagesChannel.unsubscribe();
        if (typingChannel) typingChannel.unsubscribe();

        // Subscribe to messages
        const newMessagesChannel = supabase
            .channel(`messages:${chatId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'messages',
                    filter: `chat_id=eq.${chatId}`,
                },
                async (payload) => {
                    if (payload.eventType === 'INSERT') {
                        const { data } = await supabase
                            .from('messages')
                            .select('*, sender:profiles(*)')
                            .eq('id', payload.new.id)
                            .single();

                        if (data) {
                            set(state => {
                                // Avoid duplicate: message may already exist from optimistic sendMessage
                                const exists = state.messages.some(m => m.id === data.id);
                                if (exists) return state;
                                return {
                                    messages: [...state.messages, data],
                                };
                            });
                        }
                    } else if (payload.eventType === 'UPDATE') {
                        set(state => ({
                            messages: state.messages.map(m =>
                                m.id === payload.new.id ? { ...m, ...payload.new } : m
                            ),
                        }));
                    } else if (payload.eventType === 'DELETE') {
                        set(state => ({
                            messages: state.messages.filter(m => m.id !== payload.old.id),
                        }));
                    }
                }
            )
            .subscribe();

        // Subscribe to typing indicators
        const newTypingChannel = supabase
            .channel(`typing:${chatId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'typing_indicators',
                    filter: `chat_id=eq.${chatId}`,
                },
                async (payload) => {
                    if (payload.eventType === 'INSERT') {
                        const { data } = await supabase
                            .from('profiles')
                            .select('*')
                            .eq('id', payload.new.user_id)
                            .single();

                        set(state => ({
                            typingUsers: [
                                ...state.typingUsers.filter(t => t.user_id !== payload.new.user_id),
                                { ...payload.new, profile: data } as TypingIndicator,
                            ],
                        }));
                    } else if (payload.eventType === 'DELETE') {
                        set(state => ({
                            typingUsers: state.typingUsers.filter(t => t.user_id !== payload.old.user_id),
                        }));
                    }
                }
            )
            .subscribe();

        set({ messagesChannel: newMessagesChannel, typingChannel: newTypingChannel });
    },

    unsubscribeFromChat: () => {
        const { messagesChannel, typingChannel } = get();
        if (messagesChannel) messagesChannel.unsubscribe();
        if (typingChannel) typingChannel.unsubscribe();
        set({ messagesChannel: null, typingChannel: null, typingUsers: [] });
    },

    subscribeToChats: (userId) => {
        const supabase = createClient();
        const { chatChannel } = get();

        if (chatChannel) chatChannel.unsubscribe();

        const newChatChannel = supabase
            .channel('chats-updates')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'messages',
                },
                () => {
                    // Refresh chat list when any message changes
                    get().fetchChats(userId);
                }
            )
            .subscribe();

        set({ chatChannel: newChatChannel });
    },
}));
