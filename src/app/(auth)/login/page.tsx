'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, MessageCircle, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [requires2FA, setRequires2FA] = useState(false);
    const [tempUserId, setTempUserId] = useState<string | null>(null);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        const supabase = createClient();

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                toast.error(error.message);
                return;
            }

            if (data.user) {
                // Check if 2FA is enabled
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('totp_enabled, totp_verified')
                    .eq('id', data.user.id)
                    .single();

                if (profile?.totp_enabled) {
                    setRequires2FA(true);
                    setTempUserId(data.user.id);
                    toast.success('Please enter your 2FA code');
                } else {
                    toast.success('Welcome back!');
                    router.push('/2fa-setup');
                }
            }
        } catch {
            toast.error('An error occurred during login');
        } finally {
            setIsLoading(false);
        }
    };

    const handle2FAVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!tempUserId) return;

        setIsLoading(true);

        try {
            const response = await fetch('/api/totp/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: tempUserId, code: totpCode }),
            });

            const result = await response.json();

            if (result.valid) {
                toast.success('Welcome back!');
                router.push('/chat');
            } else {
                toast.error('Invalid 2FA code');
            }
        } catch {
            toast.error('Failed to verify 2FA code');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-whatsapp-dark via-whatsapp-teal to-whatsapp-green p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-md"
            >
                <div className="bg-card rounded-2xl shadow-2xl p-8 border border-border/50">
                    {/* Logo */}
                    <div className="text-center mb-8">
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                            className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-whatsapp-green to-whatsapp-teal mb-4"
                        >
                            <MessageCircle className="w-8 h-8 text-white" />
                        </motion.div>
                        <h1 className="text-2xl font-bold text-foreground">WhisperWeb</h1>
                        <p className="text-muted-foreground mt-1">
                            {requires2FA ? 'Enter your 2FA code' : 'Sign in to continue'}
                        </p>
                    </div>

                    {!requires2FA ? (
                        <form onSubmit={handleLogin} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    className="h-12"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="h-12 pr-12"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                    >
                                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-12 bg-gradient-to-r from-whatsapp-green to-whatsapp-teal hover:opacity-90"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    'Sign In'
                                )}
                            </Button>
                        </form>
                    ) : (
                        <form onSubmit={handle2FAVerify} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="totp">Authenticator Code</Label>
                                <Input
                                    id="totp"
                                    type="text"
                                    placeholder="000000"
                                    value={totpCode}
                                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    required
                                    className="h-12 text-center text-2xl tracking-widest"
                                    maxLength={6}
                                />
                                <p className="text-xs text-muted-foreground text-center">
                                    Enter the 6-digit code from your authenticator app
                                </p>
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-12 bg-gradient-to-r from-whatsapp-green to-whatsapp-teal hover:opacity-90"
                                disabled={isLoading || totpCode.length !== 6}
                            >
                                {isLoading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    'Verify'
                                )}
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                className="w-full"
                                onClick={() => {
                                    setRequires2FA(false);
                                    setTotpCode('');
                                }}
                            >
                                Back to Login
                            </Button>
                        </form>
                    )}

                    <div className="mt-6 text-center">
                        <p className="text-muted-foreground">
                            Don&apos;t have an account?{' '}
                            <Link
                                href="/signup"
                                className="text-whatsapp-green hover:underline font-medium"
                            >
                                Sign Up
                            </Link>
                        </p>
                    </div>
                </div>

                {/* Security badge */}
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="text-center text-white/60 text-sm mt-6"
                >
                    🔒 Protected with end-to-end encryption
                </motion.p>
            </motion.div>
        </div>
    );
}
