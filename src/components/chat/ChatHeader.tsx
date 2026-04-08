'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useChatStore } from '@/stores/chatStore';
import { useCallStore } from '@/stores/callStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    ArrowLeft,
    Phone,
    Video,
    MoreVertical,
    Search,
    Pin,
    PinOff,
    Archive,
    ArchiveX,
    Users,
    Trash2,
    Clock,
} from 'lucide-react';
import { formatLastSeen, getInitials } from '@/lib/utils';
import type { Chat } from '@/types';
import toast from 'react-hot-toast';

interface ChatHeaderProps {
    chat: Chat;
}

export function ChatHeader({ chat }: ChatHeaderProps) {
    const router = useRouter();
    const { user } = useAuthStore();
    const { typingUsers, pinChat, unpinChat, archiveChat, unarchiveChat, updateGroup } = useChatStore();
    const { initiateCall } = useCallStore();

    const getChatName = () => {
        if (chat.type === 'direct') {
            return chat.other_user?.full_name || 'Unknown User';
        }
        return chat.name || 'Group';
    };

    const getChatAvatar = () => {
        if (chat.type === 'direct') {
            return chat.other_user?.avatar_url;
        }
        return chat.avatar_url;
    };

    const getStatus = () => {
        // Check for typing users
        const typingInChat = typingUsers.filter(t => t.user_id !== user?.id);
        if (typingInChat.length > 0) {
            const names = typingInChat.map(t => t.profile?.full_name || 'Someone');
            return `${names.join(', ')} ${names.length === 1 ? 'is' : 'are'} typing...`;
        }

        if (chat.type === 'direct') {
            if (chat.other_user?.is_online) {
                return 'online';
            }
            if (chat.other_user?.last_seen) {
                return `last seen ${formatLastSeen(chat.other_user.last_seen)}`;
            }
            return 'offline';
        }

        // Group chat
        const memberCount = chat.members?.filter(m => !m.left_at).length || 0;
        return `${memberCount} participants`;
    };

    const handleCall = async (type: 'voice' | 'video') => {
        if (!user) return;

        const call = await initiateCall(chat.id, type, user.id);
        if (call) {
            toast.success(`Starting ${type} call...`);
        } else {
            toast.error(`Failed to start ${type} call`);
        }
    };

    const handlePin = async () => {
        if (!user) return;

        try {
            if (chat.is_pinned) {
                await unpinChat(chat.id, user.id);
                toast.success('Chat unpinned');
            } else {
                await pinChat(chat.id, user.id);
                toast.success('Chat pinned');
            }
        } catch {
            toast.error('Max 3 pinned chats allowed');
        }
    };

    const handleArchive = async () => {
        if (!user) return;

        if (chat.is_archived) {
            await unarchiveChat(chat.id, user.id);
            toast.success('Chat unarchived');
        } else {
            await archiveChat(chat.id, user.id);
            toast.success('Chat archived');
        }
    };

    const handleDisappearingMessages = async (setting: 'off' | '24h' | '7d' | '90d') => {
        await updateGroup(chat.id, { disappearing_messages: setting });
        toast.success(`Disappearing messages: ${setting === 'off' ? 'Off' : setting}`);
    };

    const isOnline = chat.type === 'direct' && chat.other_user?.is_online;

    return (
        <div className="h-16 px-4 flex items-center gap-3 border-b border-border bg-card">
            {/* Back button (mobile) */}
            <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => router.push('/chat')}
            >
                <ArrowLeft className="w-5 h-5" />
            </Button>

            {/* Avatar */}
            <div className="relative cursor-pointer" onClick={() => router.push(`/chat/${chat.id}/info`)}>
                <Avatar className="w-10 h-10">
                    <AvatarImage src={getChatAvatar() || ''} />
                    <AvatarFallback className="bg-whatsapp-teal text-white">
                        {getInitials(getChatName())}
                    </AvatarFallback>
                </Avatar>
                {isOnline && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-whatsapp-green border-2 border-card rounded-full" />
                )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => router.push(`/chat/${chat.id}/info`)}>
                <h2 className="font-medium text-foreground truncate">{getChatName()}</h2>
                <p className="text-xs text-muted-foreground truncate">
                    {getStatus()}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => handleCall('video')}>
                    <Video className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleCall('voice')}>
                    <Phone className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon">
                    <Search className="w-5 h-5" />
                </Button>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreVertical className="w-5 h-5" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        {chat.type === 'group' && (
                            <DropdownMenuItem onClick={() => router.push(`/chat/${chat.id}/info`)}>
                                <Users className="w-4 h-4 mr-2" />
                                Group info
                            </DropdownMenuItem>
                        )}

                        <DropdownMenuItem onClick={handlePin}>
                            {chat.is_pinned ? (
                                <>
                                    <PinOff className="w-4 h-4 mr-2" />
                                    Unpin chat
                                </>
                            ) : (
                                <>
                                    <Pin className="w-4 h-4 mr-2" />
                                    Pin chat
                                </>
                            )}
                        </DropdownMenuItem>

                        <DropdownMenuItem onClick={handleArchive}>
                            {chat.is_archived ? (
                                <>
                                    <ArchiveX className="w-4 h-4 mr-2" />
                                    Unarchive chat
                                </>
                            ) : (
                                <>
                                    <Archive className="w-4 h-4 mr-2" />
                                    Archive chat
                                </>
                            )}
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem>
                            <Clock className="w-4 h-4 mr-2" />
                            Disappearing messages
                        </DropdownMenuItem>

                        <div className="px-2 py-1">
                            <div className="flex gap-1">
                                {['off', '24h', '7d', '90d'].map((setting) => (
                                    <button
                                        key={setting}
                                        onClick={() => handleDisappearingMessages(setting as 'off' | '24h' | '7d' | '90d')}
                                        className={`px-2 py-1 text-xs rounded ${chat.disappearing_messages === setting
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-muted hover:bg-muted/80'
                                            }`}
                                    >
                                        {setting}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem className="text-destructive">
                            <Trash2 className="w-4 h-4 mr-2" />
                            Clear chat
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
}
