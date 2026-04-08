'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    ArrowLeft,
    Camera,
    UserPlus,
    UserMinus,
    LogOut,
    Bell,
    BellOff,
    Clock,
    Shield,
    Trash2,
    Check,
} from 'lucide-react';
import { getInitials } from '@/lib/utils';
import type { Chat, ChatMember, Profile } from '@/types';
import toast from 'react-hot-toast';
import { createClient } from '@/lib/supabase/client';

interface GroupSettingsProps {
    chat: Chat;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function GroupSettings({ chat, open, onOpenChange }: GroupSettingsProps) {
    const router = useRouter();
    const { user } = useAuthStore();
    const { updateGroup, addGroupMember, removeGroupMember, leaveGroup } = useChatStore();
    const [isEditing, setIsEditing] = useState(false);
    const [groupName, setGroupName] = useState(chat.name || '');
    const [showAddMember, setShowAddMember] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Profile[]>([]);

    const members = chat.members?.filter(m => !m.left_at) || [];
    const isAdmin = members.find(m => m.user_id === user?.id)?.role === 'admin';

    const handleSaveName = async () => {
        if (groupName.trim() && groupName !== chat.name) {
            await updateGroup(chat.id, { name: groupName.trim() });
            toast.success('Group name updated');
        }
        setIsEditing(false);
    };

    const handleSearchUsers = async (query: string) => {
        setSearchQuery(query);
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }

        const supabase = createClient();
        const memberIds = members.map(m => m.user_id);

        const { data } = await supabase
            .from('profiles')
            .select('*')
            .not('id', 'in', `(${memberIds.join(',')})`)
            .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
            .limit(10);

        setSearchResults(data || []);
    };

    const handleAddMember = async (userId: string) => {
        await addGroupMember(chat.id, userId);
        toast.success('Member added');
        setShowAddMember(false);
        setSearchQuery('');
        setSearchResults([]);
    };

    const handleRemoveMember = async (member: ChatMember) => {
        if (!confirm(`Remove ${member.profile?.full_name} from the group?`)) return;
        await removeGroupMember(chat.id, member.user_id);
        toast.success('Member removed');
    };

    const handleLeaveGroup = async () => {
        if (!user) return;
        if (!confirm('Are you sure you want to leave this group?')) return;
        await leaveGroup(chat.id, user.id);
        onOpenChange(false);
        router.push('/chat');
        toast.success('You left the group');
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Group Info</DialogTitle>
                </DialogHeader>

                <ScrollArea className="flex-1">
                    <div className="space-y-6 p-1">
                        {/* Group Avatar & Name */}
                        <div className="flex flex-col items-center gap-4">
                            <div className="relative">
                                <Avatar className="w-24 h-24">
                                    <AvatarImage src={chat.avatar_url || ''} />
                                    <AvatarFallback className="text-2xl bg-whatsapp-teal text-white">
                                        {getInitials(chat.name || 'Group')}
                                    </AvatarFallback>
                                </Avatar>
                                {isAdmin && (
                                    <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-whatsapp-green text-white flex items-center justify-center">
                                        <Camera className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            {isEditing ? (
                                <div className="flex gap-2 w-full max-w-[200px]">
                                    <Input
                                        value={groupName}
                                        onChange={(e) => setGroupName(e.target.value)}
                                        className="text-center"
                                        maxLength={25}
                                        autoFocus
                                    />
                                    <Button size="icon" onClick={handleSaveName}>
                                        <Check className="w-4 h-4" />
                                    </Button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => isAdmin && setIsEditing(true)}
                                    className="text-xl font-semibold hover:text-muted-foreground"
                                >
                                    {chat.name}
                                </button>
                            )}

                            <p className="text-sm text-muted-foreground">
                                {members.length} participants
                            </p>
                        </div>

                        {/* Description */}
                        {chat.description && (
                            <div className="bg-muted/50 p-3 rounded-lg">
                                <p className="text-sm">{chat.description}</p>
                            </div>
                        )}

                        {/* Members */}
                        <div>
                            <div className="flex items-center justify-between mb-3">
                                <Label>{members.length} participants</Label>
                                {isAdmin && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setShowAddMember(!showAddMember)}
                                    >
                                        <UserPlus className="w-4 h-4 mr-1" />
                                        Add
                                    </Button>
                                )}
                            </div>

                            {showAddMember && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    className="mb-3"
                                >
                                    <Input
                                        placeholder="Search users..."
                                        value={searchQuery}
                                        onChange={(e) => handleSearchUsers(e.target.value)}
                                        className="mb-2"
                                    />
                                    {searchResults.map((u) => (
                                        <button
                                            key={u.id}
                                            onClick={() => handleAddMember(u.id)}
                                            className="w-full flex items-center gap-3 p-2 hover:bg-muted rounded-lg"
                                        >
                                            <Avatar className="w-8 h-8">
                                                <AvatarImage src={u.avatar_url || ''} />
                                                <AvatarFallback className="text-xs bg-whatsapp-teal text-white">
                                                    {getInitials(u.full_name || '')}
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="text-sm">{u.full_name}</span>
                                        </button>
                                    ))}
                                </motion.div>
                            )}

                            <div className="space-y-1">
                                {members.map((member) => (
                                    <div
                                        key={member.id}
                                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50"
                                    >
                                        <Avatar className="w-10 h-10">
                                            <AvatarImage src={member.profile?.avatar_url || ''} />
                                            <AvatarFallback className="bg-whatsapp-teal text-white">
                                                {getInitials(member.profile?.full_name || '')}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1">
                                            <p className="font-medium text-sm">
                                                {member.profile?.full_name}
                                                {member.user_id === user?.id && ' (You)'}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {member.profile?.status_message}
                                            </p>
                                        </div>
                                        {member.role === 'admin' && (
                                            <span className="text-xs bg-whatsapp-green/20 text-whatsapp-green px-2 py-0.5 rounded-full">
                                                Admin
                                            </span>
                                        )}
                                        {isAdmin && member.user_id !== user?.id && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleRemoveMember(member)}
                                                className="text-destructive"
                                            >
                                                <UserMinus className="w-4 h-4" />
                                            </Button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Disappearing messages */}
                        <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 cursor-pointer">
                            <Clock className="w-5 h-5 text-muted-foreground" />
                            <div className="flex-1">
                                <p className="text-sm font-medium">Disappearing messages</p>
                                <p className="text-xs text-muted-foreground">
                                    {chat.disappearing_messages === 'off'
                                        ? 'Off'
                                        : chat.disappearing_messages || 'Off'}
                                </p>
                            </div>
                        </div>

                        {/* Encryption */}
                        <div className="flex items-center gap-3 p-3 rounded-lg">
                            <Shield className="w-5 h-5 text-whatsapp-green" />
                            <div className="flex-1">
                                <p className="text-sm font-medium">Encryption</p>
                                <p className="text-xs text-muted-foreground">
                                    Messages are end-to-end encrypted
                                </p>
                            </div>
                        </div>
                    </div>
                </ScrollArea>

                <DialogFooter className="flex-col gap-2 sm:flex-col">
                    <Button
                        variant="outline"
                        onClick={handleLeaveGroup}
                        className="w-full text-destructive"
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        Leave group
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
