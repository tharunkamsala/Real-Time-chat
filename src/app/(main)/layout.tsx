'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useChatStore } from '@/stores/chatStore';
import { useCallStore } from '@/stores/callStore';
import { Sidebar } from '@/components/Sidebar';
import { CallRinging } from '@/components/call/CallRinging';
import { VideoCall } from '@/components/call/VideoCall';
import { createClient } from '@/lib/supabase/client';

export default function MainLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const { user, fetchUser, updateOnlineStatus } = useAuthStore();
    const { subscribeToChats, fetchChats } = useChatStore();
    const { incomingCall, currentCall, setIncomingCall } = useCallStore();

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    useEffect(() => {
        if (!user) return;

        // Set online status
        updateOnlineStatus(true);

        // Subscribe to chats list updates
        subscribeToChats(user.id);
        fetchChats(user.id);

        const supabase = createClient();

        // Poll for incoming calls every 2 seconds
        const pollForCalls = async () => {
            console.log('Polling for calls... User:', user.id);

            // First, just get all call_participants for this user
            const { data: pendingCalls, error } = await supabase
                .from('call_participants')
                .select(`
                    *,
                    call:calls(*)
                `)
                .eq('user_id', user.id)
                .eq('status', 'invited');

            console.log('Pending calls found:', pendingCalls, 'Error:', error);

            if (pendingCalls && pendingCalls.length > 0) {
                const participant = pendingCalls[0];
                const call = participant.call;

                console.log('Call details:', call);

                if (call && (call.status === 'ringing' || call.status === 'ongoing')) {
                    console.log('Setting incoming call!');

                    // Fetch initiator info
                    const { data: initiator } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', call.initiator_id)
                        .single();

                    setIncomingCall({ ...call, initiator });
                }
            }
        };

        // Poll immediately and then every 3 seconds
        pollForCalls();
        const pollInterval = setInterval(pollForCalls, 3000);

        // Also try Realtime subscription (if available)
        const callSubscription = supabase
            .channel('incoming-calls')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'call_participants',
                },
                async (payload) => {
                    console.log('Call participant event received:', payload);
                    if (payload.new.user_id === user.id && payload.new.status === 'invited') {
                        const { data: call } = await supabase
                            .from('calls')
                            .select(`*, initiator:profiles(*), chat:chats(*)`)
                            .eq('id', payload.new.call_id)
                            .single();

                        if (call && call.initiator_id !== user.id && call.status === 'ringing') {
                            setIncomingCall(call);
                        }
                    }
                }
            )
            .subscribe();

        // Handle page visibility for online status
        const handleVisibilityChange = () => {
            updateOnlineStatus(!document.hidden);
        };

        // Handle before unload for offline status
        const handleBeforeUnload = () => {
            updateOnlineStatus(false);
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            clearInterval(pollInterval);
            callSubscription.unsubscribe();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            updateOnlineStatus(false);
        };
    }, [user, subscribeToChats, fetchChats, updateOnlineStatus, setIncomingCall]);

    // Redirect if not authenticated
    useEffect(() => {
        const checkAuth = async () => {
            const supabase = createClient();
            const { data: { user: authUser } } = await supabase.auth.getUser();
            if (!authUser) {
                router.push('/login');
            }
        };
        checkAuth();
    }, [router]);

    return (
        <div className="h-screen w-screen overflow-hidden flex bg-background">
            {/* Sidebar */}
            <Sidebar />

            {/* Main content */}
            <main className="flex-1 flex flex-col overflow-hidden">
                {children}
            </main>

            {/* Incoming call modal */}
            {incomingCall && !currentCall && <CallRinging />}

            {/* Active call overlay */}
            {currentCall && <VideoCall />}
        </div>
    );
}
