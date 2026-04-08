'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Loader2, Users, X, Camera } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { getInitials } from '@/lib/utils';
import type { Profile } from '@/types';
import toast from 'react-hot-toast';

interface CreateGroupDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function CreateGroupDialog({ open, onOpenChange }: CreateGroupDialogProps) {
    const router = useRouter();
    const { user } = useAuthStore();
    const { createGroupChat } = useChatStore();
    const [step, setStep] = useState<'members' | 'details'>('members');
    const [groupName, setGroupName] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [users, setUsers] = useState<Profile[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<Profile[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        if (open) {
            setStep('members');
            setGroupName('');
            setSelectedUsers([]);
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

        const { data } = await supabase
            .from('profiles')
            .select('*')
            .neq('id', user?.id || '')
            .limit(20);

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

    const toggleUser = (selectedUser: Profile) => {
        setSelectedUsers((prev) => {
            const isSelected = prev.some((u) => u.id === selectedUser.id);
            if (isSelected) {
                return prev.filter((u) => u.id !== selectedUser.id);
            }
            return [...prev, selectedUser];
        });
    };

    const handleCreate = async () => {
        if (!user || !groupName.trim() || selectedUsers.length === 0) return;

        setIsCreating(true);
        try {
            const chat = await createGroupChat(
                user.id,
                groupName.trim(),
                selectedUsers.map((u) => u.id)
            );

            if (chat) {
                onOpenChange(false);
                router.push(`/chat/${chat.id}`);
                toast.success(`Group "${groupName}" created!`);
            }
        } catch {
            toast.error('Failed to create group');
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {step === 'members' ? 'Add Group Members' : 'Group Details'}
                    </DialogTitle>
                </DialogHeader>

                {step === 'members' ? (
                    <>
                        {/* Selected users */}
                        {selectedUsers.length > 0 && (
                            <div className="flex flex-wrap gap-2 pb-3 border-b">
                                {selectedUsers.map((u) => (
                                    <div
                                        key={u.id}
                                        className="flex items-center gap-1 bg-muted px-2 py-1 rounded-full"
                                    >
                                        <Avatar className="w-5 h-5">
                                            <AvatarImage src={u.avatar_url || ''} />
                                            <AvatarFallback className="text-[10px] bg-whatsapp-teal text-white">
                                                {getInitials(u.full_name || '')}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="text-sm">{u.full_name}</span>
                                        <button
                                            onClick={() => toggleUser(u)}
                                            className="text-muted-foreground hover:text-foreground"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Search */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Search contacts"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9"
                            />
                        </div>

                        {/* User list */}
                        <ScrollArea className="h-[250px]">
                            {isLoading ? (
                                <div className="flex items-center justify-center h-full">
                                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                                </div>
                            ) : (
                                <div className="space-y-1">
                                    {users.map((u) => {
                                        const isSelected = selectedUsers.some((s) => s.id === u.id);
                                        return (
                                            <Button
                                                key={u.id}
                                                variant={isSelected ? 'secondary' : 'ghost'}
                                                className="w-full justify-start gap-3 h-auto py-3"
                                                onClick={() => toggleUser(u)}
                                            >
                                                <Avatar className="w-10 h-10">
                                                    <AvatarImage src={u.avatar_url || ''} />
                                                    <AvatarFallback className="bg-whatsapp-teal text-white">
                                                        {getInitials(u.full_name || u.email)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="text-left">
                                                    <p className="font-medium">{u.full_name || 'User'}</p>
                                                    <p className="text-xs text-muted-foreground">{u.status_message}</p>
                                                </div>
                                            </Button>
                                        );
                                    })}
                                </div>
                            )}
                        </ScrollArea>

                        <DialogFooter>
                            <Button
                                onClick={() => setStep('details')}
                                disabled={selectedUsers.length === 0}
                                className="bg-whatsapp-green hover:bg-whatsapp-teal"
                            >
                                Next ({selectedUsers.length} selected)
                            </Button>
                        </DialogFooter>
                    </>
                ) : (
                    <>
                        <div className="space-y-6">
                            {/* Group avatar */}
                            <div className="flex justify-center">
                                <div className="relative">
                                    <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                                        <Users className="w-12 h-12 text-muted-foreground" />
                                    </div>
                                    <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-whatsapp-green text-white flex items-center justify-center">
                                        <Camera className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Group name */}
                            <div className="space-y-2">
                                <Label htmlFor="groupName">Group Name</Label>
                                <Input
                                    id="groupName"
                                    value={groupName}
                                    onChange={(e) => setGroupName(e.target.value)}
                                    placeholder="Enter group name"
                                    maxLength={25}
                                />
                                <p className="text-xs text-muted-foreground text-right">
                                    {groupName.length}/25
                                </p>
                            </div>

                            {/* Members preview */}
                            <div>
                                <Label>Members ({selectedUsers.length})</Label>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {selectedUsers.slice(0, 5).map((u) => (
                                        <Avatar key={u.id} className="w-8 h-8">
                                            <AvatarImage src={u.avatar_url || ''} />
                                            <AvatarFallback className="text-xs bg-whatsapp-teal text-white">
                                                {getInitials(u.full_name || '')}
                                            </AvatarFallback>
                                        </Avatar>
                                    ))}
                                    {selectedUsers.length > 5 && (
                                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs">
                                            +{selectedUsers.length - 5}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="gap-2">
                            <Button variant="outline" onClick={() => setStep('members')}>
                                Back
                            </Button>
                            <Button
                                onClick={handleCreate}
                                disabled={isCreating || !groupName.trim()}
                                className="bg-whatsapp-green hover:bg-whatsapp-teal"
                            >
                                {isCreating ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    'Create Group'
                                )}
                            </Button>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
