import { create } from 'zustand';
import { createClient } from '@/lib/supabase/client';
import type { Call, CallParticipant } from '@/types';
import { generateRoomName } from '@/lib/utils';

interface CallState {
    currentCall: Call | null;
    incomingCall: Call | null;
    isIncoming: boolean;
    isMuted: boolean;
    isVideoEnabled: boolean;
    isScreenSharing: boolean;
    participants: CallParticipant[];
    livekitToken: string | null;

    // Actions
    initiateCall: (chatId: string, type: 'voice' | 'video', initiatorId: string) => Promise<Call | null>;
    acceptCall: (callId: string, userId: string) => Promise<void>;
    declineCall: (callId: string, userId: string) => Promise<void>;
    endCall: (callId: string) => Promise<void>;
    toggleMute: () => void;
    toggleVideo: () => void;
    toggleScreenShare: () => void;
    setIncomingCall: (call: Call | null) => void;
    setLivekitToken: (token: string | null) => void;
    fetchCallToken: (roomName: string, participantName: string) => Promise<string | null>;
    subscribeToCall: (callId: string) => void;
    cleanup: () => void;
}

export const useCallStore = create<CallState>((set, get) => ({
    currentCall: null,
    incomingCall: null,
    isIncoming: false,
    isMuted: false,
    isVideoEnabled: true,
    isScreenSharing: false,
    participants: [],
    livekitToken: null,

    initiateCall: async (chatId, type, initiatorId) => {
        const supabase = createClient();
        const roomName = generateRoomName();

        try {
            const { data: call, error } = await supabase
                .from('calls')
                .insert({
                    chat_id: chatId,
                    initiator_id: initiatorId,
                    type,
                    status: 'ringing',
                    room_name: roomName,
                })
                .select(`
          *,
          initiator:profiles(*),
          chat:chats(*, members:chat_members(user_id, profile:profiles(*)))
        `)
                .single();

            if (error || !call) throw error;

            // Add all chat members as participants
            const members = call.chat?.members || [];
            const participantInserts = members.map((m: { user_id: string }) => ({
                call_id: call.id,
                user_id: m.user_id,
                status: m.user_id === initiatorId ? 'joined' : 'invited',
                joined_at: m.user_id === initiatorId ? new Date().toISOString() : null,
            }));

            await supabase.from('call_participants').insert(participantInserts);

            // Get token for initiator
            const token = await get().fetchCallToken(roomName, call.initiator?.full_name || 'User');

            set({
                currentCall: call,
                isIncoming: false,
                livekitToken: token,
                isVideoEnabled: type === 'video',
            });

            return call;
        } catch (error) {
            console.error('Error initiating call:', error);
            return null;
        }
    },

    acceptCall: async (callId, userId) => {
        const supabase = createClient();

        try {
            // Update call status
            await supabase
                .from('calls')
                .update({
                    status: 'ongoing',
                    started_at: new Date().toISOString(),
                })
                .eq('id', callId);

            // Update participant status
            await supabase
                .from('call_participants')
                .update({
                    status: 'joined',
                    joined_at: new Date().toISOString(),
                })
                .eq('call_id', callId)
                .eq('user_id', userId);

            const { incomingCall } = get();
            if (incomingCall) {
                // Get token
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('full_name')
                    .eq('id', userId)
                    .single();

                const token = await get().fetchCallToken(
                    incomingCall.room_name,
                    profile?.full_name || 'User'
                );

                set({
                    currentCall: { ...incomingCall, status: 'ongoing' },
                    incomingCall: null,
                    isIncoming: false,
                    livekitToken: token,
                    isVideoEnabled: incomingCall.type === 'video',
                });
            }
        } catch (error) {
            console.error('Error accepting call:', error);
        }
    },

    declineCall: async (callId, userId) => {
        const supabase = createClient();

        try {
            await supabase
                .from('call_participants')
                .update({ status: 'declined' })
                .eq('call_id', callId)
                .eq('user_id', userId);

            // Check if all participants declined
            const { data: participants } = await supabase
                .from('call_participants')
                .select('status')
                .eq('call_id', callId);

            const allDeclined = participants?.every(
                p => p.status === 'declined' || p.status === 'left'
            );

            if (allDeclined) {
                await supabase
                    .from('calls')
                    .update({
                        status: 'declined',
                        ended_at: new Date().toISOString(),
                    })
                    .eq('id', callId);
            }

            set({ incomingCall: null, isIncoming: false });
        } catch (error) {
            console.error('Error declining call:', error);
        }
    },

    endCall: async (callId) => {
        const supabase = createClient();

        try {
            const { currentCall } = get();
            const startTime = currentCall?.started_at
                ? new Date(currentCall.started_at).getTime()
                : Date.now();
            const duration = Math.floor((Date.now() - startTime) / 1000);

            await supabase
                .from('calls')
                .update({
                    status: 'ended',
                    ended_at: new Date().toISOString(),
                    duration,
                })
                .eq('id', callId);

            set({
                currentCall: null,
                livekitToken: null,
                isMuted: false,
                isVideoEnabled: true,
                isScreenSharing: false,
                participants: [],
            });
        } catch (error) {
            console.error('Error ending call:', error);
        }
    },

    toggleMute: () => set(state => ({ isMuted: !state.isMuted })),
    toggleVideo: () => set(state => ({ isVideoEnabled: !state.isVideoEnabled })),
    toggleScreenShare: () => set(state => ({ isScreenSharing: !state.isScreenSharing })),

    setIncomingCall: (call) => set({
        incomingCall: call,
        isIncoming: !!call,
    }),

    setLivekitToken: (token) => set({ livekitToken: token }),

    fetchCallToken: async (roomName, participantName) => {
        try {
            const response = await fetch('/api/livekit/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomName, participantName }),
            });

            if (!response.ok) throw new Error('Failed to get token');

            const { token } = await response.json();
            return token;
        } catch (error) {
            console.error('Error fetching LiveKit token:', error);
            return null;
        }
    },

    subscribeToCall: (callId) => {
        const supabase = createClient();

        supabase
            .channel(`call:${callId}`)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'calls',
                    filter: `id=eq.${callId}`,
                },
                (payload) => {
                    const { currentCall } = get();
                    if (currentCall && payload.new.status === 'ended') {
                        set({
                            currentCall: null,
                            livekitToken: null,
                            isMuted: false,
                            isVideoEnabled: true,
                            isScreenSharing: false,
                        });
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'call_participants',
                    filter: `call_id=eq.${callId}`,
                },
                async () => {
                    // Refresh participants
                    const { data } = await supabase
                        .from('call_participants')
                        .select('*, user:profiles(*)')
                        .eq('call_id', callId);

                    set({ participants: data || [] });
                }
            )
            .subscribe();
    },

    cleanup: () => {
        set({
            currentCall: null,
            incomingCall: null,
            isIncoming: false,
            isMuted: false,
            isVideoEnabled: true,
            isScreenSharing: false,
            participants: [],
            livekitToken: null,
        });
    },
}));
