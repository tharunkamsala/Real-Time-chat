'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Loader2, MessageSquare } from 'lucide-react';
import { useChatStore } from '@/stores/chatStore';
import { formatChatTime } from '@/lib/utils';

interface SearchDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
    const router = useRouter();
    const { searchResults, searchMessages, setCurrentChat, chats } = useChatStore();
    const [query, setQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);

    const handleSearch = async (searchQuery: string) => {
        setQuery(searchQuery);
        if (searchQuery.length < 2) return;

        setIsSearching(true);
        await searchMessages(searchQuery);
        setIsSearching(false);
    };

    const handleSelectMessage = (message: typeof searchResults[0]) => {
        const chat = chats.find(c => c.id === message.chat_id);
        if (chat) {
            setCurrentChat(chat);
            router.push(`/chat/${message.chat_id}`);
            onOpenChange(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Search Messages</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Search input */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search messages..."
                            value={query}
                            onChange={(e) => handleSearch(e.target.value)}
                            className="pl-9"
                            autoFocus
                        />
                    </div>

                    {/* Results */}
                    <ScrollArea className="h-[400px]">
                        {isSearching ? (
                            <div className="flex items-center justify-center h-full">
                                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : searchResults.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                                <MessageSquare className="w-12 h-12 mb-2 opacity-50" />
                                <p>
                                    {query.length < 2 ? 'Type to search messages' : 'No messages found'}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {searchResults.map((message) => (
                                    <button
                                        key={message.id}
                                        onClick={() => handleSelectMessage(message)}
                                        className="w-full text-left p-3 rounded-lg hover:bg-muted transition-colors"
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="font-medium text-sm">
                                                {message.sender?.full_name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {formatChatTime(message.created_at)}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground line-clamp-2">
                                            {message.content}
                                        </p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </div>
            </DialogContent>
        </Dialog>
    );
}
