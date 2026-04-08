'use client';

import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import { getInitials } from '@/lib/utils';
import type { Profile } from '@/types';
import toast from 'react-hot-toast';

interface NewChatDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function NewChatDialog({ open, onOpenChange }: NewChatDialogProps) {
    const router = useRouter();
    const { user } = useAuthStore();
    const { createDirectChat } = useChatStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [users, setUsers] = useState<Profile[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        if (open) {
            fetchUsers();
        }
    }, [open]);

    useEffect(() => {
        if (searchQuery) {
            const timer = setTimeout(() => {
                searchUsers(searchQuery);
            }, 300);
            return () => clearTimeout(timer);
        } else {
            fetchUsers();
        }
    }, [searchQuery]);

    const fetchUsers = async () => {
        const supabase = createClient();
        setIsLoading(true);

        console.log('Fetching users, excluding:', user?.id);

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .neq('id', user?.id || '')
            .limit(20);

        console.log('Fetched users:', data, 'Error:', error);

        setUsers(data || []);
        setIsLoading(false);
    };

    const searchUsers = async (query: string) => {
        const supabase = createClient();
        setIsLoading(true);

        const { data } = await supabase
            .from('profiles')
            .select('*')
            .neq('id', user?.id || '')
            .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
            .limit(20);

        setUsers(data || []);
        setIsLoading(false);
    };

    const handleSelectUser = async (selectedUser: Profile) => {
        if (!user) return;

        setIsCreating(true);
        try {
            const chat = await createDirectChat(user.id, selectedUser.id);
            if (chat) {
                onOpenChange(false);
                router.push(`/chat/${chat.id}`);
                toast.success(`Chat with ${selectedUser.full_name} started`);
            }
        } catch {
            toast.error('Failed to create chat');
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>New Chat</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Search input */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by name or email"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9"
                        />
                    </div>

                    {/* User list */}
                    <ScrollArea className="h-[300px]">
                        {isLoading ? (
                            <div className="flex items-center justify-center h-full">
                                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : users.length === 0 ? (
                            <div className="flex items-center justify-center h-full text-muted-foreground">
                                No users found
                            </div>
                        ) : (
                            <div className="space-y-1">
                                {users.map((u) => (
                                    <Button
                                        key={u.id}
                                        variant="ghost"
                                        className="w-full justify-start gap-3 h-auto py-3"
                                        onClick={() => handleSelectUser(u)}
                                        disabled={isCreating}
                                    >
                                        <Avatar className="w-10 h-10">
                                            <AvatarImage src={u.avatar_url || ''} />
                                            <AvatarFallback className="bg-whatsapp-teal text-white">
                                                {getInitials(u.full_name || u.email)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="text-left flex-1 min-w-0">
                                            <p className="font-medium">{u.full_name || 'User'}</p>
                                            <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                                        </div>
                                        {u.is_online && (
                                            <span className="w-2 h-2 bg-whatsapp-green rounded-full" />
                                        )}
                                    </Button>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </div>
            </DialogContent>
        </Dialog>
    );
}
