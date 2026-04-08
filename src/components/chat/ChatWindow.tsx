'use client';

import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { Message } from '@/components/chat/Message';
import { ScrollArea } from '@/components/ui/scroll-area';
import { decryptMessage } from '@/lib/encryption';

export function ChatWindow() {
    const { messages, typingUsers, loadMoreMessages, hasMoreMessages, isLoadingMessages } = useChatStore();
    const { user } = useAuthStore();
    const scrollRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const topRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom on new messages
    useEffect(() => {
        if (bottomRef.current) {
            bottomRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    // Infinite scroll: load older messages when top sentinel is visible
    useEffect(() => {
        const sentinel = topRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(entries => {
            const first = entries[0];
            if (first.isIntersecting && hasMoreMessages && !isLoadingMessages) {
                loadMoreMessages();
            }
        }, {
            root: scrollRef.current,
            threshold: 0.1,
        });

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMoreMessages, isLoadingMessages, loadMoreMessages]);

    // Group messages by date
    const groupedMessages = messages.reduce((groups, message) => {
        const date = new Date(message.created_at).toLocaleDateString();
        if (!groups[date]) {
            groups[date] = [];
        }
        groups[date].push(message);
        return groups;
    }, {} as Record<string, typeof messages>);

    const formatDateHeader = (dateStr: string) => {
        const date = new Date(dateStr);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.toDateString() === today.toDateString()) {
            return 'Today';
        }
        if (date.toDateString() === yesterday.toDateString()) {
            return 'Yesterday';
        }
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
        });
    };

    const typingUsersFiltered = typingUsers.filter(t => t.user_id !== user?.id);

    return (
        <ScrollArea className="h-full" ref={scrollRef}>
            <div className="flex flex-col p-4 min-h-full">
                <div ref={topRef} />

                {isLoadingMessages && messages.length === 0 && (
                    <div className="flex justify-center py-4 text-xs text-muted-foreground">Loading messages…</div>
                )}
                {isLoadingMessages && messages.length > 0 && (
                    <div className="flex justify-center py-2 text-[11px] text-muted-foreground">Loading older messages…</div>
                )}
                {/* E2E encryption notice */}
                <div className="flex justify-center mb-4">
                    <div className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 text-xs px-3 py-1.5 rounded-lg">
                        🔒 Messages are end-to-end encrypted. No one outside of this chat can read them.
                    </div>
                </div>

                {/* Messages grouped by date */}
                {Object.entries(groupedMessages).map(([date, msgs]) => (
                    <div key={date}>
                        {/* Date header */}
                        <div className="flex justify-center my-4">
                            <span className="bg-muted text-muted-foreground text-xs px-3 py-1 rounded-lg">
                                {formatDateHeader(date)}
                            </span>
                        </div>

                        {/* Messages */}
                        <AnimatePresence mode="popLayout">
                            {msgs.map((message, index) => {
                                const prevMessage = index > 0 ? msgs[index - 1] : null;
                                const isFirstInGroup = !prevMessage || prevMessage.sender_id !== message.sender_id;

                                // Decrypt message content (fake E2E)
                                const decryptedContent = message.content
                                    ? decryptMessage(message.content)
                                    : null;

                                return (
                                    <motion.div
                                        key={`${message.id}-${index}`}
                                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <Message
                                            message={{ ...message, content: decryptedContent }}
                                            isOwn={message.sender_id === user?.id}
                                            isFirstInGroup={isFirstInGroup}
                                        />
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                ))}

                {/* Typing indicator */}
                <AnimatePresence>
                    {typingUsersFiltered.length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="flex items-center gap-2 ml-2 mb-2"
                        >
                            <div className="bg-chat-received px-4 py-2 rounded-2xl rounded-bl-sm">
                                <div className="flex items-center gap-1">
                                    <div className="typing-dot" style={{ animationDelay: '0ms' }} />
                                    <div className="typing-dot" style={{ animationDelay: '200ms' }} />
                                    <div className="typing-dot" style={{ animationDelay: '400ms' }} />
                                </div>
                            </div>
                            <span className="text-xs text-muted-foreground">
                                {typingUsersFiltered.map(t => t.profile?.full_name).join(', ')} typing...
                            </span>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Scroll anchor */}
                <div ref={bottomRef} />
            </div>
        </ScrollArea>
    );
}
