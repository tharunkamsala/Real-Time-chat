import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import type {
    StatusUpdate,
    ChatCategory,
    MessageDraft,
    ScheduledMessage,
    Poll,
    LinkPreview,
} from '@/types';

interface FeaturesState {
    // Status Updates (Stories)
    statusUpdates: StatusUpdate[];
    userStatuses: Record<string, StatusUpdate[]>;
    viewedStatuses: Set<string>;

    // Chat Categories
    chatCategories: ChatCategory[];
    categoryMappings: Record<string, string[]>; // category_id -> chat_ids

    // Message Drafts
    messageDrafts: Record<string, MessageDraft>;

    // Scheduled Messages
    scheduledMessages: ScheduledMessage[];

    // Polls
    polls: Record<string, Poll>; // message_id -> poll

    // Link Previews
    linkPreviews: Record<string, LinkPreview>; // message_id -> preview

    // Actions
    createStatusUpdate: (content?: string, mediaUrl?: string, mediaType?: string) => Promise<void>;
    fetchStatusUpdates: (userId: string) => Promise<void>;
    markStatusAsViewed: (statusId: string) => Promise<void>;
    reactToStatus: (statusId: string, emoji: string) => Promise<void>;

    createChatCategory: (name: string, color: string) => Promise<void>;
    updateChatCategory: (categoryId: string, name: string, color: string) => Promise<void>;
    deleteChatCategory: (categoryId: string) => Promise<void>;
    addChatToCategory: (chatId: string, categoryId: string) => Promise<void>;
    removeChatFromCategory: (chatId: string, categoryId: string) => Promise<void>;

    saveDraft: (chatId: string, content: string) => Promise<void>;
    loadDraft: (chatId: string) => Promise<MessageDraft | null>;
    deleteDraft: (chatId: string) => Promise<void>;

    scheduleMessage: (
        chatId: string,
        content: string,
        scheduledFor: Date,
        type?: string,
        mediaUrl?: string
    ) => Promise<void>;
    fetchScheduledMessages: () => Promise<void>;
    cancelScheduledMessage: (messageId: string) => Promise<void>;

    createPoll: (
        messageId: string,
        question: string,
        options: string[],
        allowMultiple: boolean
    ) => Promise<void>;
    votePoll: (pollId: string, optionId: string) => Promise<void>;
    fetchPoll: (messageId: string) => Promise<Poll | null>;

    saveLinkPreview: (messageId: string, preview: LinkPreview) => Promise<void>;
    getLinkPreview: (messageId: string) => LinkPreview | undefined;
}

