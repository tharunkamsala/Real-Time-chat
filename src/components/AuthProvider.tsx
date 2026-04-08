'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { Loader2 } from 'lucide-react';

interface AuthProviderProps {
    children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const { fetchUser, isLoading } = useAuthStore();

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    if (isLoading) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 animate-spin text-whatsapp-green" />
                    <p className="text-muted-foreground">Loading WhisperWeb...</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
