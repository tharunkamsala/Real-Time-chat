'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/stores/authStore';
import { createClient } from '@/lib/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
    ArrowLeft,
    Camera,
    User,
    Bell,
    Lock,
    MessageSquare,
    Moon,
    Sun,
    LogOut,
    Loader2,
} from 'lucide-react';
import { getInitials } from '@/lib/utils';
import { useTheme } from 'next-themes';
import toast from 'react-hot-toast';

export default function SettingsPage() {
    const router = useRouter();
    const { user, updateProfile, logout } = useAuthStore();
    const { theme, setTheme } = useTheme();
    const [isLoading, setIsLoading] = useState(false);
    const [fullName, setFullName] = useState(user?.full_name || '');
    const [statusMessage, setStatusMessage] = useState(user?.status_message || '');

    useEffect(() => {
        if (user) {
            setFullName(user.full_name || '');
            setStatusMessage(user.status_message || '');
        }
    }, [user]);

    const handleSave = async () => {
        setIsLoading(true);
        try {
            await updateProfile({
                full_name: fullName,
                status_message: statusMessage,
            });
            toast.success('Profile updated');
        } catch {
            toast.error('Failed to update profile');
        } finally {
            setIsLoading(false);
        }
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        setIsLoading(true);
        try {
            const supabase = createClient();
            const fileExt = file.name.split('.').pop();
            const fileName = `${user.id}-${Date.now()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(fileName, file, { upsert: true });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(fileName);

            await updateProfile({ avatar_url: publicUrl });
            toast.success('Avatar updated');
        } catch {
            toast.error('Failed to upload avatar');
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        router.push('/login');
    };

    if (!user) return null;

    return (
        <div className="flex-1 flex flex-col bg-background">
            {/* Header */}
            <div className="h-16 px-4 flex items-center gap-4 border-b border-border bg-card">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="w-5 h-5" />
                </Button>
                <h1 className="text-xl font-semibold">Settings</h1>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 max-w-2xl mx-auto w-full">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                >
                    {/* Profile section */}
                    <div className="bg-card rounded-xl p-6 shadow-sm">
                        <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                            <User className="w-5 h-5" />
                            Profile
                        </h2>

                        <div className="flex flex-col items-center gap-4 mb-6">
                            <div className="relative">
                                <Avatar className="w-24 h-24">
                                    <AvatarImage src={user.avatar_url || ''} />
                                    <AvatarFallback className="text-2xl bg-whatsapp-teal text-white">
                                        {getInitials(user.full_name || user.email)}
                                    </AvatarFallback>
                                </Avatar>
                                <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-whatsapp-green text-white flex items-center justify-center cursor-pointer">
                                    <Camera className="w-4 h-4" />
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handleAvatarChange}
                                    />
                                </label>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <Label htmlFor="fullName">Name</Label>
                                <Input
                                    id="fullName"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="Your name"
                                />
                            </div>

                            <div>
                                <Label htmlFor="status">Status</Label>
                                <Input
                                    id="status"
                                    value={statusMessage}
                                    onChange={(e) => setStatusMessage(e.target.value)}
                                    placeholder="Hey there! I am using WhisperWeb"
                                />
                            </div>

                            <div>
                                <Label>Email</Label>
                                <Input value={user.email} disabled className="bg-muted" />
                            </div>

                            <Button
                                onClick={handleSave}
                                disabled={isLoading}
                                className="w-full bg-whatsapp-green hover:bg-whatsapp-teal"
                            >
                                {isLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    'Save Changes'
                                )}
                            </Button>
                        </div>
                    </div>

                    {/* Notifications */}
                    <div className="bg-card rounded-xl p-6 shadow-sm">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <Bell className="w-5 h-5" />
                            Notifications
                        </h2>

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-medium">Push Notifications</p>
                                <p className="text-sm text-muted-foreground">
                                    Receive notifications for new messages
                                </p>
                            </div>
                            <Switch
                                checked={user.notification_enabled}
                                onCheckedChange={(checked) =>
                                    updateProfile({ notification_enabled: checked })
                                }
                            />
                        </div>
                    </div>

                    {/* Privacy */}
                    <div className="bg-card rounded-xl p-6 shadow-sm">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <Lock className="w-5 h-5" />
                            Privacy
                        </h2>

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-medium">Read Receipts</p>
                                <p className="text-sm text-muted-foreground">
                                    Let others see when you&apos;ve read their messages
                                </p>
                            </div>
                            <Switch
                                checked={user.read_receipts_enabled}
                                onCheckedChange={(checked) =>
                                    updateProfile({ read_receipts_enabled: checked })
                                }
                            />
                        </div>
                    </div>

                    {/* Appearance */}
                    <div className="bg-card rounded-xl p-6 shadow-sm">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            {theme === 'dark' ? (
                                <Moon className="w-5 h-5" />
                            ) : (
                                <Sun className="w-5 h-5" />
                            )}
                            Appearance
                        </h2>

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-medium">Dark Mode</p>
                                <p className="text-sm text-muted-foreground">
                                    Switch between light and dark themes
                                </p>
                            </div>
                            <Switch
                                checked={theme === 'dark'}
                                onCheckedChange={(checked) =>
                                    setTheme(checked ? 'dark' : 'light')
                                }
                            />
                        </div>
                    </div>

                    {/* Security */}
                    <div className="bg-card rounded-xl p-6 shadow-sm">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <MessageSquare className="w-5 h-5" />
                            Security
                        </h2>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">Two-Factor Authentication</p>
                                    <p className="text-sm text-muted-foreground">
                                        {user.totp_enabled ? 'Enabled - Your account is secure' : 'Add extra security to your account'}
                                    </p>
                                </div>
                                {user.totp_enabled ? (
                                    <span className="text-xs bg-whatsapp-green/20 text-whatsapp-green px-2 py-1 rounded-full">
                                        Active
                                    </span>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.push('/2fa-setup')}
                                        className="text-whatsapp-green border-whatsapp-green hover:bg-whatsapp-green/10"
                                    >
                                        Set Up 2FA
                                    </Button>
                                )}
                            </div>

                            <div className="bg-muted/50 p-3 rounded-lg">
                                <p className="text-sm text-muted-foreground flex items-center gap-2">
                                    🔒 Your messages are protected with end-to-end encryption
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Logout */}
                    <Button
                        variant="outline"
                        onClick={handleLogout}
                        className="w-full text-destructive border-destructive/50 hover:bg-destructive/10"
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        Log Out
                    </Button>
                </motion.div>
            </div>
        </div>
    );
}
