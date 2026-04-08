'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/stores/authStore';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, Star, Loader2, MessageSquare } from 'lucide-react';
import { formatChatTime } from '@/lib/utils';
import type { StarredMessage, Message } from '@/types';

export default function StarredMessagesPage() {
    const router = useRouter();
    const { user } = useAuthStore();
    const [starredMessages, setStarredMessages] = useState<(StarredMessage & { message: Message })[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchStarred = async () => {
            const supabase = createClient();

            const { data } = await supabase
                .from('starred_messages')
                .select(`
          *,
          message:messages(
            *,
            sender:profiles(*),
            chat:chats(*)
          )
        `)
                .eq('user_id', user.id)
                .order('starred_at', { ascending: false });

            setStarredMessages(data || []);
            setIsLoading(false);
        };

        fetchStarred();
    }, [user]);

    const handleMessageClick = (chatId: string) => {
        router.push(`/chat/${chatId}`);
    };

    return (
        <div className="flex-1 flex flex-col bg-background">
            {/* Header */}
            <div className="h-16 px-4 flex items-center gap-4 border-b border-border bg-card">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="w-5 h-5" />
                </Button>
                <Star className="w-5 h-5 text-yellow-500" />
                <h1 className="text-xl font-semibold">Starred Messages</h1>
            </div>

            {/* Content */}
            <ScrollArea className="flex-1">
                {isLoading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                ) : starredMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center p-8">
                        <Star className="w-16 h-16 text-muted-foreground/30 mb-4" />
                        <h2 className="text-lg font-semibold mb-2">No starred messages</h2>
                        <p className="text-muted-foreground">
                            Tap and hold on any message to star it
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-border">
                        {starredMessages.map((item, index) => (
                            <motion.button
                                key={item.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={() => handleMessageClick(item.message.chat_id)}
                                className="w-full text-left p-4 hover:bg-muted/50 transition-colors"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-full bg-whatsapp-teal/20 flex items-center justify-center flex-shrink-0">
                                        <MessageSquare className="w-5 h-5 text-whatsapp-teal" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-medium text-sm">
                                                {item.message.sender?.full_name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {formatChatTime(item.message.created_at)}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground line-clamp-2">
                                            {item.message.content || `[${item.message.type}]`}
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            From: {item.message.chat?.name || 'Direct chat'}
                                        </p>
                                    </div>
                                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500 flex-shrink-0" />
                                </div>
                            </motion.button>
                        ))}
                    </div>
                )}
            </ScrollArea>
        </div>
    );
}
