'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useChatStore } from '@/stores/chatStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatChatTime, getInitials } from '@/lib/utils';
import { Pin, Archive, Image, Video, FileText, Mic, Check, CheckCheck } from 'lucide-react';
import type { Chat } from '@/types';
import { useAuthStore } from '@/stores/authStore';

interface ChatListProps {
    chats: Chat[];
}

export function ChatList({ chats }: ChatListProps) {
    const router = useRouter();
    const { currentChat } = useChatStore();
    const { user } = useAuthStore();

    const getChatName = (chat: Chat) => {
        if (chat.type === 'direct') {
            return chat.other_user?.full_name || 'Unknown User';
        }
        return chat.name || 'Group';
    };

    const getChatAvatar = (chat: Chat) => {
        if (chat.type === 'direct') {
            return chat.other_user?.avatar_url;
        }
        return chat.avatar_url;
    };

    const getLastMessagePreview = (chat: Chat) => {
        if (!chat.last_message) return 'No messages yet';

        const msg = chat.last_message;
        const isMine = msg.sender_id === user?.id;
        const prefix = isMine ? 'You: ' : '';

        if (msg.is_deleted) return 'This message was deleted';

        switch (msg.type) {
            case 'image':
                return `${prefix}📷 Photo`;
            case 'video':
                return `${prefix}🎥 Video`;
            case 'audio':
            case 'voice':
                return `${prefix}🎤 Voice message`;
            case 'document':
                return `${prefix}📄 ${msg.media_name || 'Document'}`;
            case 'gif':
                return `${prefix}GIF`;
            case 'system':
                return msg.content;
            default:
                return `${prefix}${msg.content?.slice(0, 50) || ''}${(msg.content?.length || 0) > 50 ? '...' : ''}`;
        }
    };

    const getMessageIcon = (chat: Chat) => {
        if (!chat.last_message) return null;

        const msg = chat.last_message;

        switch (msg.type) {
            case 'image':
                return <Image className="w-4 h-4" />;
            case 'video':
                return <Video className="w-4 h-4" />;
            case 'document':
                return <FileText className="w-4 h-4" />;
            case 'voice':
            case 'audio':
                return <Mic className="w-4 h-4" />;
            default:
                return null;
        }
    };

    const getReadStatus = (chat: Chat) => {
        if (!chat.last_message || chat.last_message.sender_id !== user?.id) return null;

        const reads = chat.last_message.reads || [];
        const isRead = reads.some((r) => r.user_id !== user?.id);

        if (isRead) {
            return <CheckCheck className="w-4 h-4 text-blue-500" aria-label="Read" />;
        }
        return <CheckCheck className="w-4 h-4 text-muted-foreground" aria-label="Delivered" />;
    };

    const isOnline = (chat: Chat) => {
        if (chat.type === 'direct') {
            return chat.other_user?.is_online;
        }
        return false;
    };

    return (
        <div className="divide-y divide-border/50">
            {chats.map((chat, index) => (
                <motion.div
                    key={chat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => router.push(`/chat/${chat.id}`)}
                    className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-muted/50 transition-colors ${currentChat?.id === chat.id ? 'bg-muted' : ''
                        }`}
                >
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                        <Avatar className="w-12 h-12">
                            <AvatarImage src={getChatAvatar(chat) || ''} />
                            <AvatarFallback className="bg-whatsapp-teal text-white">
                                {getInitials(getChatName(chat))}
                            </AvatarFallback>
                        </Avatar>
                        {isOnline(chat) && (
                            <span className="absolute bottom-0 right-0 w-3 h-3 bg-whatsapp-green border-2 border-background rounded-full" />
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                            <h3 className="font-medium text-foreground truncate">
                                {getChatName(chat)}
                            </h3>
                            <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                                {chat.last_message_at && formatChatTime(chat.last_message_at)}
                            </span>
                        </div>
                        <div className="flex items-center gap-1">
                            {getReadStatus(chat)}
                            {getMessageIcon(chat)}
                            <p className="text-sm text-muted-foreground truncate flex-1">
                                {getLastMessagePreview(chat)}
                            </p>
                            <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                                {chat.is_pinned && (
                                    <Pin className="w-3 h-3 text-muted-foreground" />
                                )}
                                {chat.is_archived && (
                                    <Archive className="w-3 h-3 text-muted-foreground" />
                                )}
                                {chat.unread_count && chat.unread_count > 0 && (
                                    <Badge className="bg-whatsapp-green text-white text-xs px-1.5 min-w-[20px] h-5 flex items-center justify-center">
                                        {chat.unread_count}
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>
                </motion.div>
            ))}
        </div>
    );
}