export const useFeaturesStore = create<FeaturesState>((set, get) => ({
    statusUpdates: [],
    userStatuses: {},
    viewedStatuses: new Set(),
    chatCategories: [],
    categoryMappings: {},
    messageDrafts: {},
    scheduledMessages: [],
    polls: {},
    linkPreviews: {},

    // Status Updates
    createStatusUpdate: async (content, mediaUrl, mediaType) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from('status_updates')
                .insert({
                    user_id: user.id,
                    content,
                    media_url: mediaUrl,
                    media_type: mediaType,
                    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                })
                .select()
                .single();

            if (error) throw error;

            set((state) => ({
                statusUpdates: data ? [data, ...state.statusUpdates] : state.statusUpdates,
            }));
        } catch (error) {
            console.error('Error creating status:', error);
        }
    },

    fetchStatusUpdates: async (userId) => {
        const supabase = createClient();

        try {
            const { data, error } = await supabase
                .from('status_updates')
                .select(
                    `
          *,
          user:profiles(id, full_name, avatar_url),
          reactions:status_reactions(*),
          views:status_views(*)
        `
                )
                .gt('expires_at', new Date().toISOString())
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Group by user
            const grouped: Record<string, StatusUpdate[]> = {};
            data?.forEach((status) => {
                if (!grouped[status.user_id]) {
                    grouped[status.user_id] = [];
                }
                grouped[status.user_id].push(status);
            });

            set({
                statusUpdates: data || [],
                userStatuses: grouped,
            });
        } catch (error) {
            console.error('Error fetching statuses:', error);
        }
    },

    markStatusAsViewed: async (statusId) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            await supabase.from('status_views').insert({
                status_id: statusId,
                viewed_by_user_id: user.id,
            });

            set((state) => ({
                viewedStatuses: new Set([...state.viewedStatuses, statusId]),
            }));
        } catch (error) {
            console.error('Error marking status as viewed:', error);
        }
    },

    reactToStatus: async (statusId, emoji) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            await supabase.from('status_reactions').upsert({
                status_id: statusId,
                user_id: user.id,
                emoji,
            });
        } catch (error) {
            console.error('Error reacting to status:', error);
        }
    },

    // Chat Categories
    createChatCategory: async (name, color) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from('chat_categories')
                .insert({ user_id: user.id, name, color })
                .select()
                .single();

            if (error) throw error;

            set((state) => ({
                chatCategories: [...state.chatCategories, data],
            }));
        } catch (error) {
            console.error('Error creating category:', error);
        }
    },

    updateChatCategory: async (categoryId, name, color) => {
        const supabase = createClient();

        try {
            const { data, error } = await supabase
                .from('chat_categories')
                .update({ name, color })
                .eq('id', categoryId)
                .select()
                .single();

            if (error) throw error;

            set((state) => ({
                chatCategories: state.chatCategories.map((cat) =>
                    cat.id === categoryId ? data : cat
                ),
            }));
        } catch (error) {
            console.error('Error updating category:', error);
        }
    },

    deleteChatCategory: async (categoryId) => {
        const supabase = createClient();

        try {
            await supabase.from('chat_categories').delete().eq('id', categoryId);

            set((state) => ({
                chatCategories: state.chatCategories.filter((cat) => cat.id !== categoryId),
                categoryMappings: Object.fromEntries(
                    Object.entries(state.categoryMappings).filter(([key]) => key !== categoryId)
                ),
            }));
        } catch (error) {
            console.error('Error deleting category:', error);
        }
    },

    addChatToCategory: async (chatId, categoryId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('chat_category_mappings')
                .insert({ chat_id: chatId, category_id: categoryId });

            set((state) => ({
                categoryMappings: {
                    ...state.categoryMappings,
                    [categoryId]: [...(state.categoryMappings[categoryId] || []), chatId],
                },
            }));
        } catch (error) {
            console.error('Error adding chat to category:', error);
        }
    },

    removeChatFromCategory: async (chatId, categoryId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('chat_category_mappings')
                .delete()
                .eq('chat_id', chatId)
                .eq('category_id', categoryId);

            set((state) => ({
                categoryMappings: {
                    ...state.categoryMappings,
                    [categoryId]: state.categoryMappings[categoryId]?.filter((id) => id !== chatId) || [],
                },
            }));
        } catch (error) {
            console.error('Error removing chat from category:', error);
        }
    },

    // Message Drafts
    saveDraft: async (chatId, content) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from('message_drafts')
                .upsert({
                    chat_id: chatId,
                    user_id: user.id,
                    content,
                })
                .select()
                .single();

            if (error) throw error;

            set((state) => ({
                messageDrafts: {
                    ...state.messageDrafts,
                    [chatId]: data,
                },
            }));
        } catch (error) {
            console.error('Error saving draft:', error);
        }
    },

    loadDraft: async (chatId) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return null;

            const { data, error } = await supabase
                .from('message_drafts')
                .select()
                .eq('chat_id', chatId)
                .eq('user_id', user.id)
                .single();

            if (error) return null;

            return data;
        } catch {
            return null;
        }
    },

    deleteDraft: async (chatId) => {
        const supabase = createClient();

        try {
            await supabase.from('message_drafts').delete().eq('chat_id', chatId);

            set((state) => {
                const { [chatId]: _, ...rest } = state.messageDrafts;
                return { messageDrafts: rest };
            });
        } catch (error) {
            console.error('Error deleting draft:', error);
        }
    },

    // Scheduled Messages
    scheduleMessage: async (chatId, content, scheduledFor, type, mediaUrl) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from('scheduled_messages')
                .insert({
                    chat_id: chatId,
                    sender_id: user.id,
                    content,
                    type: type || 'text',
                    media_url: mediaUrl,
                    scheduled_for: scheduledFor.toISOString(),
                    status: 'pending',
                })
                .select()
                .single();

            if (error) throw error;

            set((state) => ({
                scheduledMessages: [...state.scheduledMessages, data],
            }));
        } catch (error) {
            console.error('Error scheduling message:', error);
        }
    },

    fetchScheduledMessages: async () => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            const { data, error } = await supabase
                .from('scheduled_messages')
                .select()
                .eq('sender_id', user.id)
                .eq('status', 'pending')
                .order('scheduled_for', { ascending: true });

            if (error) throw error;

            set({ scheduledMessages: data || [] });
        } catch (error) {
            console.error('Error fetching scheduled messages:', error);
        }
    },

    cancelScheduledMessage: async (messageId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('scheduled_messages')
                .update({ status: 'cancelled' })
                .eq('id', messageId);

            set((state) => ({
                scheduledMessages: state.scheduledMessages.filter((msg) => msg.id !== messageId),
            }));
        } catch (error) {
            console.error('Error cancelling scheduled message:', error);
        }
    },

    // Polls
    createPoll: async (messageId, question, options, allowMultiple) => {
        const supabase = createClient();

        try {
            const { data: pollData, error: pollError } = await supabase
                .from('message_polls')
                .insert({ message_id: messageId, question, allow_multiple: allowMultiple })
                .select()
                .single();

            if (pollError) throw pollError;

            // Add options
            const optionRecords = options.map((opt, idx) => ({
                poll_id: pollData.id,
                option_text: opt,
                position: idx,
            }));

            await supabase.from('poll_options').insert(optionRecords);

            set((state) => ({
                polls: {
                    ...state.polls,
                    [messageId]: { ...pollData, options: optionRecords },
                },
            }));
        } catch (error) {
            console.error('Error creating poll:', error);
        }
    },

    votePoll: async (pollId, optionId) => {
        const supabase = createClient();

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) return;

            await supabase.from('poll_votes').insert({
                poll_id: pollId,
                option_id: optionId,
                user_id: user.id,
            });
        } catch (error) {
            console.error('Error voting on poll:', error);
        }
    },

    fetchPoll: async (messageId) => {
        const supabase = createClient();

        try {
            const { data, error } = await supabase
                .from('message_polls')
                .select(
                    `
          *,
          options:poll_options(*),
          votes:poll_votes(*)
        `
                )
                .eq('message_id', messageId)
                .single();

            if (error) return null;

            return data;
        } catch {
            return null;
        }
    },

    // Link Previews
    saveLinkPreview: async (messageId, preview) => {
        set((state) => ({
            linkPreviews: {
                ...state.linkPreviews,
                [messageId]: preview,
            },
        }));
    },

    getLinkPreview: (messageId) => {
        return get().linkPreviews[messageId];
    },
}));
