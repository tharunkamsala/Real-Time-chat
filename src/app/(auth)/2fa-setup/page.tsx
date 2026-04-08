'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, MessageCircle, Shield, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TwoFactorSetupPage() {
    const router = useRouter();
    const [qrCode, setQrCode] = useState<string | null>(null);
    const [secret, setSecret] = useState<string | null>(null);
    const [verifyCode, setVerifyCode] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isVerifying, setIsVerifying] = useState(false);
    const [userId, setUserId] = useState<string | null>(null);

    useEffect(() => {
        const setup2FA = async () => {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                router.push('/login');
                return;
            }

            setUserId(user.id);

            // Check if 2FA is already enabled
            const { data: profile } = await supabase
                .from('profiles')
                .select('totp_enabled, totp_verified')
                .eq('id', user.id)
                .single();

            if (profile?.totp_enabled && profile?.totp_verified) {
                router.push('/chat');
                return;
            }

            // Generate TOTP secret
            try {
                const response = await fetch('/api/totp/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        userId: user.id,
                        email: user.email,
                    }),
                });

                const data = await response.json();

                if (data.qrCode && data.secret) {
                    setQrCode(data.qrCode);
                    setSecret(data.secret);
                } else {
                    toast.error('Failed to generate 2FA setup');
                }
            } catch {
                toast.error('Failed to setup 2FA');
            } finally {
                setIsLoading(false);
            }
        };

        setup2FA();
    }, [router]);

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userId) return;

        setIsVerifying(true);

        try {
            const response = await fetch('/api/totp/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId,
                    code: verifyCode,
                    enableTOTP: true,
                }),
            });

            const result = await response.json();

            if (result.valid) {
                toast.success('2FA enabled successfully!');
                router.push('/chat');
            } else {
                toast.error('Invalid code. Please try again.');
            }
        } catch {
            toast.error('Failed to verify code');
        } finally {
            setIsVerifying(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-whatsapp-dark via-whatsapp-teal to-whatsapp-green">
                <Loader2 className="w-8 h-8 animate-spin text-white" />
            </div>
        );
    }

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
                    <div className="text-center mb-6">
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                            className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-whatsapp-green to-whatsapp-teal mb-4"
                        >
                            <Shield className="w-8 h-8 text-white" />
                        </motion.div>
                        <h1 className="text-2xl font-bold text-foreground">Enable 2FA</h1>
                        <p className="text-muted-foreground mt-1">
                            Scan the QR code with your authenticator app
                        </p>
                    </div>

                    {/* Steps */}
                    <div className="space-y-6">
                        {/* Step 1 */}
                        <div className="flex gap-4">
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                1
                            </div>
                            <div>
                                <h3 className="font-medium text-foreground">Install an authenticator app</h3>
                                <p className="text-sm text-muted-foreground">
                                    Download Google Authenticator, Authy, or Microsoft Authenticator
                                </p>
                            </div>
                        </div>

                        {/* Step 2 - QR Code */}
                        <div className="flex gap-4">
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                2
                            </div>
                            <div className="flex-1">
                                <h3 className="font-medium text-foreground mb-3">Scan this QR code</h3>
                                {qrCode && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className="bg-white p-4 rounded-xl inline-block"
                                    >
                                        <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
                                    </motion.div>
                                )}

                                {secret && (
                                    <div className="mt-3">
                                        <p className="text-xs text-muted-foreground mb-1">
                                            Or enter this code manually:
                                        </p>
                                        <code className="bg-muted px-3 py-1 rounded text-sm font-mono break-all">
                                            {secret}
                                        </code>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Step 3 - Verify */}
                        <div className="flex gap-4">
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                3
                            </div>
                            <div className="flex-1">
                                <h3 className="font-medium text-foreground mb-3">Enter verification code</h3>
                                <form onSubmit={handleVerify} className="space-y-3">
                                    <div className="flex gap-2">
                                        <Smartphone className="w-5 h-5 text-muted-foreground mt-3" />
                                        <div className="flex-1">
                                            <Label htmlFor="code" className="sr-only">
                                                Verification Code
                                            </Label>
                                            <Input
                                                id="code"
                                                type="text"
                                                placeholder="000000"
                                                value={verifyCode}
                                                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                                className="h-12 text-center text-xl tracking-widest font-mono"
                                                maxLength={6}
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        type="submit"
                                        className="w-full h-12 bg-gradient-to-r from-whatsapp-green to-whatsapp-teal hover:opacity-90"
                                        disabled={isVerifying || verifyCode.length !== 6}
                                    >
                                        {isVerifying ? (
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                        ) : (
                                            'Verify & Enable 2FA'
                                        )}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        className="w-full h-10 text-muted-foreground hover:text-foreground"
                                        onClick={() => router.push('/chat')}
                                    >
                                        Skip for now
                                    </Button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Warning */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="bg-yellow-500/20 rounded-xl p-4 mt-4"
                >
                    <div className="flex gap-3">
                        <MessageCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-white/80">
                            <strong className="text-yellow-500">Important:</strong> Save your secret key in a safe place. You&apos;ll need it to recover your account if you lose access to your authenticator app.
                        </p>
                    </div>
                </motion.div>
            </motion.div>
        </div>
    );
}
