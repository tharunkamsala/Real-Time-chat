'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/stores/authStore';
import { useChatStore } from '@/stores/chatStore';
import { ChatList } from '@/components/chat/ChatList';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NewChatDialog } from '@/components/chat/NewChatDialog';
import { CreateGroupDialog } from '@/components/group/CreateGroupDialog';
import { SearchDialog } from '@/components/chat/SearchDialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    MessageCircle,
    MoreVertical,
    Search,
    Users,
    LogOut,
    Settings,
    Archive,
    Star,
    MessageSquarePlus,
    Loader2,
} from 'lucide-react';
import { getInitials } from '@/lib/utils';

export function Sidebar() {
    const router = useRouter();
    const { user, logout, isLoading } = useAuthStore();
    const { chats, fetchChats, searchQuery, setSearchQuery } = useChatStore();
    const [showNewChat, setShowNewChat] = useState(false);
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [showArchived, setShowArchived] = useState(false);

    useEffect(() => {
        if (user) {
            fetchChats(user.id);
        }
    }, [user, fetchChats]);

    const handleLogout = async () => {
        await logout();
        router.push('/login');
    };

    const filteredChats = chats.filter((chat) => {
        if (searchQuery) {
            const name = chat.type === 'direct'
                ? chat.other_user?.full_name || ''
                : chat.name || '';
            return name.toLowerCase().includes(searchQuery.toLowerCase());
        }
        if (showArchived) {
            return chat.is_archived;
        }
        return !chat.is_archived;
    });

    // Show loading state while fetching user
    if (isLoading) {
        return (
            <aside className="w-full md:w-[400px] h-full flex flex-col bg-card border-r border-border items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground mt-2">Loading...</p>
            </aside>
        );
    }

    if (!user) {
        return (
            <aside className="w-full md:w-[400px] h-full flex flex-col bg-card border-r border-border items-center justify-center">
                <p className="text-sm text-muted-foreground">Please log in</p>
            </aside>
        );
    }

    return (
        <>
            <motion.aside
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="w-full md:w-[400px] h-full flex flex-col bg-sidebar-bg border-r border-border"
            >
                {/* Header */}
                <div className="h-16 px-4 flex items-center justify-between border-b border-border bg-card">
                    <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10 cursor-pointer">
                            <AvatarImage src={user.avatar_url || ''} />
                            <AvatarFallback className="bg-primary text-primary-foreground">
                                {getInitials(user.full_name || user.email)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="hidden sm:block">
                            <p className="font-medium text-sm text-foreground">
                                {user.full_name || 'User'}
                            </p>
                            <p className="text-xs text-muted-foreground truncate max-w-[150px]">
                                {user.status_message}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <ThemeToggle />

                        <Button variant="ghost" size="icon" onClick={() => setShowSearch(true)}>
                            <Search className="w-5 h-5" />
                        </Button>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                    <MoreVertical className="w-5 h-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuItem onClick={() => setShowNewChat(true)}>
                                    <MessageSquarePlus className="w-4 h-4 mr-2" />
                                    New Chat
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setShowCreateGroup(true)}>
                                    <Users className="w-4 h-4 mr-2" />
                                    New Group
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setShowArchived(!showArchived)}>
                                    <Archive className="w-4 h-4 mr-2" />
                                    {showArchived ? 'Show All Chats' : 'Archived'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => router.push('/starred')}>
                                    <Star className="w-4 h-4 mr-2" />
                                    Starred Messages
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => router.push('/settings')}>
                                    <Settings className="w-4 h-4 mr-2" />
                                    Settings
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                                    <LogOut className="w-4 h-4 mr-2" />
                                    Log Out
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Search bar */}
                <div className="p-2 border-b border-border">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search or start new chat"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 h-9 bg-muted border-0"
                        />
                    </div>
                </div>

                {/* Archived indicator */}
                {showArchived && (
                    <div className="px-4 py-2 bg-muted/50 flex items-center gap-2">
                        <Archive className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">Archived chats</span>
                    </div>
                )}

                {/* Chat list */}
                <div className="flex-1 overflow-y-auto scrollbar-thin">
                    {filteredChats.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                                <MessageCircle className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <h3 className="font-medium text-foreground mb-1">No chats yet</h3>
                            <p className="text-sm text-muted-foreground mb-4">
                                Start a new chat or create a group
                            </p>
                            <div className="flex gap-2">
                                <Button size="sm" onClick={() => setShowNewChat(true)}>
                                    New Chat
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => setShowCreateGroup(true)}>
                                    New Group
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <ChatList chats={filteredChats} />
                    )}
                </div>

                {/* Footer */}
                <div className="h-12 px-4 flex items-center justify-center border-t border-border bg-card">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <span>🔒</span> End-to-end encrypted
                    </p>
                </div>
            </motion.aside>

            {/* Dialogs */}
            <NewChatDialog open={showNewChat} onOpenChange={setShowNewChat} />
            <CreateGroupDialog open={showCreateGroup} onOpenChange={setShowCreateGroup} />
            <SearchDialog open={showSearch} onOpenChange={setShowSearch} />
        </>
    );
}
