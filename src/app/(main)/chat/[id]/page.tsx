'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { MessageInput } from '@/components/chat/MessageInput';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { Loader2 } from 'lucide-react';

export default function ChatRoomPage() {
    const params = useParams();
    const chatId = params.id as string;
    const { user } = useAuthStore();
    const {
        chats,
        currentChat,
        setCurrentChat,
        fetchMessages,
        subscribeToChat,
        unsubscribeFromChat,
        isLoadingMessages,
    } = useChatStore();

    useEffect(() => {
        // Find and set the current chat
        const chat = chats.find((c) => c.id === chatId);
        if (chat) {
            setCurrentChat(chat);
        }

        // Fetch messages and subscribe to updates
        if (chatId) {
            fetchMessages(chatId);
            subscribeToChat(chatId);
        }

        return () => {
            unsubscribeFromChat();
        };
    }, [chatId, chats, setCurrentChat, fetchMessages, subscribeToChat, unsubscribeFromChat]);

    // Mark messages as read
    useEffect(() => {
        if (!user || !currentChat) return;

        const { messages, markAsRead } = useChatStore.getState();

        // Mark all unread messages as read
        messages.forEach((msg) => {
            if (msg.sender_id !== user.id) {
                const isRead = msg.reads?.some((r) => r.user_id === user.id);
                if (!isRead) {
                    markAsRead(msg.id, user.id);
                }
            }
        });
    }, [user, currentChat]);

    if (!currentChat) {
        return (
            <div className="flex-1 flex items-center justify-center chat-pattern">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            <ChatHeader chat={currentChat} />

            <div className="flex-1 overflow-hidden chat-pattern">
                {isLoadingMessages ? (
                    <div className="flex-1 flex items-center justify-center h-full">
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                    </div>
                ) : (
                    <ChatWindow />
                )}
            </div>

            <MessageInput chatId={chatId} />
        </div>
    );
}
